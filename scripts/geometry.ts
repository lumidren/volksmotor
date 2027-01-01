import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { runnerImport, type Plugin } from 'vite'
import { simplify } from './simplify.ts'

/** Everything the shape of an engine depends on. */
const inputs = ['src/core/geometry', 'src/core/kinematics.ts', 'src/core/pack.ts', 'src/engines/blf/facts.ts', 'src/engines/blf/build', 'scripts/simplify.ts']
/** Largest change to a surface, in millimetres */
const ERROR = 0.03
const output = 'src/engines/blf/generated/geometry.bin'

const filesIn = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).sort().flatMap((f) => filesIn(join(path, f))) : [path]

function fingerprint(): string {
  const hash = createHash('sha256')
  for (const f of inputs.flatMap(filesIn)) hash.update(f).update(readFileSync(f))
  return hash.digest('hex')
}

/** Runs the builders when something they depend on has changed. */
export async function bake(): Promise<void> {
  const mark = `${output}.txt`
  const now = fingerprint()
  if (existsSync(output) && existsSync(mark) && readFileSync(mark, 'utf8') === now) return
  const started = Date.now()
  type Shapes = typeof import('../src/engines/blf/build/shapes')
  type Pack = typeof import('../src/core/pack')
  const load = async <T>(file: string) => (await runnerImport<T>(file, { configFile: false, logLevel: 'error' })).module
  const { buildShapes } = await load<Shapes>('./src/engines/blf/build/shapes.ts')
  const { pack } = await load<Pack>('./src/core/pack.ts')
  const shapes = Object.entries(buildShapes())
  const count = (list: [string, { getAttribute(name: string): { count: number } }][]) => list.reduce((sum, [, g]) => sum + g.getAttribute('position').count / 3, 0)
  const light = await Promise.all(shapes.map(async ([name, g]): Promise<[string, typeof g]> => [name, await simplify(g, ERROR)]))
  console.log(`Different shapes: ${count(shapes)} triangles, ${count(light)} after simplifying`)
  const packed = gzipSync(pack(Object.fromEntries(light)), { level: 9 })
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, packed)
  writeFileSync(mark, now)
  console.log(`Model built in ${((Date.now() - started) / 1000).toFixed(1)} s, ${(packed.length / 1024).toFixed(0)} KB`)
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
