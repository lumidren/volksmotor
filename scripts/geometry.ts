import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { gzipSync } from 'node:zlib'
import { build, type Plugin } from 'vite'

/** Everything the shape of an engine depends on. */
const inputs = ['src/core', 'src/engines/types.ts', 'src/engines/blf/facts.ts', 'src/engines/blf/build', 'scripts/simplify.ts', 'scripts/geometry.worker.ts']
const output = 'src/engines/blf/generated/geometry.bin'
const lightOutput = 'src/engines/blf/generated/geometry-light.bin'
const workshop = 'node_modules/.cache/volksmotor'
/** Exact positions for the collision test, whose gaps are smaller than the simplifying error. Not shipped. */
export const exactModel = 'node_modules/.cache/volksmotor-exact.bin'
/** The slow ones go first, so that no worker ends up alone with them. */
const slow = ['head', 'headInside', 'block', 'headCylinder', 'camHousing', 'upperManifold', 'alternator', 'exhaustManifold', 'lowerManifold', 'distribution', 'fuelRail']

const filesIn = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).sort().flatMap((f) => filesIn(join(path, f))) : [path]

function fingerprint(): string {
  const hash = createHash('sha256')
  for (const f of inputs.flatMap(filesIn)) hash.update(f.replaceAll('\\', '/')).update(readFileSync(f))
  return hash.digest('hex')
}

interface Done {
  name: string
  levels: { arrays: [Float32Array, Float32Array, Float32Array]; pieces: number[] }[]
  /** Positions before simplifying */
  exact: Float32Array
  before: number
  problems: string[]
}

/** Runs the builders when something they depend on has changed. */
export async function bake(): Promise<void> {
  const mark = `${output}.txt`
  const now = fingerprint()
  if (existsSync(output) && existsSync(lightOutput) && existsSync(exactModel) && existsSync(mark) && readFileSync(mark, 'utf8') === now) return
  const started = Date.now()
  await build({
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: true, outDir: workshop, emptyOutDir: true, minify: false,
      rolldownOptions: { input: { worker: 'scripts/geometry.worker.ts', pack: 'src/core/pack.ts', shapes: 'src/engines/blf/build/shapes.ts' }, output: { entryFileNames: '[name].mjs' }, preserveEntrySignatures: 'strict' },
    },
  })
  const load = (name: string) => import(pathToFileURL(resolve(workshop, `${name}.mjs`)).href + `?${now}`) as Promise<unknown>
  const { builders } = (await load('shapes')) as typeof import('../src/engines/blf/build/shapes.ts')
  const { packArrays } = (await load('pack')) as typeof import('../src/core/pack.ts')

  const waiting = Object.keys(builders).sort((a, b) => (slow.includes(a) ? slow.indexOf(a) : 99) - (slow.includes(b) ? slow.indexOf(b) : 99))
  const order = Object.keys(builders)
  const done = new Map<string, Done>()
  const count = Math.max(1, Math.min(4, availableParallelism() - 1))
  await Promise.all(
    Array.from({ length: count }, () => new Promise<void>((finish, fail) => {
      const worker = new Worker(resolve(workshop, 'worker.mjs'))
      const next = () => {
        const name = waiting.shift()
        if (name === undefined) void worker.terminate().then(() => finish())
        else worker.postMessage(name)
      }
      worker.on('message', (d: Done) => {
        done.set(d.name, d)
        next()
      })
      worker.on('error', fail)
      next()
    })),
  )
  const faults = [...done.values()].flatMap((d) => d.problems.map((p) => `${d.name}: ${p}`))
  if (faults.length > 0) throw new Error(`The model has faulty faces:\n${faults.join('\n')}`)

  const [packed, light] = [0, 1].map((level) => gzipSync(packArrays(order.map((name) => ({ name, ...done.get(name)!.levels[level]! }))), { level: 9 })) as [Buffer, Buffer]
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, packed)
  writeFileSync(lightOutput, light)
  const sizes = Buffer.from(JSON.stringify(order.map((name) => [name, done.get(name)!.exact.length])).padEnd(16384))
  writeFileSync(exactModel, Buffer.concat([sizes, ...order.map((name) => Buffer.from(done.get(name)!.exact.buffer))]))
  writeFileSync(mark, now)
  const before = [...done.values()].reduce((n, d) => n + d.before, 0)
  const [after, least] = [0, 1].map((level) => [...done.values()].reduce((n, d) => n + d.levels[level]!.arrays[2].length / 3, 0))
  if (process.env['MODEL_SIZES']) console.log([...done.values()].sort((a, b) => b.levels[1]!.arrays[2].length - a.levels[1]!.arrays[2].length).slice(0, 24).map((d) => `${d.name} ${d.before} > ${d.levels.map((l) => l.arrays[2].length / 3).join(' > ')}`).join('\n'))
  console.log(`Model built in ${((Date.now() - started) / 1000).toFixed(1)} s, ${(packed.length / 1e6).toFixed(1)} MB, ${after} triangles in different shapes (${before} before simplifying). Light model: ${(light.length / 1e6).toFixed(1)} MB, ${least} triangles`)
}

/** Builds the model before the site, and again when a builder changes during development. */
export const geometry = (): Plugin => ({
  name: 'engine-geometry',
  buildStart: bake,
  async handleHotUpdate({ file, server }) {
    if (!inputs.some((i) => file.replaceAll('\\', '/').includes(i))) return
    await bake()
    server.ws.send({ type: 'full-reload' })
  },
})
