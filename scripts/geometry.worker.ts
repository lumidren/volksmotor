import { parentPort, workerData } from 'node:worker_threads'
import type { BufferGeometry } from 'three'
import { problems, solidsOf } from '../src/core/geometry/solid.ts'
import { simplify } from './simplify.ts'

/** What this worker is for, and the largest change to a surface in millimetres: the full model, and the light one for phones and slow computers */
const { folder, errors: ERRORS } = workerData as { folder: string; errors: number[] }
/** Largest opening that simplifying may leave in a solid, in square millimetres */
const OPENINGS = [0.05, 16]

const modules = import.meta.glob<{ builders: Record<string, () => BufferGeometry> }>(['../src/engines/*/build/shapes.ts', '../src/cars/*/build/shapes.ts'])
const loading = modules[`../${folder}/build/shapes.ts`]!()

/** First corner of every loose piece in a set */
const piecesOf = (g: BufferGeometry): number[] => ((g.userData['pieces'] as number[] | undefined) ?? []).map((solid) => solidsOf(g)[solid]!)

/** Builds one shape at a time and sends back its arrays. */
parentPort?.on('message', (name: string) => {
  void (async () => {
    const full = (await loading).builders[name]!()
    const levels = (await Promise.all(ERRORS.map((e, i) => simplify(full, e, OPENINGS[i]!)))).map((g) => ({ arrays: ['position', 'normal', 'finish'].map((a) => g.getAttribute(a).array as Float32Array), pieces: piecesOf(g) }))
    const exact = new Float32Array(full.getAttribute('position').array)
    parentPort!.postMessage({ name, levels, exact, before: full.getAttribute('position').count / 3, problems: problems.splice(0) }, [...levels.flatMap((l) => l.arrays), exact].map((a) => a.buffer as ArrayBuffer))
  })().catch((error: unknown) => {
    throw error
  })
})
