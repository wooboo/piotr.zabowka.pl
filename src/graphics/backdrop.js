// Keep the last complete pair visible while the next images load over the network.
export function createBackdrop(container, frames) {
  let current, pending, fraction
  return function show(width, height, progress) {
    const mode = width < height ? 'tall' : 'wide'
    const step = Math.min(31, Math.floor(progress * 2))
    const key = mode + step
    fraction = progress * 2 - step
    if (current === key) {
      pending = null
      container.lastChild.style.opacity = fraction
      return
    }
    if (pending === key) return
    pending = key
    const images = [key, mode + (step + 1)].map((id) => {
      const image = new Image()
      image.alt = ''
      image.src = frames[id]
      return image
    })
    Promise.all(images.map((image) => image.decode()))
      .then(() => {
        if (pending !== key) return
        images[1].style.opacity = fraction
        container.replaceChildren(...images)
        current = key
        pending = null
      })
      .catch(() => {
        if (pending === key) pending = null
      })
  }
}
