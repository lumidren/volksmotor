/**
 * The sound of a small four-cylinder engine, worked out sample by sample from
 * the crank angle. No recordings. Runs in the browser's audio thread, so it
 * costs the picture nothing.
 */
export interface VoiceState {
  rpm: number
  /** 0 to 1 */
  load: number
  /** The mixture burns */
  firing: boolean
  /** The starter motor turns */
  starter: boolean
}

/** No two cylinders are quite alike. This gives the idle its beat. */
const EVEN = [1, 0.9, 1.06, 0.95, 1.03, 0.92]
/** Length of the pipes from the cylinders to the joint, in metres */
const RUNNERS = [0.36, 0.33, 0.35, 0.4, 0.34, 0.38]
/** How loud each resonance of the block is */
const BODY = [1.5, 1.1, 0.8, 0.5]
const TAU = Math.PI * 2

/** Resonance or filter with two poles. */
class Filter {
  private x1 = 0
  private x2 = 0
  private y1 = 0
  private y2 = 0
  private b0 = 0
  private b1 = 0
  private b2 = 0
  private a1 = 0
  private a2 = 0
  constructor(private readonly kind: 'low' | 'high' | 'band', private readonly rate: number, f: number, q: number) {
    this.tune(f, q)
  }
  tune(f: number, q: number): void {
    const w = TAU * Math.min(0.45, f / this.rate)
    const a = Math.sin(w) / (2 * q)
    const c = Math.cos(w)
    const n = 1 + a
    const s = this.kind === 'low' ? 1 - c : 1 + c
    this.b0 = this.b2 = this.kind === 'band' ? a / n : s / 2 / n
    this.b1 = this.kind === 'band' ? 0 : this.kind === 'low' ? s / n : -s / n
    if (this.kind === 'band') this.b2 = -this.b0
    this.a1 = (-2 * c) / n
    this.a2 = (1 - a) / n
  }
  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

/** A pipe: what goes in comes back from the far end, turned over and duller. */
class Pipe {
  private readonly line: Float32Array
  private at = 0
  private low = 0
  constructor(rate: number, metres: number, private readonly back: number, private readonly dull: number) {
    this.line = new Float32Array(Math.max(2, Math.round((rate * metres * 2) / 480)))
  }
  run(x: number): number {
    const echo = this.line[this.at]!
    this.low += (echo - this.low) * this.dull
    const y = x + this.low * this.back
    this.line[this.at] = y
    this.at = (this.at + 1) % this.line.length
    return y
  }
}

export class Voice {
  readonly state: VoiceState = { rpm: 0, load: 0, firing: false, starter: false }
  private phase = 0
  private rpm = 0
  private load = 0
  private fire = 0
  private starter = 0
  private whine = 0
  private seed = 1
  /** Strength of each cylinder's present pulse. It changes a little from one firing to the next. */
  private readonly power: number[]
  private readonly last: number[]
  /** Crank angle at which each cylinder fires */
  private readonly fires: readonly number[]
  private tick = 0
  private knock = 0
  private readonly runners: Pipe[]
  /** Degrees between two firings */
  private readonly beat: number
  private readonly pipe: Pipe
  private readonly box: Pipe
  private readonly muffler: Filter
  private readonly muffler2: Filter
  private readonly rumble: Filter
  private readonly block: Filter[]
  private readonly breath: Filter
  private readonly breathLow: Filter
  private readonly valves: Filter
  private readonly injectors: Filter
  private readonly hiss: Filter

  constructor(
    private readonly rate: number,
    /** Cylinders in the order in which they fire */
    order: readonly number[] = [1, 3, 4, 2],
  ) {
    this.fires = order.map((_, i) => (order.indexOf(i + 1) * 720) / order.length)
    this.beat = 720 / order.length
    this.power = order.map(() => 1)
    this.last = order.map(() => 0)
    this.runners = RUNNERS.slice(0, order.length).map((m) => new Pipe(rate, m, -0.55, 0.55))
    this.pipe = new Pipe(rate, 2.3, -0.5, 0.35)
    this.box = new Pipe(rate, 0.62, 0.32, 0.3)
    this.muffler = new Filter('low', rate, 700, 0.8)
    this.muffler2 = new Filter('low', rate, 1400, 0.7)
    this.rumble = new Filter('high', rate, 32, 0.7)
    this.block = [[178, 3.2], [410, 3.6], [905, 4.5], [1720, 5]].map(([f, q]) => new Filter('band', rate, f!, q!))
    this.breath = new Filter('band', rate, 240, 1.5)
    this.breathLow = new Filter('band', rate, 96, 2.4)
    this.valves = new Filter('band', rate, 3900, 2.2)
    this.injectors = new Filter('band', rate, 6100, 3)
    this.hiss = new Filter('high', rate, 2600, 0.7)
  }

  private noise(): number {
    this.seed = (this.seed * 1664525 + 1013904223) | 0
    return this.seed / 2147483648
  }

  /** Fills one block of samples for the left and right ear. */
  run(left: Float32Array, right: Float32Array): void {
    const { state } = this
    // Silence is silence. Sounds that fade for ever would end in numbers so small that they slow the processor down
    if (state.rpm === 0 && this.rpm < 0.5) {
      left.fill(0)
      right.fill(0)
      return
    }
    const ease = 1 - Math.exp(-1 / (this.rate * 0.02))
    // Filters follow the load slowly, so once per block is enough
    const bright = this.fire * this.load
    this.muffler.tune(420 + 900 * bright + this.rpm * 0.1, 0.8)
    this.muffler2.tune(1000 + 2600 * bright + this.rpm * 0.15, 0.7)
    this.breath.tune(190 + this.rpm * 0.05, 1.5)
    for (let i = 0; i < left.length; i++) {
      this.rpm += (state.rpm - this.rpm) * ease
      this.load += (state.load - this.load) * ease
      this.fire += ((state.firing ? 1 : 0) - this.fire) * ease * 0.5
      this.starter += ((state.starter ? 1 : 0) - this.starter) * ease
      // The starter slows down against every compression
      const drag = 1 - 0.35 * this.starter * Math.cos((this.phase / this.beat) * TAU)
      const step = (this.rpm * 6 * drag) / this.rate
      const before = this.phase
      this.phase = (this.phase + step) % 720
      const speed = Math.min(1, this.rpm / 6000)

      let exhaust = 0
      let suction = 0
      for (let c = 0; c < this.fires.length; c++) {
        const own = (this.phase - this.fires[c]! + 720) % 720
        if (own < this.last[c]!) {
          // A new cycle: no two burns are equal, least of all at idle
          this.power[c] = EVEN[c]! * (1 + this.noise() * (0.16 - 0.1 * speed))
          this.knock = 1
          this.tick += 0.5
        }
        this.last[c] = own
        // The exhaust valve opens into high pressure: a hard edge, then the rest is pushed out
        const open = own - 128
        let pulse = 0
        if (open > 0 && open < 250) {
          const rise = Math.min(1, open / 7)
          pulse = rise * Math.exp(-open / 30) * 1.25 + 0.16 * Math.sin((open / 250) * Math.PI)
          pulse *= this.power[c]! * (this.fire * (0.34 + 0.9 * this.load) + this.starter * 0.16 + (1 - this.fire) * 0.05)
          pulse *= 1 + this.noise() * (0.1 + 0.16 * this.load)
        }
        exhaust += this.runners[c]!.run(pulse)
        const draw = own - 355
        if (draw > 0 && draw < 230) suction += Math.sin((draw / 230) * Math.PI)
      }
      // Valves close with a light tick, four times for each cylinder in a full cycle
      const tap = this.beat / 4
      if (Math.floor(this.phase / tap) !== Math.floor(before / tap)) this.tick += 0.28 + 0.2 * (this.noise() + 1)
      // Each injector clicks shortly after its inlet valve opens
      const click = Math.floor((this.phase + 300) / this.beat) !== Math.floor((before + 300) / this.beat) ? 1 : 0
      this.knock *= 1 - 1 / (this.rate * 0.0022)
      this.tick *= 1 - 1 / (this.rate * 0.0011)

      const tail = this.rumble.run(this.muffler.run(this.box.run(this.pipe.run(exhaust))) * 0.85 + this.muffler2.run(exhaust) * (0.05 + 0.22 * bright))
      const beat = this.knock * (this.fire * (0.5 + 0.6 * this.load) + this.starter * 0.25) * (0.7 + 0.3 * this.noise())
      let body = 0
      for (let k = 0; k < 4; k++) body += this.block[k]!.run(beat) * BODY[k]!
      const air = this.noise()
      const inlet = (this.breath.run(air * suction) * 0.9 + this.breathLow.run(suction - 1.2) * 1.3) * (0.1 + 0.9 * this.load) * (0.25 + speed) * this.fire
      const gear = this.valves.run(this.tick * air) * (0.35 + 0.5 * speed) + this.injectors.run(click * 2.4) * this.fire
      // Chain and belt: a soft tone that follows the teeth of the sprocket
      this.whine = (this.whine + (this.rpm / 60) * 18 / this.rate) % 1
      const chain = Math.sin(this.whine * TAU) * 0.012 * speed + Math.sin(this.whine * TAU * 2) * 0.006 * speed
      const wind = this.hiss.run(air) * 0.018 * speed * speed
      // Starter: the pinion on the flywheel teeth, and the motor behind it
      const teeth = (this.phase / 360) * 129
      const motor = this.starter * (0.11 * (((teeth % 1) + 1) % 1 - 0.5) + 0.05 * Math.sin(teeth * TAU * 0.5) + 0.05 * air * (1 + Math.cos((this.phase / this.beat) * TAU)))

      const middle = body * 0.5 + gear * 0.42 + chain + wind + motor * 0.8 + inlet * 0.7
      const gain = Math.min(1, this.rpm / 60)
      // A soft limit, as an ear or a loudspeaker has one
      left[i] = Math.tanh((tail * 0.92 + middle) * 1.15 * gain) * 0.8
      right[i] = Math.tanh((tail * 1.02 + middle * 0.86 + inlet * 0.1) * 1.15 * gain) * 0.8
    }
  }
}
