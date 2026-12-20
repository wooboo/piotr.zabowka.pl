import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const errors = []
async function check(browser, type, width, h, language) {
  const tag = type + width
  const p = await browser.newPage({
    viewport: { width, height: h },
    offline: true,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => errors.push(e.message))
  // Exercise the non-GPU path independently of support for WebGL in the emulator.
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === 'webgl2' ? null : get.call(this, k, ...args)
    }
  })
  const tap = (s) => p.tap(s)
  const shot = (s) =>
    p.screenshot({ path: 'test-results/' + tag + s + '.jpg', type: 'jpeg', quality: 90 })
  const count = async (sel) =>
    assert.equal(await p.locator(sel).filter({ hasText: 'Santander Consumer Bank' }).count(), 1)
  const at = async (n) =>
    p.waitForFunction(
      (a) => Math.abs(a - Number(document.getElementById('film').dataset.at)) < 0.02,
      n,
    )
  const viewport = async (height) => {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(
      (h) => Math.abs(document.querySelector('#film').getBoundingClientRect().bottom - h) < 1.5,
      height,
    )
    const geometry = await p.evaluate(() =>
      [...document.querySelectorAll('footer,#space,#reader')].map((el) =>
        Math.abs(el.getBoundingClientRect().bottom - visualViewport.height),
      ),
    )
    assert.ok(
      geometry.every((d) => d < 1.6),
      JSON.stringify(geometry),
    )
  }
  await p.goto(
    pathToFileURL(
      language === 'en' ? 'offline/Piotr-Zabowka-EN.html' : 'offline/Piotr-Zabowka.html',
    ).href,
  )
  await p.evaluate(() => document.fonts.ready)
  await at(0)
  assert.equal(await p.locator('html').getAttribute('lang'), language)
  await count('#story h2')
  await p
    .locator('#stills img')
    .first()
    .evaluate((img) => img.decode())
  await shot('intro')
  let cdp
  if (type === 'chrome') cdp = await p.context().newCDPSession(p)
  for (const mode of ['contents', 'cv', 'science']) {
    await tap('#' + mode)
    if (mode === 'contents') await count('[data-index]')
    if (mode === 'cv') await count('#inside h3')
    const before = await p.locator('#reader').evaluate((el) => el.scrollTop)
    if (cdp) {
      const touch = (type, y) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y ? [{ x: width * 0.62, y }] : [],
        })
      await touch('touchStart', h * 0.78)
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove', h * (0.78 - i * 0.046))
        await p.waitForTimeout(22)
      }
      await touch('touchEnd')
    } else {
      await p.mouse.move(width / 2, h * 0.75)
      await p.keyboard.press('PageDown')
    }
    await p.waitForFunction(() => document.querySelector('#inside').scrollTop > 65)
    await p.waitForTimeout(300)
    assert.equal(await p.locator('#reader').evaluate((el) => el.scrollTop), before)
    await p.keyboard.press('End')
    await p.waitForFunction(() => {
      let a = document.querySelector('#inside')
      return a.scrollHeight - a.clientHeight - a.scrollTop < 3
    })
    await tap('#panelLanguage')
    if (mode === 'contents') await count('[data-index]')
    if (mode === 'cv') await count('#inside h3')
    await p.waitForFunction(() => {
      let a = document.querySelector('#inside')
      return a.scrollHeight - a.clientHeight - a.scrollTop < 5
    })
    await shot(mode)
    await tap('#panelLanguage')
    await tap('#close')
  }
  await tap('#contents')
  await tap('[data-index="11"]')
  await at(11)
  await shot('bank')
  await tap('#language')
  await at(11)
  await viewport(h + 84)
  await at(11)
  await shot('expanded')
  await viewport(h)
  await at(11)
  await tap('#cv')
  await viewport(h + 84)
  await tap('#close')
  await at(11)
  await tap('#mark')
  await at(0)
  await tap('#play')
  await p.waitForFunction(() => document.querySelector('#film').dataset.at > 0.015)
  const overlap = await p.evaluate(() => {
    let els = [...document.querySelectorAll('header button')].map((el) =>
      el.getBoundingClientRect(),
    )
    return els.some((el, i) => el.right > innerWidth || (i > 0 && el.left < els[i - 1].right - 1))
  })
  assert.ok(!overlap, tag + ' header overlap')
  await tap('#play')
  await p.close()
  console.log(tag, language, 'panels, language, timeline, viewport OK')
}
async function checkHeader(browser) {
  const p = await browser.newPage({
    viewport: { width: 450, height: 869 },
    screen: { width: 450, height: 1000 },
    isMobile: true,
    hasTouch: true,
    offline: true,
    reducedMotion: 'reduce',
  })
  await p.goto(pathToFileURL('offline/Piotr-Zabowka.html').href)
  await p.addStyleTag({ content: '#film{--safeTop:67px;--safeBottom:34px}' })
  await p.evaluate(() => window.dispatchEvent(new Event('resize')))
  const checkTop = (top) =>
    p.waitForFunction(
      (y) => document.querySelector('#mark').getBoundingClientRect().top === y,
      top,
      { timeout: 5000 },
    )
  await checkTop(6)
  await p.setViewportSize({ width: 450, height: 1000 })
  await checkTop(67)
  await p.close()
}
const engines = process.argv.includes('--webkit')
  ? [['webkit', webkit, {}]]
  : [['chrome', chromium, { executablePath: process.env.CHROMIUM || undefined }]]
for (const [type, engine, settings] of engines) {
  const b = await engine.launch(settings)
  try {
    await checkHeader(b)
    for (const [w, h, l] of [
      [393, 736, 'pl'],
      [320, 590, 'en'],
      [430, 840, 'pl'],
    ])
      await check(b, type, w, h, l)
  } finally {
    await b.close()
  }
}
assert.deepEqual(errors, [])
