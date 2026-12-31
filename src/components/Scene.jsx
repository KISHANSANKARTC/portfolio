import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scroll, prefersReducedMotion } from '../scroll.js'
import Stage3D from './Stage3D.jsx'

// Background: a slow terrain of data points. One draw call, animated in the shader.
const vert = `
uniform float uT, uP, uPx; varying float vH; varying float vD;
void main(){
  vec3 p = position;
  float t = uT * .25 + uP * 6.;
  float h = sin(p.x*.42 + t)*.55 + sin(p.z*.55 - t*1.3)*.45 + sin((p.x+p.z)*.23 + t*.7)*.7;
  p.y += h; vH = h;
  vec4 mv = modelViewMatrix * vec4(p,1.);
  vD = -mv.z;
  gl_PointSize = (1.3 + max(h,0.)*1.5) * uPx * (9. / vD);
  gl_Position = projectionMatrix * mv;
}`
const frag = `
varying float vH; varying float vD;
void main(){
  float d = length(gl_PointCoord - .5); if(d > .5) discard;
  vec3 c = mix(vec3(.42,.43,.46), vec3(.83,1.,.1), smoothstep(.55, 1.5, vH));
  gl_FragColor = vec4(c, .5 * smoothstep(26., 9., vD) * smoothstep(6., 10., vD));
}`

function Terrain({ lite }) {
  const mat = useRef()
  const reduced = prefersReducedMotion()
  const geo = useMemo(() => {
    const nx = lite ? 70 : 130
    const nz = lite ? 40 : 64
    const a = new Float32Array(nx * nz * 3)
    let k = 0
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        a[k++] = (i / (nx - 1) - 0.5) * 40
        a[k++] = 0
        a[k++] = 5 - (j / (nz - 1)) * 27
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(a, 3))
    return g
  }, [lite])
  const uniforms = useMemo(() => ({ uT: { value: 0 }, uP: { value: 0 }, uPx: { value: 1 } }), [])
  useFrame((s, dt) => {
    const u = mat.current.uniforms
    if (!reduced) {
      u.uT.value += Math.min(dt, 0.05)
      u.uP.value += (scroll.progress - u.uP.value) * 0.05
      s.camera.position.x += (s.pointer.x * 0.8 - s.camera.position.x) * 0.03
    }
    u.uPx.value = s.gl.getPixelRatio()
  })
  return (
    <points geometry={geo} position={[0, -3.1, 0]} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}

export default function Scene({ lite }) {
  return (
    <div className="scene" aria-hidden="true">
      <Stage3D optional camera={{ position: [0, 0.4, 8], fov: 50 }} dpr={lite ? 1 : [1, 1.5]} antialias={false}>
        <color attach="background" args={['#080808']} />
        <Terrain lite={lite} />
      </Stage3D>
    </div>
  )
}
