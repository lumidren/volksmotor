/** What the picture may cost. Each step down is cheaper to draw than the one before. */
export interface Level {
  /** Drawn pixels for each screen pixel, at most */
  pixels: number
  /** Surface grain in two sizes, or only the plain surface */
  grain: boolean
  /** The full model, or the light one */
  full: boolean
}

export const levels: readonly Level[] = [
  { pixels: 2, grain: true, full: true },
  { pixels: 1.5, grain: true, full: true },
  { pixels: 1.25, grain: true, full: false },
  { pixels: 1, grain: true, full: false },
  { pixels: 1, grain: false, full: false },
  { pixels: 0.8, grain: false, full: false },
  { pixels: 0.65, grain: false, full: false },
]

const WINDOW = 40
/** A little over one frame at 60 per second */
const LATE = 1 / 56

/**
 * Keeps the picture at 60 frames per second by giving up detail. It looks at
 * the middle value of 40 frames, so one slow frame changes nothing, and it
 * needs two slow windows in a row. If a step down does not help, the limit is
 * not the drawing (a 50 Hz screen, for example) and the step is taken back.
 */
export class Governor {
  private readonly times: number[] = []
  private slow = 0
  private before = 0
  private stopped = false
  /** Frames per second over the last window, or null before there is one */
  fps: number | null = null

  constructor(
    public level: number,
    private readonly last = levels.length - 1,
  ) {}

  /** Takes the time of one frame. Returns true if the level has changed. */
  frame(seconds: number): boolean {
    // A pause in drawing is not a slow frame
    if (seconds > 0.25) return false
    this.times.push(seconds)
    if (this.times.length < WINDOW) return false
    const middle = [...this.times].sort((a, b) => a - b)[WINDOW >> 1]!
    this.fps = WINDOW / this.times.reduce((a, b) => a + b, 0)
    this.times.length = 0
    if (this.stopped) return false
    if (this.before > 0) {
      const helped = middle < this.before * 0.93
      this.before = 0
      if (!helped && middle > LATE && this.level > 0 && ++this.failed >= 2) {
        this.stopped = true
        this.level = Math.max(0, this.level - 2)
        return true
      }
      if (helped) this.failed = 0
    }
    this.slow = middle > LATE ? this.slow + 1 : 0
    if (this.slow < 2 || this.level >= this.last) return false
    this.slow = 0
    this.before = middle
    this.level++
    return true
  }
  private failed = 0

  /** Forgets the frames so far, for example after a pause or while something loads. */
  clear(): void {
    this.times.length = 0
    this.slow = 0
  }
}
