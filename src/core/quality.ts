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

/** A window ends after this many frames, or after this time when frames are slow */
const FRAMES = 40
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
  ) {
    this.good = level
  }

  /** Takes the time of one frame. Returns true if the level has changed. */
  frame(seconds: number): boolean {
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
  }
}
