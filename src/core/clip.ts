import type { Material, Mesh, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'

const EXTENSION = 'WEBGL_clip_cull_distance'

/**
 * Lets the graphics chip cut triangles at the plane. The usual way throws away
 * single pixels in the shader, and then every hidden layer has to be worked out
 * in full. Measured here, that made the cut view five times slower. Browsers
 * without this feature keep the usual way.
 */
export function clipInHardware(shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer): void {
  if (!renderer.extensions.has(EXTENSION)) return
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'uniform vec4 clippingPlanes[1];\nvoid main() {')
    .replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>\ngl_ClipDistance[0] = clippingPlanes[0].w + dot(mvPosition.xyz, clippingPlanes[0].xyz);')
  shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', '')
}

/** Asks for the shader feature. Must be set before the material is first used. */
export function wantClipping<M extends Material>(material: M): M {
  return Object.assign(material, { extensions: { clipCullDistance: true } })
}

/** Switches the feature on around the drawing of one mesh. */
export function clipWhile(mesh: Mesh, active: () => boolean): void {
  const gate = (on: boolean) => (renderer: WebGLRenderer) => {
    if (!active() || !renderer.extensions.has(EXTENSION)) return
    const gl = renderer.getContext()
    const plane = (renderer.extensions.get(EXTENSION) as { CLIP_DISTANCE0_WEBGL: number }).CLIP_DISTANCE0_WEBGL
    if (on) gl.enable(plane)
    else gl.disable(plane)
  }
  mesh.onBeforeRender = gate(true)
  mesh.onAfterRender = gate(false)
}
