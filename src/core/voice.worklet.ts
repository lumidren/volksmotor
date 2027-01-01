import { Voice, type VoiceState } from './voice'

declare const sampleRate: number
declare function registerProcessor(name: string, kind: unknown): void
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}

registerProcessor('engine-voice', class extends AudioWorkletProcessor {
  private readonly voice = new Voice(sampleRate)
  constructor() {
    super()
    this.port.onmessage = (e: MessageEvent<VoiceState>) => Object.assign(this.voice.state, e.data)
  }
  process(_: Float32Array[][], outputs: Float32Array[][]): boolean {
    const [left, right] = outputs[0]!
    if (left) this.voice.run(left, right ?? left)
    return true
  }
})
