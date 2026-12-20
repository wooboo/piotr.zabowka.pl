import { build } from 'esbuild'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const bundle = await build({
  entryPoints: ['src/graphics/world.js'],
  loader: { '.glsl': 'text' },
  bundle: true,
  format: 'iife',
  globalName: 'world',
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.evaluate(() => {
    window.canvas = document.createElement('canvas')
    window.draw = window.world.engine(window.canvas)
  })
  for (const [mode, width, height] of [
    ['wide', 1280, 800],
    ['tall', 440, 900],
  ]) {
    for (let index = 0; index <= 32; index++) {
      const uri = await page.evaluate(
        ({ index, width, height }) => {
          window.draw(index / 2, 0, width, height, 1)
          return window.canvas.toDataURL('image/webp', 0.84)
        },
        { index, width, height },
      )
      if (!uri.startsWith('data:image/webp;')) throw Error('WebP export failed')
      writeFileSync(
        'assets/frames/' + mode + index + '.webp',
        Buffer.from(uri.split(',')[1], 'base64'),
      )
    }
  }
} finally {
  await browser.close()
}
