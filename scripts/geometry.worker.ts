import { parentPort, workerData } from 'node:worker_threads'
import type { BufferGeometry } from 'three'
import { problems, solidsOf } from '../src/core/geometry/solid.ts'
import { simplify } from './simplify.ts'

/** Largest change to a surface, in millimetres: the full model, and the light one for phones and slow computers */
const { name: model, errors: ERRORS } = workerData as { name: string; errors: number[] }
/** Largest opening that simplifying may leave in a solid, in square millimetres */
const OPENINGS = [0.05, 16]

/** The builders of the engine that this worker is for. They stand beside this file once it is built */
const { builders } = (await import(/* @vite-ignore */ new URL(`./shapes-${model}.mjs`, import.meta.url).href)) as { builders: Record<string, () => BufferGeometry> }

/** First corner of every loose piece in a set */
const piecesOf = (g: BufferGeometry): number[] => ((g.userData['pieces'] as number[] | undefined) ?? []).map((solid) => solidsOf(g)[solid]!)

/** Builds one shape at a time and sends back its arrays. */
parentPort?.on('message', (name: string) => {
  void (async () => {
    const full = builders[name]!()
    const levels = (await Promise.all(ERRORS.map((e, i) => simplify(full, e, OPENINGS[i]!)))).map((g) => ({ arrays: ['position', 'normal', 'finish'].map((a) => g.getAttribute(a).array as Float32Array), pieces: piecesOf(g) }))
    const exact = new Float32Array(full.getAttribute('position').array)
    parentPort!.postMessage({ name, levels, exact, before: full.getAttribute('position').count / 3, problems: problems.splice(0) }, [...levels.flatMap((l) => l.arrays), exact].map((a) => a.buffer as ArrayBuffer))
  })().catch((error: unknown) => {
    throw error
  })
})
