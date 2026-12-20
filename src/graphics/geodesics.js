// Schwarzschild, G = c = M = 1. Observer at infinity, b = L/E.
// See docs in README. Each row samples u=1/r at equal angular intervals.
export const critical = 3 * Math.sqrt(3)
export const W = 2049,
  H = 1026
export const step = (5 * Math.PI) / (H - 2)
const accel = (u) => 3 * u * u - u
export function ray(b, store) {
  let u = 0,
    v = 1 / b,
    angle = 0
  const h = step
  for (let j = 0; j < H - 1; j++) {
    if (store) store(j, u)
    if (angle) continue
    const k1 = accel(u)
    const v2 = v + (h * k1) / 2,
      k2 = accel(u + (h * v) / 2)
    const v3 = v + (h * k2) / 2,
      k3 = accel(u + (h * v2) / 2)
    const v4 = v + h * k3,
      k4 = accel(u + h * v3)
    const next = u + (h * (v + 2 * v2 + 2 * v3 + v4)) / 6
    v += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6
    if (next < 0 || next >= 0.5) {
      const bound = next < 0 ? 0 : 0.5
      angle = (next < 0 ? 1 : -1) * h * (j + (bound - u) / (next - u))
      u = bound
      if (!store) break
    } else u = next
  }
  return angle
}
export function lookup() {
  const data = new Float32Array(W * H)
  for (let i = 0; i < W; i++) {
    // Concentrate samples around the photon sphere's critical impact parameter.
    const q = (5 * i) / (W - 1) - 1
    const b = critical * Math.max(0.00001, 1 + q * Math.abs(q))
    data[i + (H - 1) * W] = ray(b, (j, u) => {
      data[i + j * W] = u
    })
  }
  return data
}
