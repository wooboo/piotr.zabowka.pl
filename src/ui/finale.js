import { clamp, ease } from '../graphics/world.js'
export function createFinale(name) {
  name.innerHTML = [...'Piotr Żabówka']
    .map((l, i) => '<span>' + (i < 6 ? l : '<em>' + l + '</em>') + '</span>')
    .join('')
  let glyphs = []
  function measure(w, h) {
    glyphs = [...name.children].map((el, i) => {
      const x = name.offsetLeft - name.offsetWidth / 2 + el.offsetLeft + el.offsetWidth / 2 - w / 2
      const y = name.offsetTop - name.offsetHeight / 2 + el.offsetTop + el.offsetHeight / 2 - h / 2
      return { el, x, y, delay: Math.abs(i - 6) * 0.054 + i * 0.018 }
    })
  }
  function sink(q, h, reduceMotion) {
    const visible = ease(13.45, 13.97, q) * (1 - ease(15.27, 15.46, q))
    name.style.opacity = visible
    if (!visible) return
    for (const { el, x, y, delay } of glyphs) {
      const u = clamp((q - 14.09 - delay) / 0.88)
      const t = u * u
      const theta = t * 1.72,
        d = 1 - Math.pow(t, 1.35)
      const X = d * (x * Math.cos(theta) - y * Math.sin(theta))
      const Y = d * (y * Math.cos(theta) + x * Math.sin(theta)) - 0.067 * h * (1 - d)
      const b = ease(0.03, 0.89, u)
      el.style.transform = reduceMotion
        ? 'none'
        : 'translate(' +
          (X - x) +
          'px,' +
          (Y - y) +
          'px) rotate(' +
          ((Math.atan2(y, x) - Math.PI / 2) * b + theta) +
          'rad) scale(' +
          (1 - 0.94 * b) +
          ',' +
          (1 + b * b * 2.7) +
          ')'
      el.style.opacity = reduceMotion ? 1 : 1 - ease(0.55, 0.94, u)
      el.style.color = 'rgb(255,' + (242 - 186 * b) + ',' + (223 - 203 * b) + ')'
    }
  }
  return { measure, sink }
}
