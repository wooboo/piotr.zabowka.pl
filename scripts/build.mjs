import { build, transform } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, rmSync, cpSync } from 'node:fs'
import * as pl from '../src/content/pl.js'
import * as en from '../src/content/en.js'
import { stages, years, phaseStarts } from '../src/content/timeline.js'
import policies from '../src/content/privacy.js'

const offline = process.argv.includes('--offline')
const out = offline ? 'offline' : 'dist'
const domain = 'https://piotr.zabowka.pl'
const read = (file) => readFileSync(file, 'utf8')
const write = (name, data) => writeFileSync(out + '/' + name, data)
const template = read('src/index.html')
const fingerprint = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12)

rmSync(out, { recursive: true, force: true })
mkdirSync(out)
if (!offline) {
  cpSync('public', out, { recursive: true })
  mkdirSync('dist/en')
  mkdirSync('dist/static')
}

function asset(path, type) {
  const data = readFileSync(path)
  if (offline) return 'data:' + type + ';base64,' + data.toString('base64')
  const name = 'static/' + fingerprint(data) + '-' + path.split('/').pop()
  write(name, data)
  return '/' + name
}
const portrait = asset('assets/portrait.webp', 'image/webp')
const frames = {}
for (const orientation of ['tall', 'wide']) {
  for (let i = 0; i <= 32; i++) {
    const key = orientation + i
    frames[key] = asset('assets/frames/' + key + '.webp', 'image/webp')
  }
}

const faces = [
  ['SerifBook', '@fontsource/instrument-serif', 400],
  ['SerifBook', '@fontsource/instrument-serif', 400, 'italic'],
  ['Sans', '@fontsource-variable/manrope', 'wght'],
  ['Plex', '@fontsource/ibm-plex-mono', 400],
]
const fonts = faces
  .flatMap(([family, pkg, weight, style = 'normal']) =>
    ['latin', 'latin-ext'].map((subset) => {
      const file = [pkg.split('/').pop(), subset, weight, style].join('-') + '.woff2'
      const url = asset('node_modules/' + pkg + '/files/' + file, 'font/woff2')
      return `@font-face {
 font-family:${family};font-weight:${weight === 'wght' ? '200 800' : weight};
 font-style:${style};font-display:swap;src:url("${url}") format("woff2");
 ${subset === 'latin-ext' ? 'unicode-range:U+0100-024F;' : ''}
 }`
    }),
  )
  .join('\n')
const notices = [...new Set(['three', ...faces.map((face) => face[1])])]
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'))
  .join('\n')
const css = (await transform(fonts + read('src/style.css'), { loader: 'css', minify: true })).code

const { POSTHOG_KEY, POSTHOG_HOST } = process.env
let analytics = null
if (!offline && POSTHOG_KEY && POSTHOG_HOST) {
  const host = new URL(POSTHOG_HOST)
  if (host.protocol !== 'https:' || !POSTHOG_KEY.startsWith('phc_'))
    throw Error('Expected a public PostHog project token and HTTPS endpoint')
  analytics = { key: POSTHOG_KEY, host: host.origin, origin: domain }
}
const options = {
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  loader: { '.glsl': 'text' },
  define: {
    PORTRAIT: JSON.stringify(portrait),
    FALLBACK: JSON.stringify(frames),
    ANALYTICS: JSON.stringify(analytics),
  },
}
const result = await build({ ...options, entryPoints: ['src/main.js'] })
const js = result.outputFiles[0].text
const cssPath = 'static/' + fingerprint(css) + '.css'
const jsPath = 'static/' + fingerprint(js) + '.js'
if (!offline) {
  write(cssPath, css)
  write(jsPath, js)
  write('licenses.txt', notices)
  const connect = analytics ? ' ' + analytics.host : ''
  write('_headers', read('scripts/headers.txt').replace('{{analytics}}', connect))
  await writePrivacy()
}

for (const [lang, copy] of Object.entries({ pl, en })) {
  const english = lang === 'en'
  const other = english ? 'pl' : 'en'
  const url = domain + (english ? '/en/' : '/')
  if (
    copy.history.length !== stages.length - 2 ||
    years.length !== copy.history.length + 1 ||
    copy.phases.length !== phaseStarts.length
  )
    throw Error(lang + ' timeline does not match the animation')
  const story = copy.history
    .map(
      ([date, title, body], index) =>
        `<article data-stage="${stages[index + 1]}"><small>${date}</small><h2>${title}</h2><p>${body}</p></article>`,
    )
    .join('\n')
  const description = english
    ? 'Piotr Żabówka’s career in software engineering, from IT support to Nordic banking platforms and AI agents.'
    : 'Historia zawodowa Piotra Żabówki, od wsparcia IT przez platformy bankowe w krajach nordyckich po pracę z agentami AI.'
  const head = offline
    ? `<style>${css}/*${notices.replaceAll('*/', '* /')}*/</style>`
    : `
 <meta name="description" content="${description}">
 <meta property="og:title" content="Piotr Żabówka — ${copy.ui.occupation}">
 <meta property="og:description" content="${description}">
 <meta property="og:image" content="${domain}${frames.wide26}">
 <meta property="og:url" content="${url}">
 <link rel="canonical" href="${url}">
 <link rel="alternate" hreflang="pl" href="${domain}/">
 <link rel="alternate" hreflang="en" href="${domain}/en/">
 <link rel="icon" href="/favicon.svg" type="image/svg+xml">
 <link rel="stylesheet" href="/${cssPath}">`
  const script = offline ? `<script>${js}</script>` : `<script defer src="/${jsPath}"></script>`
  const tokens = {
    ...copy.ui,
    lang,
    other,
    language: english ? 'Polski' : 'English',
    switch: other.toUpperCase(),
    story,
    head,
    script,
  }
  const html = template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!(key in tokens)) throw Error('Unknown template key ' + key)
    return tokens[key]
  })
  write(
    offline
      ? 'Piotr-Zabowka' + (english ? '-EN' : '') + '.html'
      : (english ? 'en/' : '') + 'index.html',
    html,
  )
}
// The privacy policy, web build only: the offline files send nothing.
async function writePrivacy() {
  const style = (await transform(fonts + read('src/privacy.css'), { loader: 'css', minify: true })).code
  const script = (await build({ ...options, format: 'esm', entryPoints: ['src/privacy.js'] })).outputFiles[0].text
  const styleUrl = '/static/' + fingerprint(style) + '-privacy.css'
  const scriptUrl = '/static/' + fingerprint(script) + '-privacy.js'
  write(styleUrl.slice(1), style)
  write(scriptUrl.slice(1), script)
  const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  // Keeps a one-letter word with the word that follows, as Polish typesetting requires.
  const tie = (html) => html.replace(/(?<=^|\s)([aiouwzAIOUWZ]) /g, '$1\u00a0')
  for (const [notice, other] of [
    [policies.pl, policies.en],
    [policies.en, policies.pl],
  ]) {
    const paragraph = (item) => {
      if (Array.isArray(item)) return `<ul>${item.map((entry) => `<li>${tie(escape(entry))}</li>`).join('')}</ul>`
      if (item !== 'choice') return `<p>${tie(item)}</p>`
      const data = ['on', 'off', 'signalled', 'failed', 'enable', 'disable']
        .map((key) => `data-${key}="${escape(notice.choice[key])}"`)
        .join(' ')
      return `<div class="choice" data-choice ${data}>
<p data-choice-state role="status"></p>
<button type="button" hidden></button>
<noscript><p>${escape(notice.choice.noscript)}</p></noscript>
</div>`
    }
    const sections = notice.sections
      .map(([title, ...items], index) => `<section aria-labelledby="section-${index + 1}">
<h2 id="section-${index + 1}">${escape(title)}</h2>
${items.map(paragraph).join('\n')}
</section>`)
      .join('\n')
    mkdirSync(out + notice.path, { recursive: true })
    write(
      notice.path.slice(1) + 'index.html',
      `<!doctype html>
<html lang="${notice.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#04050b">
<title>${escape(notice.title)}</title>
<meta name="description" content="${escape(notice.description)}">
<link rel="canonical" href="${domain}${notice.path}">
<link rel="alternate" hreflang="${notice.lang}" href="${domain}${notice.path}">
<link rel="alternate" hreflang="${other.lang}" href="${domain}${other.path}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${styleUrl}">
<script type="module" src="${scriptUrl}"></script>
</head>
<body>
<header>
<a class="name" href="${notice.home}">Piotr <em>Żabówka</em></a>
<a href="${other.path}" lang="${other.lang}" hreflang="${other.lang}">${escape(other.heading)}</a>
</header>
<main>
<h1>${escape(notice.heading)}</h1>
<p class="updated">${escape(notice.updated)}</p>
${sections}
<p class="home"><a href="${notice.home}">${escape(notice.back)}</a></p>
</main>
</body>
</html>
`,
    )
  }
}
console.log('Built', out, 'with analytics', analytics ? 'enabled on ' + domain : 'disabled')
