// Runs every check in order and stops at the first failure.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const started = Date.now()
const JS_LIMIT_KB = 350

function run(label, script, args) {
  const t = Date.now()
  const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' })
  if (result.status !== 0) fail(`${label} failed`)
  console.log(`ok  ${label} (${((Date.now() - t) / 1000).toFixed(1)} s)`)
}
function fail(text) {
  console.error(`\nFAILED: ${text}`)
  process.exit(1)
}
function filesIn(dir, skip = new Set()) {
  return readdirSync(dir).flatMap((name) => {
    if (skip.has(name)) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesIn(path, skip) : [path]
  })
}

run('types', 'node_modules/typescript/bin/tsc', ['-p', '.'])
run('lint', 'node_modules/eslint/bin/eslint.js', ['.'])
run('tests', 'node_modules/vitest/vitest.mjs', ['run'])
run('build', 'node_modules/vite/bin/vite.js', ['build', '--logLevel', 'warn'])

const built = filesIn('dist')
// The library that cuts the shapes belongs to the build step. Flows and bay may only import the layout files
if (built.some((f) => f.endsWith('.wasm'))) fail('the page loads a library that only the build step needs')

// The body of the car was made by somebody else. It may only be used on this computer
if (built.some((f) => /\.(glb|gltf)$/i.test(f) || (/\.js$/.test(f) && /jettaa5|jetta\.glb/.test(readFileSync(f, 'utf8'))))) fail('the built page contains the body model of the car')

// Size of the JavaScript a visitor downloads
const jsKb = built
  .filter((f) => f.endsWith('.js'))
  .reduce((sum, f) => sum + gzipSync(readFileSync(f)).length / 1024, 0)
if (jsKb > JS_LIMIT_KB) fail(`JavaScript is ${jsKb.toFixed(0)} KB compressed, the limit is ${JS_LIMIT_KB} KB`)
console.log(`ok  size: ${jsKb.toFixed(0)} KB of JavaScript, compressed`)

// No private or foreign documents
const all = [...filesIn('.', new Set(['node_modules', '.git', 'dist'])), ...built]
for (const f of all) {
  if (/\.pdf$/i.test(f) || readFileSync(f).subarray(0, 5).toString('latin1') === '%PDF-') fail(`PDF found: ${f}`)
}
const reference = resolve('..', 'vw-engines', 'reference')
if (existsSync(reference)) {
  const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
  const privateHashes = new Set(filesIn(reference).map(hash))
  for (const f of all) if (privateHashes.has(hash(f))) fail(`private reference file found: ${f}`)
}
console.log('ok  no PDF or private reference file')

// Nothing may be loaded from another server. Source links are only followed when clicked.
const allowed = [/^https?:\/\/www\.w3\.org\//]
const known = ['src/engines', 'src/cars'].flatMap((folder) => readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join(folder, d.name, 'sources.ts')))
  .flatMap((file) => readFileSync(file, 'utf8').match(/https?:\/\/[^'"`\s]+/g) ?? [])
  // Longer links first, so that no link leaves the end of another one behind
  .sort((a, b) => b.length - a.length)
for (const f of built.filter((x) => /\.(js|css|html)$/.test(x))) {
  let text = readFileSync(f, 'utf8')
  if (f.endsWith('.js')) for (const link of known) text = text.replaceAll(link, '')
  for (const url of text.match(/https?:\/\/[^'"`\s)\\<]+/g) ?? []) {
    if (/\.js$/.test(f) && allowed.some((a) => a.test(url))) continue
    fail(`outside address in ${f}: ${url}`)
  }
}
console.log('ok  no outside requests')
console.log(`\nAll checks passed in ${((Date.now() - started) / 1000).toFixed(0)} s`)
