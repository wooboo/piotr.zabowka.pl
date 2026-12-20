import * as T from 'three'
import { lookup, W, H } from './geodesics.js'
import relativity from './orbit.glsl'
import cosmos from './cosmos.glsl'
export const clamp = (x) => Math.max(0, Math.min(1, x))
export function ease(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function camera(q, w, h) {
  const phone = clamp((1.1 - w / h) * 2.1)
  const shift = ease(13, 14.1, q)
  const cx = 0.748 - 0.24 * phone
  const cy = 0.525 + 0.183 * phone
  const ratio = Math.min(1, w / h)
  const sweep =
    (0.08 + 0.43 * ease(1.6, 3.8, q) + 3.6 * ease(4.05, 6.45, q)) * (0.56 + 0.44 * ratio)
  const radius = 0.145 * ratio * (0.59 + 0.41 * ease(11.25, 12.42, q) + 0.066 * shift)
  const field = 0.56 / Math.hypot(w / h, 1)
  // Solve bcrit = r sin(alpha) / (1 - sqrt(2/r) cos(alpha)).
  let r = 5.196 / (radius * field)
  const a = Math.atan(radius * field)
  for (let i = 0; i < 6; i++) r = (5.19615242 * (1 - Math.sqrt(2 / r) * Math.cos(a))) / Math.sin(a)
  const dive = ease(15.03, 16, q)
  r = Math.exp(Math.log(r) * (1 - dive) + Math.log(4) * dive)
  const zoom = 1 - 0.33 * ease(15.28, 15.92, q)
  return {
    x: cx + (0.5 - cx) * shift,
    y: cy + (0.567 - cy) * shift - 0.067 * ease(15.05, 15.87, q),
    sweep,
    r,
    field: field * zoom,
    radius,
    phone,
    ratio,
  }
}
export function engine(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  renderer.debug.onShaderError = (gl, p, v, f) => {
    throw Error(gl.getShaderInfoLog(f) + gl.getShaderInfoLog(v))
  }
  const paths = new T.DataTexture(lookup(), W, H, T.RedFormat, T.FloatType)
  paths.needsUpdate = true
  let seed = 831
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const cloud = new T.Data3DTexture(
    Uint8Array.from({ length: 64 ** 3 }, () => random() * 256),
    64,
    64,
    64,
  )
  cloud.format = T.RedFormat
  cloud.wrapS = cloud.wrapT = cloud.wrapR = T.RepeatWrapping
  cloud.magFilter = cloud.minFilter = T.LinearFilter
  cloud.needsUpdate = true
  const uniforms = {
    paths: { value: paths },
    cloud: { value: cloud },
    resolution: { value: new T.Vector2() },
    focus: { value: new T.Vector2() },
  }
  for (let name of ['stage', 'scale', 'time', 'sweep', 'tilt', 'invRadius', 'disc', 'ratio'])
    uniforms[name] = { value: 0 }
  const scene = new T.Scene(),
    camera2D = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera2D.position.z = 2
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: relativity + '\n' + cosmos,
    }),
  )
  scene.add(sky)
  const points = new T.BufferGeometry(),
    positions = [],
    colors = []
  const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(random() * 6.283)
  for (let i = 0; i < 68000; i++) {
    const r = -Math.log(0.004 + 0.996 * random()) * 0.232
    const arm = (i % 2) * Math.PI + 4.5 * Math.log(r + 0.18) - 0.74 + normal() * 0.19
    const a = i % 6 === 0 ? random() * 6.283 : arm
    const z = normal() * (0.019 + 0.026 * r)
    positions.push(r * Math.cos(a), r * Math.sin(a), z)
    let c = random()
    colors.push(
      ...(r < 0.098 || c < 0.16
        ? [1, 0.62, 0.34]
        : c < 0.24
          ? [1, 0.32, 0.51]
          : c < 0.64
            ? [0.38, 0.58, 1]
            : [0.86, 0.92, 1]),
      random(),
    )
  }
  points.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  points.setAttribute('tint', new T.Float32BufferAttribute(colors, 4))
  const galaxy = new T.Points(
    points,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `uniform float stage,sweep,time;
  uniform vec2 resolution,focus;
  attribute vec4 tint;varying vec4 light;
  void main(){
   float a=time*.0075,c=cos(a),s=sin(a);
   vec2 v=mat2(c,-s,s,c)*position.xy;
   float z=v.y*.86+position.z*.51;
   float inv=1./max(.04,1.-sweep*z*.49);
   vec2 xy=mat2(.892,.453,-.453,.892)*vec2(v.x,v.y*.51-position.z*.86)*sweep*inv;
   gl_Position=vec4((focus+xy*resolution.y/resolution-.5)*2.,0.,1.);
   float k=pow(tint.a,8.);
   gl_PointSize=clamp((1.4+3.1*k)*sweep*1.35*resolution.y/750.*inv,1.15,21.);
   light=vec4(tint.rgb,(.083+k*.61)*smoothstep(2.2,3.3,stage)*(1.-smoothstep(4.76,6.25,stage))*(1.-smoothstep(3.,7.,inv)));
  }`,
      fragmentShader: `varying vec4 light;
  void main(){float v=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(light.rgb,light.a*v*v);}`,
    }),
  )
  galaxy.frustumCulled = false
  scene.add(galaxy)
  let w = 0,
    h = 0
  return function draw(q, t, width, height, dpr) {
    const cam = camera(q, width, height)
    const x = Math.round(width * dpr),
      y = Math.round(height * dpr)
    if (x !== w || y !== h) {
      w = x
      h = y
      renderer.setSize(w, h, false)
      uniforms.resolution.value.set(w, h)
    }
    uniforms.focus.value.set(cam.x, cam.y)
    uniforms.time.value = t + q * 1.24
    uniforms.stage.value = q
    uniforms.ratio.value = cam.ratio
    uniforms.sweep.value = cam.sweep
    uniforms.scale.value = cam.field
    uniforms.invRadius.value = 1 / cam.r
    uniforms.disc.value = ease(11.45, 12.38, q)
    uniforms.tilt.value = 0.162 - 0.047 * ease(12, 14, q)
    galaxy.visible = q > 2.2 && q < 6.25
    renderer.render(scene, camera2D)
  }
}
