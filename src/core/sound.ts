import type { Drive } from './drive'
import workletUrl from './voice.worklet.ts?worker&url'

/** Engine sound. Nothing is heard before someone presses a button. */
export class Sound {
  private context: AudioContext | null = null
  private node: AudioWorkletNode | null = null
  private gain: GainNode | null = null
  private audible = true
  private level = 0.7
  private sent = ''

  constructor(private readonly order: readonly number[]) {}

  get on(): boolean {
    return this.audible
  }
  set on(value: boolean) {
    this.audible = value
    this.fade()
  }
  get volume(): number {
    return this.level
  }
  set volume(value: number) {
    this.level = value
    this.fade()
  }

  /** Must be called from a click: browsers allow sound only then. */
  wake(): void {
    if (!this.audible) return
    if (this.context) {
      void this.context.resume()
      return
    }
    if (typeof AudioWorkletNode === 'undefined') return
    const context = new AudioContext({ latencyHint: 'interactive' })
    this.context = context
    // Some phones only start it when it is asked for during the touch itself
    void context.resume()
    context.audioWorklet.addModule(workletUrl).then(() => {
      this.node = new AudioWorkletNode(context, 'engine-voice', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { order: [...this.order] } })
      this.gain = context.createGain()
      this.gain.gain.value = 0
      this.node.connect(this.gain).connect(context.destination)
      this.sent = ''
      this.fade()
    }).catch((e: unknown) => console.error('The engine sound could not start', e))
  }

  /** Follows the engine. Called for every frame while it turns. */
  follow(drive: Drive, paused: boolean): void {
    if (!this.node) return
    const state = { rpm: paused ? 0 : Math.round(drive.rpm), load: Math.round(drive.load * 50) / 50, firing: drive.firing, starter: drive.state === 'starting' }
    const text = JSON.stringify(state)
    if (text === this.sent) return
    this.sent = text
    this.node.port.postMessage(state)
  }

  /** Stops the audio thread when the engine stands still, to save power. */
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend()
  }

  dispose(): void {
    void this.context?.close()
    this.context = this.node = this.gain = null
  }

  private fade(): void {
    if (!this.gain || !this.context) return
    this.gain.gain.setTargetAtTime(this.audible ? this.level ** 1.6 * 1.3 : 0, this.context.currentTime, 0.05)
  }
}
