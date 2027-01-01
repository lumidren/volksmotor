/** What the engine is doing. */
export type DriveState = 'off' | 'starting' | 'running' | 'stopping'

const STARTER_RPM = 240
const STARTER_TIME = 1.1

/**
 * Speed of the engine from the turn of the key to standstill. The times and
 * the way the speed rises and falls are made up to look and sound natural.
 */
export class Drive {
  state: DriveState = 'off'
  rpm = 0
  /** Speed asked for, in rpm */
  target = 0
  /** How hard the engine works, 0 to 1. Sound and effects use it. */
  load = 0
  private time = 0
  private wobble = 0

  constructor(private readonly idle: number) {}

  get turning(): boolean {
    return this.state !== 'off'
  }

  get firing(): boolean {
    return this.state === 'running'
  }

  start(): void {
    if (this.state === 'running' || this.state === 'starting') return
    this.state = 'starting'
    this.time = 0
  }

  stop(): void {
    if (this.state !== 'off') this.state = 'stopping'
  }

  step(seconds: number): void {
    const dt = Math.min(seconds, 0.1)
    this.time += dt
    if (this.state === 'starting') {
      this.rpm += (STARTER_RPM - this.rpm) * Math.min(1, dt * 9)
      this.load = 0.5
      if (this.time > STARTER_TIME) {
        this.state = 'running'
        this.time = 0
      }
      return
    }
    if (this.state === 'running') {
      // The engine flares up when it catches, and settles on its idle speed
      const flare = Math.max(0, 1 - this.time / 1.6) * 520
      this.wobble += dt * 7
      const want = Math.max(this.idle, this.target) + flare + Math.sin(this.wobble) * 6
      const gap = want - this.rpm
      const change = Math.max(-2600 * dt, Math.min((1800 + this.rpm * 0.9) * dt, gap * Math.min(1, dt * 8)))
      this.rpm += change
      const wanted = Math.max(0.12, Math.min(1, gap > 60 ? 1 : gap < -120 ? 0.05 : 0.18 + this.rpm / 11000))
      this.load += (wanted - this.load) * Math.min(1, dt * 10)
      return
    }
    if (this.state === 'stopping') {
      this.load = 0
      this.rpm -= (380 + this.rpm * 1.5) * dt
      if (this.rpm <= 20) {
        this.rpm = 0
        this.state = 'off'
      }
    }
  }
}
