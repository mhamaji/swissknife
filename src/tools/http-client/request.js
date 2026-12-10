export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']
export const BODY_TYPES = [
  { value: 'none', label: 'None' },
  { value: 'json', label: 'JSON' },
  { value: 'text', label: 'Text' },
  { value: 'form', label: 'Form (urlencoded)' },
]

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function newRow() {
  return { id: newId(), key: '', value: '', enabled: true }
}

export function newRequest() {
  return {
    id: newId(),
    name: 'Untitled request',
    method: 'GET',
    url: '',
    params: [newRow()],
    headers: [newRow()],
    bodyType: 'none',
    body: '',
    form: [newRow()],
  }
}

/** Deep copy with fresh ids, used when loading history or duplicating. */
export function cloneRequest(req, overrides = {}) {
  const rows = list => (list || []).map(r => ({ ...r, id: newId() }))
  return {
    ...newRequest(),
    ...req,
    params: rows(req.params),
    headers: rows(req.headers),
    form: rows(req.form),
    id: newId(),
    ...overrides,
  }
}

const active = rows => (rows || []).filter(r => r.enabled && r.key.trim())

/** URL with enabled params appended; adds https:// when no scheme is given. */
export function buildUrl(req) {
  let raw = req.url.trim()
  if (!raw) throw new Error('Enter a URL')
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'https://' + raw
  const url = new URL(raw)
  for (const p of active(req.params)) url.searchParams.append(p.key.trim(), p.value)
  return url.toString()
}

export function buildInit(req, signal) {
  const headers = new Headers()
  for (const h of active(req.headers)) headers.append(h.key.trim(), h.value)

  let body
  const canHaveBody = !['GET', 'HEAD'].includes(req.method)
  if (canHaveBody && req.bodyType === 'json') {
    body = req.body
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  } else if (canHaveBody && req.bodyType === 'text') {
    body = req.body
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'text/plain')
  } else if (canHaveBody && req.bodyType === 'form') {
    const form = new URLSearchParams()
    for (const f of active(req.form)) form.append(f.key.trim(), f.value)
    body = form.toString()
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/x-www-form-urlencoded')
  }

  return { method: req.method, headers, body, signal }
}

export async function sendRequest(req, signal) {
  const url = buildUrl(req)
  const start = performance.now()
  const res = await fetch(url, buildInit(req, signal))
  const blob = await res.blob()
  const ms = Math.round(performance.now() - start)
  const text = await blob.text()

  const headers = []
  res.headers.forEach((value, key) => headers.push([key, value]))

  const type = res.headers.get('content-type') || ''
  let pretty = text
  let isJson = false
  if (type.includes('json') || /^\s*[{[]/.test(text)) {
    try {
      pretty = JSON.stringify(JSON.parse(text), null, 2)
      isJson = true
    } catch { /* not JSON after all */ }
  }

  return {
    url,
    status: res.status,
    statusText: res.statusText,
    ok: res.ok,
    ms,
    size: blob.size,
    headers,
    body: pretty,
    isJson,
  }
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}
