import type { WebGLRenderer } from 'three'

interface TimerQuery {
  TIME_ELAPSED_EXT: number
  GPU_DISJOINT_EXT: number
}

/**
 * Measures how long the graphics chip works on a picture. The time between two
 * pictures cannot say that: it is never shorter than the screen allows. Some
 * browsers do not offer this, then `last` stays null.
 */
export class GpuClock {
  private readonly gl: WebGL2RenderingContext
  private readonly timer: TimerQuery | null
  private readonly waiting: WebGLQuery[] = []
  private running = false
  /** Milliseconds of the latest picture that has been measured, until it is taken */
  private latest: number | null = null

  constructor(renderer: WebGLRenderer) {
    this.gl = renderer.getContext() as WebGL2RenderingContext
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerQuery | null
  }

  get works(): boolean {
    return this.timer !== null
  }

  begin(): void {
    if (!this.timer || this.waiting.length > 4) return
    const query = this.gl.createQuery()
    if (!query) return
    this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, query)
    this.waiting.push(query)
    this.running = true
  }

  end(): void {
    if (!this.timer || !this.running) return
    this.gl.endQuery(this.timer.TIME_ELAPSED_EXT)
    this.running = false
  }

  /** The newest finished measurement in milliseconds, or null. Answers come a few pictures late. */
  take(): number | null {
    const { gl, timer, waiting } = this
    if (!timer) return null
    const broken = gl.getParameter(timer.GPU_DISJOINT_EXT) as boolean
    while (waiting.length > 0 && !(this.running && waiting.length === 1) && gl.getQueryParameter(waiting[0]!, gl.QUERY_RESULT_AVAILABLE)) {
      const query = waiting.shift()!
      if (!broken) this.latest = (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6
      gl.deleteQuery(query)
    }
    const value = this.latest
    this.latest = null
    return value
  }

  /** Throws away what has not been answered yet, for example after the size of the picture has changed. */
  forget(): void {
    for (const q of this.waiting.splice(0)) this.gl.deleteQuery(q)
    this.latest = null
  }
}
