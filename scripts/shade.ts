import { Matrix4, Vector3, InstancedMesh, type BufferGeometry, type Mesh } from 'three'
import type { Shade } from '../src/core/shade.ts'

const CUBE = 6
/** How far a part still takes light away, in cubes */
const REACH = 18
const RAYS = 48

/** Fills a room of small cubes with the surfaces of the closed engine and looks out of each cube near them. */
export function shadeOf(meshes: readonly Mesh[]): Shade {
  const low = new Vector3(Infinity, Infinity, Infinity)
  const high = new Vector3(-Infinity, -Infinity, -Infinity)
  const each = (use: (g: BufferGeometry, at: Matrix4) => void) => {
    const own = new Matrix4()
    for (const m of meshes) {
      m.updateWorldMatrix(true, false)
      if (!(m instanceof InstancedMesh)) use(m.geometry, m.matrixWorld)
      else for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, own)
        use(m.geometry, own.clone().premultiply(m.matrixWorld))
      }
    }
  }
  each((g, at) => {
    const box = g.boundingBox!.clone().applyMatrix4(at)
    low.min(box.min)
    high.max(box.max)
  })
  low.subScalar(CUBE * 4)
  high.addScalar(CUBE * 4)
  const count = [0, 1, 2].map((k) => Math.ceil((high.getComponent(k) - low.getComponent(k)) / CUBE)) as [number, number, number]
  const [nx, ny, nz] = count
  const full = new Uint8Array(nx * ny * nz)
  const [a, b, c, p] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  each((g, at) => {
    const pos = g.getAttribute('position')
    const index = g.getIndex()!
    for (let i = 0; i < index.count; i += 3) {
      for (const [k, v] of [a, b, c].entries()) v.fromBufferAttribute(pos, index.getX(i + k)).applyMatrix4(at).sub(low).divideScalar(CUBE)
      const n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) * 1.6) + 1
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        p.copy(a).multiplyScalar(u / n).addScaledVector(b, v / n).addScaledVector(c, (n - u - v) / n)
        full[Math.floor(p.x) + nx * (Math.floor(p.y) + ny * Math.floor(p.z))] = 1
      }
    }
  })
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / RAYS
    const r = Math.sqrt(1 - y * y)
    const t = i * 2.39996323
    return [r * Math.cos(t), y, r * Math.sin(t)] as const
  })
  const values = new Uint8Array(full.length).fill(255)
  const known = new Uint8Array(full.length)
  const near = (x: number, y: number, z: number, r: number) => {
    for (let k = Math.max(0, z - r); k <= Math.min(nz - 1, z + r); k++) for (let j = Math.max(0, y - r); j <= Math.min(ny - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(nx - 1, x + r); i++) if (full[i + nx * (j + ny * k)]) return true
    return false
  }
  for (let z = 0, at = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, at++) {
    if (full[at] || !near(x, y, z, 2)) continue
    let open = 0
    for (const [dx, dy, dz] of rays) {
      let light = 1
      for (let s = 1; s <= REACH; s++) {
        const [i, j, k] = [Math.round(x + dx * s), Math.round(y + dy * s), Math.round(z + dz * s)]
        if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) break
        if (full[i + nx * (j + ny * k)]) {
          light = (s / REACH) ** 0.8 * 0.85
          break
        }
      }
      // Light from above counts more, as it does in a room
      open += light * (1 + 0.35 * dy)
    }
    // A flat wall takes about half of the room away. That counts as open
    values[at] = Math.round(255 * Math.min(1, Math.max(0, (open / RAYS) * 1.75 - 0.06)))
    known[at] = 1
  }
  // Surfaces themselves take the value of the open cubes beside them, so that nothing dark shines through
  for (let round = 0; round < 3; round++) {
    const before = known.slice()
    for (let z = 1, at; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      at = x + nx * (y + ny * z)
      if (!full[at] || before[at]) continue
      let [sum, n] = [0, 0]
      for (const d of [1, -1, nx, -nx, nx * ny, -nx * ny]) if (before[at + d]) {
        sum += values[at + d]!
        n++
      }
      if (n === 0) continue
      values[at] = sum / n
      known[at] = 1
    }
  }
  return { min: low.toArray(), cube: CUBE, count, values }
}
