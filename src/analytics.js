// One random id per document. No cookies, recording or automatic capture; nothing is stored for analytics.
const choice = 'analytics'

/** The browser asks every site not to track: Global Privacy Control or Do Not Track. */
export const signalled = () => navigator.doNotTrack === '1' || Boolean(navigator.globalPrivacyControl)

/** The visitor switched analytics off on the privacy page. Kept only because they asked for it. */
export function optedOut() {
  try {
    return localStorage.getItem(choice) === 'off'
  } catch {
    return false
  }
}

/** Returns whether the choice was saved; a browser may refuse storage. */
export function setOptedOut(off) {
  try {
    if (off) localStorage.setItem(choice, 'off')
    else localStorage.removeItem(choice)
  } catch {}
  return optedOut() === off
}

const enabled =
  ANALYTICS && location.origin === ANALYTICS.origin && !signalled() && !optedOut() && crypto.randomUUID
const visit = enabled && crypto.randomUUID()

export function capture(event, properties = {}) {
  if (!visit) return
  const body = JSON.stringify({
    api_key: ANALYTICS.key,
    event,
    properties: {
      distinct_id: visit,
      $process_person_profile: false,
      $geoip_disable: true,
      $current_url: location.origin + location.pathname,
      $pathname: location.pathname,
      $host: location.hostname,
      language: document.documentElement.lang,
      ...properties,
    },
  })
  // A text payload avoids a CORS preflight. Blockers must never interrupt the CV.
  fetch(ANALYTICS.host + '/i/v0/e/', {
    method: 'POST',
    body,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {})
}

export function pageview() {
  let source = '$direct'
  try {
    if (document.referrer) source = new URL(document.referrer).hostname
  } catch {}
  capture('$pageview', { $referring_domain: source })
}
