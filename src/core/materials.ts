import { Color, DataTexture, LinearMipmapLinearFilter, MeshStandardMaterial, Plane, RepeatWrapping, LinearFilter, ShaderMaterial, Vector3 } from 'three'

import { clipInHardware, wantClipping } from './clip'
import { shading } from './shade'

/**
 * Surfaces. Every material has a raw look (cast, forged) and a machined look.
 * The `finish` attribute of the geometry picks between them, so one casting
 * shows both. All grain comes from one noise texture made here in code.
 */
interface Look {
  colour: string
  metal: number
  rough: number
  /** Height of the surface grain */
  grain: number
}
export interface Surface {
  raw: Look
  machined: Look
  /** Colour of a cut face */
  cut: string
  /** Dirt, rust or heat marks: their colour and how much of them. They gather in the corners */
  stain?: readonly [string, number]
}

const surfaces = {
  castAluminium: {
    raw: { colour: '#9a9b9a', metal: 0.72, rough: 0.5, grain: 1.0 },
    machined: { colour: '#bcc0c3', metal: 0.96, rough: 0.36, grain: 0.35 },
    cut: '#b9bec3',
    stain: ['#2f2a24', 0.62],
  },
  pistonAluminium: {
    raw: { colour: '#b4b2ad', metal: 0.8, rough: 0.52, grain: 0.6 },
    machined: { colour: '#d6d5d1', metal: 0.95, rough: 0.3, grain: 0.3 },
    cut: '#d8d3c6',
  },
  /** Iron of an exhaust manifold: the heat burns it brown */
  hotIron: {
    raw: { colour: '#5d4d43', metal: 0.5, rough: 0.72, grain: 1.1 },
    machined: { colour: '#8b8580', metal: 0.85, rough: 0.42, grain: 0.2 },
    cut: '#696e73',
    stain: ['#40281a', 0.95],
  },
  forgedSteel: {
    raw: { colour: '#5d5c5b', metal: 0.85, rough: 0.55, grain: 0.75 },
    machined: { colour: '#e3e5e8', metal: 1, rough: 0.12, grain: 0.05 },
    cut: '#7d858e',
    stain: ['#2b211a', 0.4],
  },
  rodSteel: {
    raw: { colour: '#77736e', metal: 0.88, rough: 0.48, grain: 0.7 },
    machined: { colour: '#d4d6d8', metal: 1, rough: 0.22, grain: 0.1 },
    cut: '#8f8a82',
    stain: ['#2e2620', 0.35],
  },
  castIron: {
    raw: { colour: '#555657', metal: 0.7, rough: 0.62, grain: 1.0 },
    machined: { colour: '#b6b9bb', metal: 0.95, rough: 0.3, grain: 0.16 },
    cut: '#696e73',
    stain: ['#2b211a', 0.7],
  },
  polishedSteel: {
    raw: { colour: '#c4c7ca', metal: 1, rough: 0.25, grain: 0.1 },
    machined: { colour: '#e6e8ea', metal: 1, rough: 0.14, grain: 0.04 },
    cut: '#9ba3ab',
    stain: ['#3a342c', 0.3],
  },
  boltSteel: {
    raw: { colour: '#4a4b4d', metal: 0.85, rough: 0.42, grain: 0.2 },
    machined: { colour: '#55565a', metal: 0.9, rough: 0.36, grain: 0.12 },
    cut: '#5f656c',
    stain: ['#4a2f1e', 0.45],
  },
  bearingMetal: {
    raw: { colour: '#b5a58c', metal: 0.9, rough: 0.4, grain: 0.1 },
    machined: { colour: '#cfc6b4', metal: 0.95, rough: 0.24, grain: 0.06 },
    cut: '#c9a063',
  },
  chainSteel: {
    raw: { colour: '#3f4144', metal: 0.9, rough: 0.34, grain: 0.1 },
    machined: { colour: '#85888c', metal: 0.95, rough: 0.28, grain: 0.06 },
    cut: '#6b7177',
    stain: ['#1d1a16', 0.4],
  },
  springSteel: {
    raw: { colour: '#6e7378', metal: 0.95, rough: 0.3, grain: 0.06 },
    machined: { colour: '#8e9398', metal: 0.95, rough: 0.26, grain: 0.04 },
    cut: '#8b9197',
  },
  valveSteel: {
    raw: { colour: '#8d8a86', metal: 0.95, rough: 0.34, grain: 0.15 },
    machined: { colour: '#d9dbdd', metal: 1, rough: 0.16, grain: 0.05 },
    cut: '#a7adb2',
  },
  blackPlastic: {
    raw: { colour: '#17181a', metal: 0, rough: 0.82, grain: 0.35 },
    machined: { colour: '#54575b', metal: 0.2, rough: 0.62, grain: 0.1 },
    cut: '#3a3c40',
  },
  /** Plastic painted silver. Where it has no paint it is black. */
  paintedPlastic: {
    raw: { colour: '#b4b7ba', metal: 0.55, rough: 0.4, grain: 0.1 },
    machined: { colour: '#1d1f22', metal: 0, rough: 0.55, grain: 0.15 },
    cut: '#3a3c40',
    stain: ['#3d3932', 0.35],
  },
  /** Engine cover: black with a fine texture, and silver paint */
  coverPlastic: {
    raw: { colour: '#1b1d20', metal: 0, rough: 0.56, grain: 0.3 },
    machined: { colour: '#b9bcbf', metal: 0.55, rough: 0.36, grain: 0.06 },
    cut: '#3a3c40',
  },
  orangePlastic: {
    raw: { colour: '#e8590c', metal: 0, rough: 0.45, grain: 0.06 },
    machined: { colour: '#e8590c', metal: 0, rough: 0.4, grain: 0.05 },
    cut: '#c84a08',
  },
  railPlastic: {
    raw: { colour: '#3b3327', metal: 0, rough: 0.5, grain: 0.25 },
    machined: { colour: '#54493a', metal: 0, rough: 0.34, grain: 0.1 },
    cut: '#6a5b45',
  },
  gasketSteel: {
    raw: { colour: '#5e6a72', metal: 0.75, rough: 0.45, grain: 0.08 },
    machined: { colour: '#7b8790', metal: 0.85, rough: 0.35, grain: 0.05 },
    cut: '#4f6b7a',
    stain: ['#2b241d', 0.4],
  },
  rubber: {
    raw: { colour: '#151617', metal: 0, rough: 0.78, grain: 0.25 },
    machined: { colour: '#1c1d1f', metal: 0, rough: 0.6, grain: 0.1 },
    cut: '#2c2e31',
  },
  copper: {
    raw: { colour: '#a8683f', metal: 0.95, rough: 0.36, grain: 0.1 },
    machined: { colour: '#c78355', metal: 1, rough: 0.24, grain: 0.05 },
    cut: '#c07a4c',
    stain: ['#3b2415', 0.5],
  },
  brass: {
    raw: { colour: '#9c8350', metal: 0.9, rough: 0.36, grain: 0.1 },
    machined: { colour: '#c9b07a', metal: 1, rough: 0.22, grain: 0.05 },
    cut: '#bfa266',
    stain: ['#3f2f14', 0.4],
  },
  exhaustSteel: {
    raw: { colour: '#8f857a', metal: 0.92, rough: 0.38, grain: 0.2 },
    machined: { colour: '#a79d92', metal: 0.95, rough: 0.34, grain: 0.1 },
    cut: '#8d857c',
    stain: ['#5c3c22', 0.8],
  },
  ceramic: {
    raw: { colour: '#b9ab93', metal: 0, rough: 0.8, grain: 0.3 },
    machined: { colour: '#e9e7e1', metal: 0, rough: 0.22, grain: 0.02 },
    cut: '#cfc4b0',
  },
  filterPaper: {
    raw: { colour: '#b79a5e', metal: 0, rough: 0.85, grain: 0.3 },
    machined: { colour: '#c9ab6b', metal: 0, rough: 0.8, grain: 0.2 },
    cut: '#c4a768',
  },
} satisfies Record<string, Surface>

export type SurfaceName = keyof typeof surfaces

/** Small seeded generator, so the grain is the same on every visit. */
function random(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function noiseTexture(): DataTexture {
  const size = 256
  const values = new Float32Array(size * size)
  const next = random(7)
  for (const [cells, weight] of [[16, 0.3], [32, 0.28], [64, 0.24], [128, 0.18]] as const) {
    const lattice = Float32Array.from({ length: cells * cells }, next)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells
        const v = (y / size) * cells
        const i = Math.floor(u)
        const j = Math.floor(v)
        const fu = (u - i) ** 2 * (3 - 2 * (u - i))
        const fv = (v - j) ** 2 * (3 - 2 * (v - j))
        const at = (a: number, b: number) => lattice[(b % cells) * cells + (a % cells)]!
        const low = at(i, j) * (1 - fu) + at(i + 1, j) * fu
        const high = at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu
        values[y * size + x]! += (low * (1 - fv) + high * fv) * weight
      }
    }
  }
  // Red holds the height, green and blue hold its slope, so bumps stay smooth at any distance
  const data = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => values[((y + size) % size) * size + ((x + size) % size)]!
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const slope = (d: number) => Math.round(Math.min(1, Math.max(0, 0.5 + d * 4)) * 255)
      data.set([Math.round(at(x, y) * 255), slope(at(x + 1, y) - at(x - 1, y)), slope(at(x, y + 1) - at(x, y - 1)), 255], (y * size + x) * 4)
    }
  }
  const texture = new DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

let grain: DataTexture | undefined
let plain = false

/** Switches the surface grain on or off for every material. */
export function setGrain(on: boolean): void {
  if (plain === !on) return
  plain = !on
  for (const m of cache.values()) m.needsUpdate = true
}
const cache = new Map<string, MeshStandardMaterial>()

/**
 * Cutting plane shared by all clipped materials. A clipped material is slower,
 * because the graphics chip can no longer skip hidden pixels early. So only the
 * parts that the plane really goes through use one.
 */
export const cuttingPlane = new Plane(new Vector3(0, 0, -1), 0)

export const cutColour = (name: SurfaceName): string => surfaces[name].cut

export function material(name: SurfaceName, clipped = false): MeshStandardMaterial {
  const key = clipped ? `${name} cut` : name
  const known = cache.get(key)
  if (known) return known
  grain ??= noiseTexture()
  const { raw, machined, stain = ['#000000', 0] }: Surface = surfaces[name]
  const result = new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 1 })
  result.name = name
  if (clipped) {
    result.clippingPlanes = [cuttingPlane]
    result.clipShadows = true
    wantClipping(result)
  }
  const uniforms = {
    grainMap: { value: grain },
    colourRaw: { value: new Color(raw.colour) },
    colourMachined: { value: new Color(machined.colour) },
    lookRaw: { value: [raw.metal, raw.rough, raw.grain * 0.15] },
    lookMachined: { value: [machined.metal, machined.rough, machined.grain * 0.4] },
    stainColour: { value: new Color(stain[0]) }, stainAmount: { value: stain[1] },
    shadeMap: shading.map, shadeMin: shading.min, shadeSize: shading.size, shadeReach: shading.reach, shadeStrength: shading.strength,
  }
  result.onBeforeCompile = (shader, renderer) => {
    if (clipped) clipInHardware(shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    if (plain) shader.fragmentShader = `#define PLAIN\n${shader.fragmentShader}`
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float finish;\nvarying float vFinish;\nvarying vec3 vLocal;\nvarying vec3 vLocalNormal;\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;\nvLocal = position;\nvLocalNormal = normal;\nvec4 place = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nplace = instanceMatrix * place;\n#endif\nvPlace = (modelMatrix * place).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D grainMap;
        uniform vec3 colourRaw, colourMachined, lookRaw, lookMachined;
        varying float vFinish;
        varying vec3 vLocal, vLocalNormal, vPlace;
        uniform mediump sampler3D shadeMap;
        uniform vec3 shadeMin, shadeSize;
        uniform float shadeReach, shadeStrength, stainAmount;
        uniform vec3 stainColour;
        // How open the place is, a little in front of the surface, where the map knows it
        float openness(vec3 n) {
          if (shadeStrength <= 0.0) return 1.0;
          vec3 out3 = inverseTransformDirection(normalize(n), viewMatrix) * (gl_FrontFacing ? 1.0 : -1.0);
          return texture(shadeMap, (vPlace + out3 * shadeReach * 1.1 - shadeMin) / shadeSize).r;
        }
        uniform mat3 normalMatrix;
        // Height in x, slope along the three axes in yzw
        vec4 across(vec3 p, vec3 w) {
          vec3 a = texture2D(grainMap, p.yz).rgb, b = texture2D(grainMap, p.zx).rgb, c = texture2D(grainMap, p.xy).rgb;
          a.yz -= 0.5; b.yz -= 0.5; c.yz -= 0.5;
          return vec4(a.x * w.x + b.x * w.y + c.x * w.z, b.z * w.y + c.y * w.z, a.y * w.x + c.z * w.z, a.z * w.x + b.y * w.y);
        }
        const mat3 askew = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
        vec3 bumped(vec3 n, vec3 slope) {
          vec3 g = normalMatrix * slope;
          return normalize(n - (g - dot(g, n) * n));
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float open = openness(vNormal);
        #ifdef PLAIN
        float machined = min(vFinish, 1.0);
        vec3 look = mix(lookRaw, lookMachined, machined);
        diffuseColor.rgb = mix(colourRaw, colourMachined, machined);
        float fine = 0.5, marks = 0.5, patchy = 0.5;
        #else
        vec3 side = pow(abs(normalize(vLocalNormal)), vec3(6.0));
        side /= side.x + side.y + side.z;
        float machined = min(vFinish, 1.0);
        bool turnedFace = machined > 0.5;
        // Close up: fine grain at an odd angle on castings, or tool marks, which are the same grain stretched along
        // one direction. One look at the texture serves both, because a face is either one or the other
        vec3 stretch = vFinish > 1.5 ? vec3(0.0035, 0.085, 0.0035) : vec3(0.0035, 0.085, 0.085);
        vec3 turned = askew * vLocal, turnedSide = pow(abs(askew * normalize(vLocalNormal)), vec3(4.0));
        turnedSide /= turnedSide.x + turnedSide.y + turnedSide.z;
        vec4 near = across(turnedFace ? vLocal * stretch : turned * 0.0231, turnedFace ? side : turnedSide);
        // From further away: a second size, so that no pattern repeats on large faces
        vec4 large = across(vLocal * 0.0093 + 0.21, side);
        float fine = turnedFace ? 0.5 : mix(near.x, large.x, 0.4);
        float marks = turnedFace ? near.x : 0.5;
        vec3 rawSlope = turnedFace ? large.yzw * 0.7 : near.yzw * askew + large.yzw * 0.7;
        vec3 toolSlope = turnedFace ? near.yzw * stretch / 0.085 : vec3(0.0);
        vec3 look = mix(lookRaw, lookMachined, machined);
        diffuseColor.rgb = mix(colourRaw * (0.86 + 0.28 * large.x), colourMachined * (0.95 + 0.1 * marks), machined);
        float patchy = large.x;
        #endif
        // Dirt and rust sit in the corners and in patches, and much less on machined faces
        float stained = clamp((1.15 * (1.0 - open) + 0.5 * smoothstep(0.4, 0.85, patchy)) * stainAmount * (1.0 - 0.65 * machined), 0.0, 0.92);
        diffuseColor.rgb = mix(diffuseColor.rgb, stainColour, stained);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(look.y * mix(0.86 + 0.3 * fine, 0.8 + 0.4 * marks, machined) + 0.22 * stained, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = look.x * (1.0 - 0.75 * stained);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifndef PLAIN
        normal = bumped(normal, mix(rawSlope, toolSlope, machined) * look.z);
        #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `if (shadeStrength > 0.0) {
          float dim = mix(1.0, pow(open, 1.6), shadeStrength);
          reflectedLight.indirectDiffuse *= dim;
          reflectedLight.indirectSpecular *= dim * mix(1.0, dim, 0.4);
          float shy = mix(1.0, dim, 0.55);
          reflectedLight.directDiffuse *= shy;
          reflectedLight.directSpecular *= shy;
        }`,
      )
  }
  result.customProgramCacheKey = () => `${plain ? 'plain' : 'surface'}${clipped ? ' cut' : ''}`
  cache.set(key, result)
  return result
}

/** The version of a surface for parts that the cutting plane goes through */
export const clippedLike = (plain: { name: string }) => material(plain.name as SurfaceName, true)

let glass: ShaderMaterial | undefined

/** See-through look for castings and covers: clear in the middle, brighter along the edges. */
export function glassMaterial(): ShaderMaterial {
  glass ??= new ShaderMaterial({
    transparent: true, depthWrite: false, clipping: true,
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN, vV;
      void main() {
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <project_vertex>
        #include <clipping_planes_vertex>
        vN = transformedNormal; vV = -mvPosition.xyz;
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      varying vec3 vN, vV;
      void main() {
        #include <clipping_planes_fragment>
        float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        gl_FragColor = vec4(mix(vec3(0.33, 0.37, 0.41), vec3(0.72, 0.76, 0.8), edge), 0.035 + 0.3 * edge);
      }`,
  })
  return glass
}

export function disposeMaterials(): void {
  glass?.dispose()
  glass = undefined
  for (const m of cache.values()) m.dispose()
  cache.clear()
  grain?.dispose()
  grain = undefined
}
