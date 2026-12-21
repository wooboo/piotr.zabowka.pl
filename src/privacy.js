// The privacy page sends no analytics. It only shows and changes the visitor's choice.
import { optedOut, setOptedOut, signalled } from './analytics.js'

const control = document.querySelector('[data-choice]')
const state = control.querySelector('[data-choice-state]')
const button = control.querySelector('button')
const text = control.dataset

function show(failed) {
  if (signalled()) {
    state.textContent = text.signalled
    button.hidden = true
    return
  }
  const off = optedOut()
  state.textContent = failed ? text.failed : off ? text.off : text.on
  button.textContent = off ? text.enable : text.disable
  button.hidden = false
}

button.addEventListener('click', () => show(!setOptedOut(!optedOut())))
show(false)
