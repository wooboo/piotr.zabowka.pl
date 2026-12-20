// One random id per document. No persistent storage, recording or automatic capture.
const enabled =
  ANALYTICS &&
  location.origin === ANALYTICS.origin &&
  navigator.doNotTrack !== '1' &&
  !navigator.globalPrivacyControl &&
  crypto.randomUUID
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
