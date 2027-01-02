import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { gzipSync } from 'node:zlib'
import { build, type Plugin } from 'vite'

/** Every engine and car with a model. The slow shapes go first, so that no worker ends up alone with them. */
const slow = {
  blf: ['head', 'headInside', 'block', 'headCylinder', 'camHousing', 'upperManifold', 'alternator', 'exhaustManifold', 'lowerManifold', 'distribution', 'fuelRail'],
  bse: ['head', 'headCylinder', 'headCylinderMirrored', 'block', 'camFrame', 'upperManifold', 'lowerManifold', 'exhaustManifold', 'alternator', 'sump', 'filterBracket'],
  jetta5: ['knuckle', 'rearKnuckle', 'frontFrame', 'gearbox', 'tank', 'caliper', 'rim', 'lowerLink', 'rearCaliper', 'engineLine', 'breather', 'rearFrame'],
}
export type ModelName = keyof typeof slow
export const models = Object.keys(slow) as ModelName[]
export const folderOf = (e: ModelName) => (e === 'jetta5' ? `src/cars/${e}` : `src/engines/${e}`)
/** Largest change to a surface in millimetres, for the full and the light model. Sheet metal is seen from further away */
const errorsOf = (e: ModelName) => (e === 'jetta5' ? [0.25, 1.2] : [0.05, 0.9])
/** Everything the shape of a model depends on. */
const inputsOf = (e: ModelName) => ['src/core', 'src/engines/types.ts', `${folderOf(e)}/facts.ts`, `${folderOf(e)}/build`, 'scripts/simplify.ts', 'scripts/geometry.worker.ts']
/** The full model and the light one */
export const outputsOf = (e: ModelName) => [`${folderOf(e)}/generated/geometry.bin`, `${folderOf(e)}/generated/geometry-light.bin`] as const
const workshop = 'node_modules/.cache/volksmotor'
/** Exact positions for the collision test, whose gaps are smaller than the simplifying error. Not shipped. */
export const exactOf = (e: ModelName) => `node_modules/.cache/volksmotor-${e}-exact.bin`
const markOf = (e: ModelName) => `${outputsOf(e)[0]}.txt`

const filesIn = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).sort().flatMap((f) => filesIn(join(path, f))) : [path]

function fingerprint(e: ModelName): string {
  const hash = createHash('sha256')
  for (const f of inputsOf(e).flatMap(filesIn)) hash.update(f.replaceAll('\\', '/')).update(readFileSync(f))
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

const upToDate = (e: ModelName, now: string) => [...outputsOf(e), exactOf(e), markOf(e)].every((f) => existsSync(f)) && readFileSync(markOf(e), 'utf8') === now

/** Runs the builders of every engine for which something has changed. */
export async function bake(): Promise<void> {
  const stale = models.map((e) => ({ e, now: fingerprint(e) })).filter(({ e, now }) => !upToDate(e, now))
  if (stale.length === 0) return
  await build({
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: true, outDir: workshop, emptyOutDir: true, minify: false,
      rolldownOptions: {
        input: { worker: 'scripts/geometry.worker.ts', pack: 'src/core/pack.ts', ...Object.fromEntries(stale.map(({ e }) => [`shapes-${e}`, `${folderOf(e)}/build/shapes.ts`])) },
        output: { entryFileNames: '[name].mjs' }, preserveEntrySignatures: 'strict',
      },
    },
  })
  // One after another: each engine keeps all the workers busy
  for (const { e, now } of stale) await bakeOne(e, now)
}

async function bakeOne(engine: ModelName, now: string): Promise<void> {
  const started = Date.now()
  const [output, lightOutput] = outputsOf(engine)
  const load = (name: string) => import(pathToFileURL(resolve(workshop, `${name}.mjs`)).href + `?${now}`) as Promise<unknown>
  const { builders } = (await load(`shapes-${engine}`)) as { builders: Record<string, unknown> }
  const { packArrays } = (await load('pack')) as typeof import('../src/core/pack.ts')

  const order = Object.keys(builders)
  const late = (name: string) => (slow[engine].includes(name) ? slow[engine].indexOf(name) : 99)
  const waiting = [...order].sort((a, b) => late(a) - late(b))
  const done = new Map<string, Done>()
  const count = Math.max(1, Math.min(4, availableParallelism() - 1))
  await Promise.all(
    Array.from({ length: count }, () => new Promise<void>((finish, fail) => {
      const worker = new Worker(resolve(workshop, 'worker.mjs'), { workerData: { name: engine, errors: errorsOf(engine) } })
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
  if (faults.length > 0) throw new Error(`The ${engine} model has faulty faces:\n${faults.join('\n')}`)

  const [packed, light] = [0, 1].map((level) => gzipSync(packArrays(order.map((name) => ({ name, ...done.get(name)!.levels[level]! }))), { level: 9 })) as [Buffer, Buffer]
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, packed)
  writeFileSync(lightOutput, light)
  const sizes = Buffer.from(JSON.stringify(order.map((name) => [name, done.get(name)!.exact.length])).padEnd(16384))
  mkdirSync(dirname(exactOf(engine)), { recursive: true })
  writeFileSync(exactOf(engine), Buffer.concat([sizes, ...order.map((name) => Buffer.from(done.get(name)!.exact.buffer))]))
  writeFileSync(markOf(engine), now)
  const before = [...done.values()].reduce((n, d) => n + d.before, 0)
  const [after, least] = [0, 1].map((level) => [...done.values()].reduce((n, d) => n + d.levels[level]!.arrays[2].length / 3, 0))
  if (process.env['MODEL_SIZES']) console.log([...done.values()].sort((a, b) => b.levels[1]!.arrays[2].length - a.levels[1]!.arrays[2].length).slice(0, 24).map((d) => `${d.name} ${d.before} > ${d.levels.map((l) => l.arrays[2].length / 3).join(' > ')}`).join('\n'))
  console.log(`Model of the ${engine} built in ${((Date.now() - started) / 1000).toFixed(1)} s, ${(packed.length / 1e6).toFixed(1)} MB, ${after} triangles in different shapes (${before} before simplifying). Light model: ${(light.length / 1e6).toFixed(1)} MB, ${least} triangles`)
}

/** Builds the model before the site, and again when a builder changes during development. */
export const geometry = (): Plugin => ({
  name: 'engine-geometry',
  buildStart: bake,
  async handleHotUpdate({ file, server }) {
    if (!models.flatMap(inputsOf).some((i) => file.replaceAll('\\', '/').includes(i))) return
    await bake()
    server.ws.send({ type: 'full-reload' })
  },
})
