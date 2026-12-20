import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors = []
async function run(width, height, webgl = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    offline: true,
    hasTouch: width < 600,
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  if (!webgl)
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k === 'webgl2' ? null : get.call(this, k, ...args)
      }
    })
  await p.goto(pathToFileURL('offline/Piotr-Zabowka.html').href)
  await p.evaluate(() => document.fonts.ready)
  const click = (s) => (width < 600 ? p.tap(s) : p.click(s))
  const at = (n) =>
    p.waitForFunction(
      (k) => Math.abs(k - Number(document.querySelector('#film').dataset.at)) < 0.01,
      n,
    )
  await at(0)
  const geometry = await p.evaluate(() =>
    [...document.querySelectorAll('#story h2,#story p,header,nav,#intro h1,#intro p')]
      .filter(
        (n) =>
          n.scrollWidth > n.clientWidth + 6 || n.getBoundingClientRect().right > innerWidth + 2,
      )
      .map((n) => n.textContent.slice(0, 24)),
  )
  assert.deepEqual(geometry, [], width + 'px ' + geometry)
  if (!webgl) await p.waitForFunction(() => document.querySelector('#stills img')?.naturalWidth > 0)
  else assert.equal(await p.isVisible('canvas'), true)
  if (width >= 728) {
    for (const mode of ['contents', 'cv', 'science']) {
      await click('#' + mode)
      await p.mouse.move(width * 0.58, height * 0.62)
      await p.mouse.wheel(0, 480)
      await p.waitForFunction(() => document.querySelector('#inside').scrollTop > 65)
      assert.equal(await p.locator('#reader').evaluate((el) => el.scrollTop), 0)
      await click('#close')
    }
  }
  await click('#science')
  assert.equal(await p.locator('#inside article').count(), 6)
  await click('#close')
  await click('#cv')
  await p.locator('#info img').evaluate((img) => img.decode())
  assert.equal(await p.locator('#inside article').count(), 11)
  if (webgl) {
    await p.pdf({ path: 'test-results/cv.pdf', format: 'A4' })
    await click('#panelLanguage')
    await p.locator('#info img').evaluate((img) => img.decode())
    await p.pdf({ path: 'test-results/cv-en.pdf', format: 'A4' })
    await click('#panelLanguage')
  }
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#axis button,#axis svg').count(), 0)
  assert.deepEqual(await p.locator('#axis b').allTextContents(), [
    '2001',
    '2006',
    '2011',
    '2016',
    '2021',
    '2026',
  ])
  assert.ok(await p.isVisible('#axis [data-y="2016"] b'))
  const axis = await p.locator('#axis').boundingBox()
  const seek = { x: axis.x + axis.width * 0.6, y: axis.y + 11 }
  if (width < 600) await p.touchscreen.tap(seek.x, seek.y)
  else await p.mouse.click(seek.x, seek.y)
  await at(9)
  await click('#mark')
  await at(0)
  await click('#start')
  await at(1)
  await click('#contents')
  await click('[data-index="7"]')
  await at(7)
  await click('#play')
  await p.waitForFunction(() => +document.querySelector('#film').dataset.at > 7.024)
  await p.mouse.move(width / 2, height / 2)
  await p.mouse.wheel(0, 70)
  await p.waitForSelector('#play[aria-pressed=false]')
  await click('#sound')
  await p.waitForSelector('#sound[aria-pressed=true]')
  await click('#sound')
  await click('#contents')
  await click('[data-index="14"]')
  await at(14)
  await p.evaluate(() => {
    const reader = document.querySelector('#reader')
    const range = reader.scrollHeight - reader.clientHeight - reader.scrollTop
    reader.scrollTop += range * 0.41
  })
  await at(14.82)
  const visible = await p
    .locator('#name span')
    .evaluateAll(
      (nodes) =>
        nodes.filter(
          (el) => getComputedStyle(el).transform !== 'none' && getComputedStyle(el).opacity > 0,
        ).length,
    )
  assert.ok(visible > 5)
  await p.screenshot({ path: 'test-results/infall' + width + '.jpg', quality: 92 })
  await p.keyboard.press('End')
  await at(16)
  await click('#resume')
  await click('#close')
  await click('#again')
  await at(0)
  await p.close()
  console.log(width, height, 'ok', webgl ? 'WebGL' : 'stills')
}
try {
  await run(1200, 750, true)
  await run(320, 596)
  await run(390, 844)
  await run(728, 680)
  await run(844, 390)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
