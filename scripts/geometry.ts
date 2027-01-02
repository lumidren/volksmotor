import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { gzipSync } from 'node:zlib'
import type { BufferGeometry } from 'three'
import { build, type Plugin } from 'vite'
import type { EngineModel } from '../src/core/model.ts'

/** Every folder of an engine that builds a model */
const engines = readdirSync('src/engines').filter((e) => existsSync(`src/engines/${e}/build/shapes.ts`))
/** Everything the shape of an engine depends on. */
/** Only what the builders use. A change to the 3D view does not change any shape */
const shared = [...['geometry', 'parts', 'belt.ts', 'chain.ts', 'kinematics.ts', 'valvetrain.ts', 'pack.ts', 'shade.ts', 'assembly.ts'].map((f) => `src/core/${f}`), 'src/engines/types.ts', 'src/engines/factMakers.ts', 'scripts/simplify.ts', 'scripts/shade.ts', 'scripts/geometry.worker.ts']
/** Folders with builders that several engines share */
const families: Record<string, string> = { bwa: 'fours', ccz: 'fours', r32: 'vr6', r36: 'vr6' }
const own = (engine: string) => [`src/engines/${engine}/facts.ts`, `src/engines/${engine}/build`, ...(families[engine] ? [`src/engines/${families[engine]}`] : [])]
/** Own folder for each process, because the site and the tests may build at the same time */
const workshop = `node_modules/.cache/volksmotor/${process.pid}`
/** Exact positions for the collision test, whose gaps are smaller than the simplifying error. Not shipped. */
export const exactModel = (engine: string) => `node_modules/.cache/volksmotor-${engine}-exact.bin`
/** The slow ones go first, so that no worker ends up alone with them. */
const slow = ['head', 'headInside', 'block', 'camCover', 'headCylinder', 'camHousing', 'upperManifold', 'alternator', 'exhaustManifold', 'lowerManifold', 'distribution', 'fuelRail']

const filesIn = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).sort().flatMap((f) => filesIn(join(path, f))) : [path]

function fingerprint(engine: string): string {
  const hash = createHash('sha256')
  for (const f of [...shared, ...own(engine)].flatMap(filesIn)) hash.update(f.replaceAll('\\', '/')).update(readFileSync(f))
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

/** Runs the builders of every engine for which something has changed. One engine after the other, to save memory. */
export async function bake(): Promise<void> {
  // While working on one engine: BAKE=r32 leaves the others as they are
  const wanted = process.env['BAKE']?.split(',') ?? engines
  for (const engine of engines) if (wanted.includes(engine)) await bakeEngine(engine)
}

async function bakeEngine(engine: string): Promise<void> {
  const output = `src/engines/${engine}/generated/geometry.bin`
  const lightOutput = `src/engines/${engine}/generated/geometry-light.bin`
  const shadeOutput = `src/engines/${engine}/generated/shade.bin`
  const exact = exactModel(engine)
  const mark = `${output}.txt`
  const now = fingerprint(engine)
  if (existsSync(output) && existsSync(lightOutput) && existsSync(shadeOutput) && existsSync(exact) && existsSync(mark) && readFileSync(mark, 'utf8') === now) return
  const started = Date.now()
  await build({
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: true, outDir: workshop, emptyOutDir: true, minify: false,
      rolldownOptions: { input: { worker: 'scripts/geometry.worker.ts', pack: 'src/core/pack.ts', shade: 'scripts/shade.ts', map: 'src/core/shade.ts', model: `src/engines/${engine}/build/index.ts`, shapes: `src/engines/${engine}/build/shapes.ts` }, output: { entryFileNames: '[name].mjs' }, preserveEntrySignatures: 'strict' },
    },
  })
  const load = (name: string) => import(pathToFileURL(resolve(workshop, `${name}.mjs`)).href + `?${now}`) as Promise<unknown>
  const { builders } = (await load('shapes')) as typeof import('../src/engines/blf/build/shapes.ts')
  const { packArrays, unpack } = (await load('pack')) as typeof import('../src/core/pack.ts')
  const { shadeOf } = (await load('shade')) as typeof import('./shade.ts')
  const { packShade } = (await load('map')) as typeof import('../src/core/shade.ts')
  const { assemble } = (await load('model')) as { assemble(shapes: Record<string, BufferGeometry>): EngineModel }

  const waiting = Object.keys(builders).sort((a, b) => (slow.includes(a) ? slow.indexOf(a) : 99) - (slow.includes(b) ? slow.indexOf(b) : 99))
  const order = Object.keys(builders)
  const done = new Map<string, Done>()
  const count = Math.max(1, Math.min(4, availableParallelism() - 1))
  await Promise.all(
    Array.from({ length: count }, () => new Promise<void>((finish, fail) => {
      const worker = new Worker(resolve(workshop, 'worker.mjs'), { workerData: engine })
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

  const raw = [0, 1].map((level) => packArrays(order.map((name) => ({ name, ...done.get(name)!.levels[level]! })))) as [Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>]
  const [packed, light] = raw.map((r) => gzipSync(r, { level: 9 })) as [Buffer, Buffer]
  const model = assemble(unpack(raw[1].buffer))
  model.pose(0)
  model.root.updateMatrixWorld(true)
  const outside = model.parts.flatMap((p) => [p.mesh, ...(p.more ?? [])].filter((m) => !p.hidden?.includes(m)))
  const shade = gzipSync(packShade(shadeOf(outside)), { level: 9 })
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, packed)
  writeFileSync(lightOutput, light)
  writeFileSync(shadeOutput, shade)
  const sizes = Buffer.from(JSON.stringify(order.map((name) => [name, done.get(name)!.exact.length])).padEnd(16384))
  writeFileSync(exact, Buffer.concat([sizes, ...order.map((name) => Buffer.from(done.get(name)!.exact.buffer))]))
  writeFileSync(mark, now)
  rmSync(workshop, { recursive: true, force: true })
  const before = [...done.values()].reduce((n, d) => n + d.before, 0)
  const [after, least] = [0, 1].map((level) => [...done.values()].reduce((n, d) => n + d.levels[level]!.arrays[2].length / 3, 0))
  if (process.env['MODEL_SIZES']) console.log([...done.values()].sort((a, b) => b.levels[1]!.arrays[2].length - a.levels[1]!.arrays[2].length).slice(0, 24).map((d) => `${d.name} ${d.before} > ${d.levels.map((l) => l.arrays[2].length / 3).join(' > ')}`).join('\n'))
  console.log(`Model ${engine} built in ${((Date.now() - started) / 1000).toFixed(1)} s, ${(packed.length / 1e6).toFixed(1)} MB, ${after} triangles in different shapes (${before} before simplifying). Light model: ${(light.length / 1e6).toFixed(1)} MB, ${least} triangles. Light map: ${(shade.length / 1e6).toFixed(2)} MB`)
}

/** Builds the model before the site, and again when a builder changes during development. */
export const geometry = (): Plugin => ({
  name: 'engine-geometry',
  enforce: 'pre',
  buildStart: bake,
  // Some modules hold sizes that the page needs beside builders that it does not. The tool that cuts solids stays at home
  resolveId: (id) => (id === 'manifold-3d' ? '\0no-solids' : undefined),
  load: (id) => (id === '\0no-solids' ? 'export default () => ({ setup() {} })' : undefined),
  async handleHotUpdate({ file, server }) {
    if (![...shared, ...engines.flatMap(own)].some((i) => file.replaceAll('\\', '/').includes(i))) return
    await bake()
    server.ws.send({ type: 'full-reload' })
  },
})
