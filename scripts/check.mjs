// Runs every check in order and stops at the first failure.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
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

// Size of the JavaScript that someone downloads who opens one engine. Each engine has its own files, which
// are only loaded when it is chosen. So the largest engine counts, together with everything that all of them share.
const built = filesIn('dist')
const scripts = new Map(built.filter((f) => f.endsWith('.js')).map((f) => [basename(f), readFileSync(f, 'utf8')]))
const size = (names) => [...names].reduce((sum, n) => sum + gzipSync(scripts.get(n)).length / 1024, 0)
/** Files that a file loads: at once, or later with import() */
const loads = (name) => [...scripts.get(name).matchAll(/(?:from|import\(?|new URL\()\s*["'`]\.?\/?(?:assets\/)?([\w.-]+\.js)["'`]/g)].map((m) => m[1]).filter((n) => scripts.has(n))
const isEngine = (name) => name.startsWith('kit-')
function reach(name, skip, seen = new Set()) {
  if (seen.has(name) || skip(name)) return seen
  seen.add(name)
  for (const n of loads(name)) reach(n, skip, seen)
  return seen
}
const entry = [...scripts.keys()].find((n) => n.startsWith('index-'))
const shared = reach(entry, isEngine)
const kits = [...new Set([...shared].flatMap(loads).filter(isEngine))]
const visits = kits.map((k) => new Set([...shared, ...reach(k, (n) => n !== k && isEngine(n))]))
const forgotten = [...scripts.keys()].filter((n) => !visits.some((v) => v.has(n)))
const engineCount = (readFileSync('src/engines/index.ts', 'utf8').match(/import\('\.\/\w+\/kit'\)/g) ?? []).length
if (kits.length !== engineCount) fail(`found the code of ${kits.length} engines in the build, but ${engineCount} are listed`)
// A file that nothing seems to load is counted for everyone, so that the result is never too small
const jsKb = Math.max(...visits.map(size)) + size(forgotten)
if (jsKb > JS_LIMIT_KB) fail(`JavaScript for one engine is ${jsKb.toFixed(0)} KB compressed, the limit is ${JS_LIMIT_KB} KB`)
console.log(`ok  size: ${jsKb.toFixed(0)} KB of JavaScript for one engine, compressed. All ${kits.length} engines together: ${size(scripts.keys()).toFixed(0)} KB`)

// The tools that build the models are not for visitors
if (built.some((f) => f.endsWith('.wasm'))) fail('a building tool is in the site')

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
const known = filesIn('src/engines').filter((f) => f.endsWith('sources.ts')).flatMap((f) => readFileSync(f, 'utf8').match(/https?:\/\/[^'"`\s]+/g) ?? [])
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
