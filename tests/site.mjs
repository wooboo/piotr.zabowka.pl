import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import policies from '../src/content/privacy.js'

mkdirSync('test-results', { recursive: true })
const origin = 'https://piotr.zabowka.pl'
const headers = readFileSync('dist/_headers', 'utf8')
const policy = headers.match(/Content-Security-Policy: (.+)/)[1]
const collect = policy.match(/connect-src 'self' (https:[^;]+)/)?.[1]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
async function verify(path, dnt = false) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 736 },
    reducedMotion: 'reduce',
  })
  const errors = [],
    events = [],
    assets = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.addInitScript((disable) => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
    Object.defineProperty(navigator, 'doNotTrack', { value: disable ? '1' : '0' })
    window.print = () => {}
  }, dnt)
  // Resolve the production URLs from the build directory. Never send live events from CI.
  await page.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin === origin) {
      const name = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
      assets.push(name)
      return route.fulfill({ path: 'dist' + name, headers: { 'content-security-policy': policy } })
    }
    if (url.href === collect + '/i/v0/e/') {
      events.push(JSON.parse(req.postData()))
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: '1' })
    }
    errors.push(url.origin)
    return route.abort()
  })
  await page.goto(origin + path + '?ignore=private')
  const english = path === '/en/'
  assert.equal(await page.locator('html').getAttribute('lang'), english ? 'en' : 'pl')
  assert.equal(await page.locator('#story article').count(), 11)
  await page
    .locator('#stills img')
    .first()
    .evaluate((img) => img.decode())
  assert.equal(assets.filter((file) => file.endsWith('.webp')).length, 2)
  await page.click('#cv')
  await page.locator('#info img').evaluate((img) => img.decode())
  await page.click('#print')
  await page.click('#panelLanguage')
  assert.equal(new URL(page.url()).pathname, english ? '/' : '/en/')
  await page.click('#close')
  await page.keyboard.press('End')
  await page.waitForSelector('#again')
  await page.waitForLoadState('networkidle')
  assert.deepEqual(errors, [])
  assert.deepEqual(
    events.map((x) => x.event),
    collect && !dnt
      ? ['$pageview', 'cv_opened', 'cv_print_clicked', 'language_changed', 'finale_reached']
      : [],
  )
  for (const { properties } of events) {
    assert.equal(properties.distinct_id, events[0].properties.distinct_id)
    assert.ok(!JSON.stringify(properties).includes('private'))
  }
  assert.deepEqual(await page.context().cookies(), [])
  await page.close()
}
// The policy is linked from the CV, sends nothing itself, and its choice switches analytics off.
async function privacy(notice, home) {
  const page = await browser.newPage({ viewport: { width: 393, height: 736 }, reducedMotion: 'reduce' })
  const errors = [],
    events = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === origin) {
      const name = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
      return route.fulfill({ path: 'dist' + name, headers: { 'content-security-policy': policy } })
    }
    if (url.href === collect + '/i/v0/e/') {
      events.push(JSON.parse(route.request().postData()).event)
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: '1' })
    }
    errors.push(url.origin)
    return route.abort()
  })
  await page.goto(origin + home)
  await page.click('#cv')
  assert.equal(await page.locator(`#inside .privacy a[href="${origin}${notice.path}"]`).count(), 1)
  await page.goto(origin + notice.path)
  assert.equal(await page.locator('h1').textContent(), notice.heading)
  const state = page.locator('[data-choice-state]')
  assert.equal(await state.textContent(), notice.choice.on)
  await page.click('[data-choice] button')
  assert.equal(await state.textContent(), notice.choice.off)
  events.length = 0
  await page.goto(origin + home)
  await page.click('#cv')
  await page.waitForTimeout(150)
  assert.deepEqual(events, [], 'no analytics after opting out')
  await page.goto(origin + notice.path)
  await page.click('[data-choice] button')
  assert.equal(await page.locator('[data-choice-state]').textContent(), notice.choice.on)
  await page.goto(origin + home)
  for (let wait = 0; collect && !events.length && wait < 40; wait++) await page.waitForTimeout(50)
  assert.deepEqual(events, collect ? ['$pageview'] : [], 'analytics resume after opting back in')
  assert.deepEqual(errors, [])
  assert.deepEqual(await page.context().cookies(), [])
  await page.close()
}
try {
  await privacy(policies.pl, '/')
  await privacy(policies.en, '/en/')
  await verify('/')
  await verify('/en/')
  await verify('/', true)
  console.log('Site routes, asset loading, print, language, privacy and finale OK')
} finally {
  await browser.close()
}
