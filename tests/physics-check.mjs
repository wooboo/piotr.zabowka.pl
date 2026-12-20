import { ray, critical, lookup, W, H, step } from '../src/graphics/geodesics.js'
import assert from 'node:assert/strict'
const data = lookup()
assert.ok(data.every(Number.isFinite))
assert.ok(ray(critical - 0.0001) < 0 && ray(critical + 0.0001) > 0)
const weak = ray(10000) - Math.PI
assert.ok(Math.abs(weak / (4 / 10000) - 1) < 0.001)
let error = 0
for (let b of [3.8, 5.19, 5.2, 6, 9, 12, 25]) {
  const u = []
  ray(b, (i, x) => u.push(x))
  for (let i = 2; i < u.length - 2 && u[i + 2] > 0 && u[i + 2] < 0.5; i++) {
    let slope = (u[i - 2] - 8 * u[i - 1] + 8 * u[i + 1] - u[i + 2]) / (12 * step)
    error = Math.max(error, Math.abs(slope ** 2 + u[i] ** 2 * (1 - 2 * u[i]) - 1 / b ** 2))
  }
}
assert.ok(error < 1e-6)
console.log({ critical, weak, error, grid: [W, H] })

// In the observer's local frame a photon directed along the inward optical axis
// has past-directed dr/d(lambda) < 0 throughout our field of view.
for (const aspect of [0.42, 0.68, 1, 1.6, 2.4, 3.8]) {
  const field = 0.56 / Math.hypot(aspect, 1)
  const maxAngle = Math.atan(field * Math.hypot(aspect * 0.75, 0.71))
  let previous = 0
  for (let r = 500; r >= 4; r -= 0.25) {
    const v = Math.sqrt(2 / r)
    assert.ok(Math.cos(maxAngle) > v)
    let lo = 0,
      hi = Math.acos(v)
    for (let i = 0; i < 34; i++) {
      let x = (lo + hi) / 2
      if ((r * Math.sin(x)) / (1 - v * Math.cos(x)) < critical) lo = x
      else hi = x
    }
    assert.ok(lo > previous)
    previous = lo
  }
  // At the last frame every ray is captured and the camera is inside the disc's inner rim.
  const edge = Math.atan((field * 0.67 * Math.hypot(aspect, 1)) / 2)
  assert.ok((4 * Math.sin(edge)) / (1 - Math.sqrt(0.5) * Math.cos(edge)) < critical)
}
console.log('Infall and final field of view OK')
