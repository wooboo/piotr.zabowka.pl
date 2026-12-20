import { capture, pageview } from './analytics.js'
import { createBackdrop } from './graphics/backdrop.js'
import { stages, years, phaseStarts } from './content/timeline.js'
import { initSound } from './ui/sound.js'
import { renderPanel } from './ui/panel.js'
import { createFinale } from './ui/finale.js'
import { engine, clamp, ease } from './graphics/world.js'
import * as pl from './content/pl.js'
import * as en from './content/en.js'
const locale = new URLSearchParams(location.search).get('lang')
let english = (['en', 'pl'].includes(locale) ? locale : document.documentElement.lang) === 'en'
let text = english ? en : pl,
  ui = text.ui

const $ = (q) => document.querySelector(q),
  film = $('#film'),
  reader = $('#reader'),
  panel = $('#panel'),
  scrollArea = $('#inside'),
  axis = $('#axis')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let pause = motion.matches,
  dirty = true,
  w,
  h,
  anchors = [],
  q = 0,
  clock = 0,
  draw,
  prev = 0,
  restore,
  quality = 1
const join = (items) => items.join('')
const blocks = [...document.querySelectorAll('#story article')]
const finale = createFinale($('#name'))
function position(at) {
  const i = Math.floor(at)
  return anchors[i] + (at - i) * ((anchors[i + 1] ?? anchors[i]) - anchors[i])
}
function measure(at = anchors.length ? progress() : 0) {
  if (matchMedia('print').matches) return
  w = film.clientWidth
  h = film.clientHeight
  const last = reader.scrollHeight - h
  anchors = [0]
  for (const el of blocks) {
    const center =
      el.offsetTop + el.offsetHeight * 0.5 - h * (w / h < 1.17 || w < 740 ? 0.566 : 0.5)
    const from = anchors.at(-1),
      count = Number(el.dataset.stage) - anchors.length + 1
    for (let i = 1; i <= count; i++) anchors.push(from + ((center - from) * i) / count)
  }
  const end = anchors.at(-1)
  anchors.push(end + (last - end) * 0.326, end + (last - end) * 0.663, last)
  reader.scrollTop = position(at)
  travel = reader.scrollTop
  finale.measure(w, h)
  dirty = true
}
function progress() {
  const y = reader.scrollTop,
    i = Math.max(
      0,
      Math.min(
        15,
        anchors.findLastIndex((a) => a <= y),
      ),
    )
  return i + clamp((y - anchors[i]) / (anchors[i + 1] - anchors[i]))
}
// Auto travel uses pixels, so crossing a job boundary never snaps the text.
let playing = false,
  travel = 0,
  stamp = 0
function auto(active) {
  playing = active
  $('#play').textContent = active ? ui.stop : ui.play
  $('#play').setAttribute('aria-pressed', String(active))
  if (active) {
    if (progress() >= 15.93) reader.scrollTop = 0
    travel = reader.scrollTop
    stamp = performance.now()
    pause = false
    toggle()
  }
}
$('#play').onclick = () => auto(!playing)
function interrupt() {
  if (playing) auto(false)
}
for (const evt of ['wheel', 'touchstart'])
  reader.addEventListener(evt, interrupt, { passive: true })
function jump(i, instant = false) {
  interrupt()
  if (panel.open) close()
  const y = position(i)
  reader.scrollTo({ top: y, behavior: pause || instant ? 'instant' : 'smooth' })
  reader.focus({ preventScroll: true })
}
axis.innerHTML =
  join(
    Array.from(
      { length: 26 },
      (_, i) =>
        '<span class="tick" data-y="' +
        (2001 + i) +
        '" style="left:' +
        4 * i +
        '%">' +
        (i % 5 === 0 ? '<b>' + (2001 + i) + '</b>' : '') +
        '</span>',
    ),
  ) + '<div id="elapsed"></div>'

axis.onclick = (e) => {
  const y = 2001 + 25 * clamp((e.clientX - axis.getBoundingClientRect().left) / axis.offsetWidth)
  jump(
    stages[
      Math.max(
        1,
        years.findLastIndex((x) => x <= y + 0.15),
      )
    ],
  )
}
function close() {
  panel.close()
  for (const n of film.children) n.inert = false
  restore?.focus({ preventScroll: true })
  dirty = true
}
function open(mode) {
  interrupt()
  restore = document.activeElement
  panel.dataset.mode = mode
  renderPanel(mode, text, jump)
  for (const el of film.children) el.inert = el !== panel
  if (mode === 'cv') capture('cv_opened')
  panel.show()
  scrollArea.scrollTop = 0
  $('#close').focus({ preventScroll: true })
}
for (const mode of ['science', 'contents', 'cv']) $('#' + mode).onclick = () => open(mode)
$('#close').onclick = close
$('#resume').onclick = () => open('cv')
$('#again').onclick = $('#mark').onclick = () => jump(0, true)
$('#start').onclick = () => jump(1)
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) interrupt()
  if (panel.open) {
    if (e.key === 'Escape') close()
    const page = scrollArea.clientHeight - 24
    const steps = {
      PageDown: page,
      PageUp: -page,
      ArrowDown: 55,
      ArrowUp: -55,
      Home: -scrollArea.scrollHeight,
      End: scrollArea.scrollHeight,
    }
    if (Object.hasOwn(steps, e.key)) {
      e.preventDefault()
      scrollArea.scrollBy(0, steps[e.key])
    }
    return
  }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault()
    jump(e.key === 'Home' ? 0 : 16, true)
  }
  if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    reader.scrollBy({
      top: (e.key.endsWith('Up') ? -1 : 1) * (e.key.startsWith('Page') ? h * 0.64 : 70),
      behavior: pause ? 'instant' : 'smooth',
    })
  }
})
function toggle() {
  const btn = $('#motion')
  btn.title = pause ? ui.animate : ui.pause
  btn.setAttribute('aria-label', btn.title)
  btn.innerHTML =
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/>' +
    (pause ? '<path d="M10 8l6 4-6 4Z" fill="currentColor"/>' : '<path d="M10 9v6m4-6v6"/>') +
    '</svg>'
  dirty = true
}
$('#motion').onclick = () => {
  interrupt()
  pause = !pause
  toggle()
}
motion.onchange = () => {
  interrupt()
  pause = motion.matches
  toggle()
}
toggle()
const soundEnabled = initSound($('#sound'), () => ui)
const stills = FALLBACK
const canvas = $('canvas')
let slow = 0,
  fast = 0
let finaleReached = false
function fallback() {
  draw = null
  canvas.hidden = true
  dirty = true
}
try {
  if (canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true }))
    draw = engine(canvas)
  else fallback()
} catch (e) {
  console.error(e)
  fallback()
}
canvas.addEventListener('webglcontextlost', fallback)
const still = createBackdrop($('#stills'), stills)
function loop(now) {
  requestAnimationFrame(loop)
  // A native viewer may change the window size without delivering a resize event.
  if (layoutHeight !== innerHeight) fit()
  if (playing && !document.hidden && !panel.open) {
    const dt = Math.max(0, Math.min(180, now - stamp)) * 0.001
    stamp = now
    const speed = (0.067 + 0.086 * ease(13, 14, q)) * Math.max(h, 520)
    travel = Math.min(anchors[16], travel + speed * dt)
    reader.scrollTop = travel
    dirty = true
    if (travel >= anchors[16]) auto(false)
  }
  if (
    document.hidden ||
    panel.open ||
    (!dirty && (pause || !draw || now - prev < 31 || q >= 15.97))
  )
    return
  if (!pause && draw && prev && now - prev < 500) {
    slow = now - prev > 54 ? slow + 1 : 0
    fast = now - prev < 39 ? fast + 1 : 0
    if (slow >= 5) {
      quality = Math.max(0.48, quality * 0.81)
      slow = 0
    }
    if (fast >= 140) {
      quality = Math.min(1, quality * 1.1)
      fast = 0
    }
  }
  if (pause) quality = 1
  const fresh = dirty
  dirty = false
  if (!pause) clock += Math.min(0.06, (now - prev) * 0.001)
  prev = now
  if (fresh) {
    q = progress()
    finale.sink(q, h, pause && motion.matches)
    const n = Math.min(
      years.length - 2,
      stages.findLastIndex((t) => t <= q),
    )
    const yr =
      years[n] + (years[n + 1] - years[n]) * clamp((q - stages[n]) / (stages[n + 1] - stages[n]))
    $('#elapsed').style.width = 4 * (yr - 2001) + '%'
    const index = phaseStarts.findLastIndex((s) => q >= s)
    const label = text.phases[index]
    if ($('#science span').textContent !== label) $('#science span').textContent = label
    $('#veil').style.opacity = (0.78 + 0.22 * ease(0, 1, q)) * (1 - ease(13, 14, q))
    $('#science').hidden = q > 15.34
    $('#science').style.opacity = 1 - ease(15.05, 15.34, q)
    $('#end').hidden = q < 15.93
    if (!finaleReached && q >= 15.93) {
      finaleReached = true
      capture('finale_reached')
    }
    $('footer').style.opacity = 1 - ease(14.55, 15.9, q) + ease(15.93, 16, q)
    $('#start').inert = q > 0.46
    reader.style.setProperty('--fade', ease(0.04, 0.44, q))
    film.dataset.at = q.toFixed(3)
  }
  if (draw) {
    const target = Math.min(devicePixelRatio, 1.65, Math.sqrt(1760000 / (w * h)))
    try {
      draw(q, clock, w, h, target * quality)
    } catch (e) {
      console.error(e)
      fallback()
    }
  } else still(w, h, q)
}
function localise() {
  const point = anchors.length ? progress() : 0
  const panelFraction =
    scrollArea.scrollTop / Math.max(1, scrollArea.scrollHeight - scrollArea.clientHeight)
  text = english ? en : pl
  ui = text.ui
  document.documentElement.lang = english ? 'en' : 'pl'
  document.title = 'Piotr Żabówka — ' + ui.occupation
  for (const el of document.querySelectorAll('.locale')) {
    el.lang = english ? 'pl' : 'en'
    el.textContent = el.lang.toUpperCase()
    el.title = english ? 'Polski' : 'English'
    el.setAttribute('aria-label', el.title)
  }
  $('#intro p').textContent = ui.occupation
  $('#start span').textContent = ui.start
  $('#again').textContent = '↺  ' + ui.again
  $('#resume').textContent = ui.resume + ' ↗'
  $('#contents').textContent = ui.index
  $('#play').textContent = playing ? ui.stop : ui.play
  $('#mark').setAttribute('aria-label', ui.home)
  reader.setAttribute('aria-label', ui.reader)
  $('#sound').title = ui.sound
  $('#sound').setAttribute('aria-label', soundEnabled() ? ui.mute : ui.unmute)
  $('#science').title = ui.science
  $('#close').setAttribute('aria-label', ui.close)
  axis.setAttribute('aria-label', ui.timeline)
  text.history.forEach(([date, title, body], i) => {
    blocks[i].innerHTML = '<small>' + date + '</small><h2>' + title + '</h2><p>' + body + '</p>'
  })
  toggle()
  measure(point)
  if (panel.open) {
    renderPanel(panel.dataset.mode, text, jump)
    scrollArea.scrollTop = panelFraction * (scrollArea.scrollHeight - scrollArea.clientHeight)
  }
}
for (const button of document.querySelectorAll('.locale'))
  button.onclick = () => {
    english = !english
    if (location.protocol.startsWith('http')) {
      const url = new URL(location.href)
      url.searchParams.delete('lang')
      url.pathname = english ? '/en/' : '/'
      history.replaceState(null, '', url)
    }
    localise()
    capture('language_changed')
  }
// Mobile browser chrome can change the visible area without a layout resize.
// Keep native pinch zoom independent of the layout and of the scroll position.

let layoutHeight
function fit() {
  layoutHeight = innerHeight
  const viewport = window.visualViewport
  if (viewport && Math.abs(viewport.scale - 1) > 0.01) return
  const height = Math.ceil(viewport?.height || innerHeight)
  if (height <= 0) return
  film.style.setProperty('--visible', height + 'px')
  // Some mobile viewers report the full device inset below their own toolbar.
  const top = parseFloat(getComputedStyle(film).getPropertyValue('--safeTop')) || 0
  film.toggleAttribute(
    'data-inset',
    top > 0 && screen.height - Math.max(height, innerHeight) >= top + 44,
  )
}
{
  fit()
  for (const evt of ['resize', 'pageshow', 'orientationchange']) window.addEventListener(evt, fit)
  window.visualViewport?.addEventListener('resize', fit)
}
localise()
new ResizeObserver(() => {
  if (w !== film.clientWidth || h !== film.clientHeight) measure()
}).observe(film)
document.fonts.ready.then(() => measure())
window.addEventListener('afterprint', () => measure(q))
reader.onscroll = () => (dirty = true)
loop(0)

pageview()
