import { capture } from '../analytics.js'
import { stages } from '../content/timeline.js'
export function renderPanel(mode, text, jump) {
  const { ui } = text
  const panel = document.querySelector('#panel')
  const $ = (q) => panel.querySelector(q)
  const join = (items) => items.join('')
  $('#heading').textContent = mode === 'cv' ? 'Piotr Żabówka' : ui[mode]
  let content = ''
  if (mode === 'contents') {
    content = join(
      [['', ui.beginning], ...text.history, ['', ui.finale]].map(
        ([d, title], i) =>
          '<button data-index="' + stages[i] + '"><small>' + d + '</small>' + title + '</button>',
      ),
    )
  } else {
    if (mode === 'cv')
      content =
        '<div id="info"><button id="print">' +
        ui.print +
        ' ↗</button><img src="' +
        PORTRAIT +
        '" alt="' +
        ui.portrait +
        '" ></div>'
    content += join(
      (mode === 'cv' ? text.roles : text.notes).map(
        ([d, title, body]) =>
          '<article><small>' +
          d +
          '</small><div><h3>' +
          title +
          '</h3><p>' +
          body +
          '</p></div></article>',
      ),
    )
    if (mode === 'science') {
      const [before, universe, and, hole, after] = ui.links
      content +=
        '<p>' +
        before +
        '<a target="_blank" rel="noopener" href="https://science.nasa.gov/universe/overview/">' +
        universe +
        '</a>' +
        and +
        '<a target="_blank" rel="noopener" href="https://science.nasa.gov/universe/black-holes/anatomy/">' +
        hole +
        '</a>' +
        after +
        '</p>'
    }
    // The offline files link to the published policy, which also covers them.
    if (mode !== 'contents')
      content += '<p class="privacy"><a href="' + ui.privacyUrl + '">' + ui.privacy + '</a></p>'
  }
  $('#inside').innerHTML = content
  if (mode === 'cv')
    $('#print').onclick = () => {
      capture('cv_print_clicked')
      window.print()
    }
  for (const el of panel.querySelectorAll('[data-index]'))
    el.onclick = () => jump(+el.dataset.index, true)
}
