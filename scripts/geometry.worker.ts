import { parentPort } from 'node:worker_threads'
import { problems } from '../src/core/geometry/solid.ts'
import { builders, type ShapeName } from '../src/engines/blf/build/shapes.ts'
import { simplify } from './simplify.ts'

/** Largest change to a surface, in millimetres */
const ERROR = 0.05

/** Builds one shape at a time and sends back its arrays. */
parentPort?.on('message', (name: ShapeName) => {
  void (async () => {
    const full = builders[name]()
    const light = await simplify(full, ERROR)
    const arrays = ['position', 'normal', 'finish'].map((a) => light.getAttribute(a).array as Float32Array)
    const exact = new Float32Array(full.getAttribute('position').array)
    parentPort!.postMessage({ name, arrays, exact, before: full.getAttribute('position').count / 3, problems: problems.splice(0) }, [...arrays, exact].map((a) => a.buffer as ArrayBuffer))
  })().catch((error: unknown) => {
    throw error
  })
})
