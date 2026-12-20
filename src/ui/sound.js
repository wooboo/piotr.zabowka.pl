export function initSound(btn, labels) {
  let context,
    gain,
    on = false
  function volume() {
    if (!gain) return
    gain.gain.setTargetAtTime(on && !document.hidden ? 0.052 : 0, context.currentTime, 0.25)
  }
  btn.onclick = async () => {
    if (!context) {
      context = new AudioContext()
      gain = context.createGain()
      gain.gain.value = 0
      gain.connect(context.destination)
      for (let [i, hz] of [73.416, 110, 146.83, 220.3, 277.18, 329.63].entries()) {
        const tone = context.createOscillator(),
          breath = context.createOscillator(),
          amp = context.createGain(),
          amount = context.createGain()
        tone.frequency.value = hz
        breath.frequency.value = 0.029 + i * 0.009
        amp.gain.value = 0.42 / (1 + i * 0.36)
        amount.gain.value = amp.gain.value * 0.94
        breath.connect(amount).connect(amp.gain)
        tone.connect(amp).connect(gain)
        tone.start()
        breath.start()
      }
    }
    await context.resume()
    on = !on
    volume()
    btn.setAttribute('aria-pressed', String(on))
    btn.setAttribute('aria-label', on ? labels().mute : labels().unmute)
  }
  document.addEventListener('visibilitychange', volume)
  return () => on
}
