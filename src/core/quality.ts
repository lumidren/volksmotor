/** What the picture may cost. Each step down is cheaper to draw than the one before. */
export interface Level {
  /** Drawn pixels for each screen pixel, at most */
  pixels: number
  /** Surface grain in two sizes, or only the plain surface */
  grain: boolean
  /** The full model, or the light one */
  full: boolean
}

const steps: readonly Level[] = [
  { pixels: 2, grain: true, full: true },
  { pixels: 1.5, grain: true, full: true },
  { pixels: 1.25, grain: true, full: false },
  { pixels: 1, grain: true, full: false },
  { pixels: 1, grain: false, full: false },
  { pixels: 0.8, grain: false, full: false },
  { pixels: 0.65, grain: false, full: false },
]

/** The steps that make a difference on this screen. Small devices never get the full model. */
export function levelsFor(pixelRatio: number, small: boolean): Level[] {
  const all = small ? steps.slice(1).map((l) => ({ ...l, full: false })) : [...steps]
  const look = (l: Level) => [Math.min(pixelRatio, l.pixels), l.grain, l.full].join()
  return all.filter((l, i) => i === 0 || look(l) !== look(all[i - 1]!))
}

/** How long each step takes to draw, compared with the first one. A rule of thumb: pixels count most, then surface and shapes. */
export const costsOf = (levels: readonly Level[], pixelRatio: number): number[] => {
  const cost = (l: Level) => Math.min(pixelRatio, l.pixels) ** 2 * (l.grain ? 1 : 0.75) + (l.full ? 0.2 : 0.1)
  return levels.map((l) => cost(l) / cost(levels[0]!))
}

/** A window ends after this many frames, or after this time when frames are slow */
const FRAMES = 24
/** The same for measurements of the graphics chip, in milliseconds: a picture has 16.7, and the rest is kept free for surprises */
const WINDOW = 12
const TOO_LONG = 12.5
const ENOUGH = 10
const SECONDS = 1.2
const FEWEST = 6
/** A little over one frame at 60 per second */
const LATE = 1 / 56
/** So slow that one step at a time would take too long */
const VERY_LATE = 1 / 30

/**
 * Keeps the picture at 60 frames per second by giving up detail. It looks at
 * the middle value of a window of frames, so one slow frame changes nothing,
 * and it needs two slow windows in a row. If three steps down do not help, the
 * limit is not the drawing (a 50 Hz screen or a phone that saves its battery,
 * for example) and the detail comes back.
 */
export class Governor {
  private readonly times: number[] = []
  private total = 0
  private slow = 0
  private before = 0
  private failed = 0
  /** Level before the steps that have not helped so far */
  private good: number
  private stopped = false
  /** Frames per second over the last window, or null before there is one */
  fps: number | null = null

  constructor(
    public level: number,
    private readonly last: number,
    private readonly costs: readonly number[] = [],
  ) {
    this.good = level
  }

  // ------------------------------------------------------------ with the time of the graphics chip
  private readonly work: number[] = []
  /** Answers that still belong to the level before */
  private skip = 0
  private spare = 0
  /** Seconds with time to spare before more detail is tried. Doubles each time that was too much */
  private patience = 3
  private climbed = false
  private lateWindows = 0
  /** The timer says that there is time to spare, but pictures keep coming late. Then only the pictures count */
  private doubted = false

  /**
   * Takes the milliseconds that the graphics chip needed for one picture. Returns
   * true if the level has changed. This is exact enough to go straight to the
   * right level, and also to bring detail back.
   */
  measured(ms: number): boolean {
    if (this.doubted) return false
    if (this.skip > 0) {
      this.skip--
      return false
    }
    this.work.push(ms)
    if (this.work.length < WINDOW) return false
    const sorted = this.work.splice(0).sort((a, b) => a - b)
    const now = sorted[Math.floor(WINDOW * 0.75)]!
    const at = (level: number) => (now * (this.costs[level] ?? 1)) / (this.costs[this.level] ?? 1)
    if (now > TOO_LONG) {
      this.spare = 0
      if (this.level >= this.last) return false
      let next = this.level + 1
      while (next < this.last && at(next) > ENOUGH) next++
      if (this.climbed) this.patience = Math.min(120, this.patience * 2)
      return this.change(next, false)
    }
    this.spare = this.level > 0 && at(this.level - 1) < ENOUGH ? this.spare + WINDOW / 60 : 0
    return this.spare >= this.patience ? this.change(this.level - 1, true) : false
  }

  private change(level: number, up: boolean): boolean {
    this.level = level
    this.climbed = up
    this.spare = 0
    this.lateWindows = 0
    this.skip = 6
    return true
  }

  /** Takes the time of one frame. Returns true if the level has changed. With `onlyRead` it only counts the frames. */
  frame(seconds: number, onlyRead = false): boolean {
    // Nobody drew for a while, for example because the page was in the background
    if (seconds > 1) return false
    this.times.push(seconds)
    this.total += seconds
    const n = this.times.length
    if (n < FRAMES && (n < FEWEST || this.total < SECONDS)) return false
    const middle = [...this.times].sort((a, b) => a - b)[n >> 1]!
    this.fps = n / this.total
    this.times.length = 0
    this.total = 0
    if (onlyRead && !this.doubted) {
      this.lateWindows = middle > LATE ? this.lateWindows + 1 : 0
      if (this.lateWindows >= 6) this.doubted = true
      return false
    }
    if (this.stopped) return false
    if (this.before > 0) {
      const helped = middle < this.before * 0.93
      this.before = 0
      if (helped || middle <= LATE) this.failed = 0
      else if (++this.failed >= 3) {
        this.stopped = true
        this.level = this.good
        return true
      }
    }
    this.slow = middle > LATE ? this.slow + 1 : 0
    if (this.slow < 2 || this.level >= this.last) return false
    this.slow = 0
    this.before = middle
    if (this.failed === 0) this.good = this.level
    this.level = Math.min(this.last, this.level + (middle > VERY_LATE ? 2 : 1))
    return true
  }

  /** Forgets the frames so far, for example after a pause or while something loads. */
  clear(): void {
    this.times.length = 0
    this.total = 0
    this.slow = 0
    this.work.length = 0
    this.spare = 0
    this.skip = 6
  }
}
