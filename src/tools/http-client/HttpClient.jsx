import { useMemo, useRef, useState } from 'react'
import { useLocalStorage } from '../../shared/useLocalStorage'
import KeyValueEditor from './KeyValueEditor'
import {
  METHODS, BODY_TYPES, newId, newRequest, cloneRequest, sendRequest, formatSize,
} from './request'
import './http-client.css'

const HISTORY_LIMIT = 50

const countActive = rows => rows.filter(r => r.enabled && r.key.trim()).length

function timeAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function statusClass(status) {
  if (!status) return 'err'
  if (status < 300) return 'ok'
  if (status < 400) return 'redirect'
  return 'err'
}

export default function HttpClient() {
  const [draft, setDraft]     = useLocalStorage('http-client-draft', newRequest())
  const [saved, setSaved]     = useLocalStorage('http-client-saved', [])
  const [history, setHistory] = useLocalStorage('http-client-history', [])

  const [reqTab, setReqTab]     = useState('params')
  const [resTab, setResTab]     = useState('body')
  const [sideTab, setSideTab]   = useState('saved')
  const [response, setResponse] = useState(null)
  const [error, setError]       = useState(null)
  const [loading, setLoading]   = useState(false)
  const [copied, setCopied]     = useState(false)
  const abortRef = useRef(null)

  const savedVersion = saved.find(s => s.id === draft.id)
  const isDirty = savedVersion && JSON.stringify(savedVersion) !== JSON.stringify(draft)
  const bodyAllowed = !['GET', 'HEAD'].includes(draft.method)

  const jsonError = useMemo(() => {
    if (draft.bodyType !== 'json' || !draft.body.trim()) return null
    try { JSON.parse(draft.body); return null } catch (e) { return e.message }
  }, [draft.bodyType, draft.body])

  const patch = p => setDraft(d => ({ ...d, ...p }))

  // ─── Sending ──────────────────────────────────────────────────────────────
  async function handleSend() {
    if (abortRef.current) return // a request is already in flight
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    setResponse(null)

    const snapshot = { ...draft }
    let entry = { id: newId(), at: Date.now(), method: draft.method, url: draft.url, request: snapshot }

    try {
      const res = await sendRequest(draft, controller.signal)
      setResponse(res)
      setResTab('body')
      entry = { ...entry, url: res.url, status: res.status, ms: res.ms }
    } catch (e) {
      let message
      if (e.name === 'AbortError') message = 'Request cancelled.'
      else if (e instanceof TypeError && /fetch|network|load/i.test(e.message)) {
        message = 'The request failed before a response arrived. Common causes: the server does not allow '
          + 'cross-origin requests from this page (CORS), the URL is wrong or unreachable, or an http:// URL '
          + 'was blocked from an https:// page. Your browser console has details.'
      } else message = e.message
      setError(message)
      entry = { ...entry, error: e.name === 'AbortError' ? 'Cancelled' : 'Failed' }
    } finally {
      setLoading(false)
      abortRef.current = null
      setHistory(prev => [entry, ...prev].slice(0, HISTORY_LIMIT))
    }
  }

  function handleCancel() {
    abortRef.current?.abort()
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSend()
    }
  }

  // ─── Saved requests ───────────────────────────────────────────────────────
  function handleSave() {
    setSaved(prev => prev.some(s => s.id === draft.id)
      ? prev.map(s => (s.id === draft.id ? draft : s))
      : [...prev, draft])
  }

  function handleNew() {
    setDraft(newRequest())
    setResponse(null)
    setError(null)
  }

  function loadSaved(req) {
    setDraft(req)
    setResponse(null)
    setError(null)
  }

  function deleteSaved(id) {
    const req = saved.find(s => s.id === id)
    if (!window.confirm(`Delete saved request "${req?.name}"?`)) return
    setSaved(prev => prev.filter(s => s.id !== id))
  }

  function loadHistory(entry) {
    setDraft(cloneRequest(entry.request))
    setResponse(null)
    setError(null)
  }

  async function copyBody() {
    try {
      await navigator.clipboard.writeText(response.body)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch { /* clipboard unavailable */ }
  }

  function formatJson() {
    try { patch({ body: JSON.stringify(JSON.parse(draft.body), null, 2) }) } catch { /* invalid */ }
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const reqTabs = [
    { id: 'params',  label: 'Params',  count: countActive(draft.params) },
    { id: 'headers', label: 'Headers', count: countActive(draft.headers) },
    { id: 'body',    label: 'Body',    count: draft.bodyType !== 'none' && bodyAllowed ? '•' : 0 },
  ]

  return (
    <div className="http" onKeyDown={handleKeyDown}>
      <aside className="http-side">
        <div className="http-tabs">
          <button className={sideTab === 'saved' ? 'active' : ''} onClick={() => setSideTab('saved')}>
            Saved <span className="http-count">{saved.length}</span>
          </button>
          <button className={sideTab === 'history' ? 'active' : ''} onClick={() => setSideTab('history')}>
            History <span className="http-count">{history.length}</span>
          </button>
        </div>

        {sideTab === 'saved' ? (
          <ul className="http-side-list">
            {saved.length === 0 && <li className="http-muted">No saved requests. Use Save to keep one here.</li>}
            {saved.map(s => (
              <li key={s.id} className={`http-side-item${s.id === draft.id ? ' active' : ''}`}>
                <button className="http-side-main" onClick={() => loadSaved(s)}>
                  <span className={`http-method m-${s.method}`}>{s.method}</span>
                  <span className="http-side-text">
                    <span className="http-side-name">{s.name}</span>
                    <span className="http-side-url">{s.url || 'no URL'}</span>
                  </span>
                </button>
                <button className="http-icon-btn" onClick={() => deleteSaved(s.id)} title="Delete" aria-label="Delete">✕</button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <ul className="http-side-list">
              {history.length === 0 && <li className="http-muted">Requests you send appear here.</li>}
              {history.map(h => (
                <li key={h.id} className="http-side-item">
                  <button className="http-side-main" onClick={() => loadHistory(h)}>
                    <span className={`http-method m-${h.method}`}>{h.method}</span>
                    <span className="http-side-text">
                      <span className="http-side-url strong">{h.url}</span>
                      <span className="http-side-meta">
                        <span className={`http-status-text ${statusClass(h.status)}`}>{h.status || h.error}</span>
                        {h.ms != null && <span>{h.ms} ms</span>}
                        <span>{timeAgo(h.at)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {history.length > 0 && (
              <button className="http-btn http-btn-ghost http-clear" onClick={() => setHistory([])}>
                Clear history
              </button>
            )}
          </>
        )}
      </aside>

      <div className="http-main">
        <div className="http-titlebar">
          <input
            className="http-name"
            value={draft.name}
            onChange={e => patch({ name: e.target.value })}
            aria-label="Request name"
          />
          {isDirty && <span className="http-dirty" title="Unsaved changes">●</span>}
          <button className="http-btn http-btn-ghost" onClick={handleNew}>New</button>
          <button className="http-btn" onClick={handleSave}>{savedVersion ? 'Save' : 'Save request'}</button>
        </div>

        <div className="http-urlbar">
          <select
            className={`http-select http-method-select m-${draft.method}`}
            value={draft.method}
            onChange={e => patch({ method: e.target.value })}
            aria-label="Method"
          >
            {METHODS.map(m => <option key={m}>{m}</option>)}
          </select>
          <input
            className="http-input http-url"
            placeholder="https://api.example.com/items"
            value={draft.url}
            onChange={e => patch({ url: e.target.value })}
            onKeyDown={e => {
              // ⌘/Ctrl+Enter is handled by the container; plain Enter sends from here
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); handleSend() }
            }}
            aria-label="URL"
            spellCheck={false}
          />
          {loading
            ? <button className="http-btn http-btn-danger" onClick={handleCancel}>Cancel</button>
            : <button className="http-btn http-btn-primary" onClick={handleSend}>Send</button>}
        </div>

        <section className="http-panel">
          <div className="http-tabs">
            {reqTabs.map(t => (
              <button key={t.id} className={reqTab === t.id ? 'active' : ''} onClick={() => setReqTab(t.id)}>
                {t.label}{t.count ? <span className="http-count">{t.count}</span> : null}
              </button>
            ))}
          </div>
          <div className="http-panel-body">
            {reqTab === 'params' && (
              <KeyValueEditor rows={draft.params} onChange={params => patch({ params })} />
            )}
            {reqTab === 'headers' && (
              <>
                <KeyValueEditor
                  rows={draft.headers}
                  onChange={headers => patch({ headers })}
                  keyPlaceholder="Header"
                />
                <p className="http-muted small">
                  Browsers block some headers (such as Cookie, Host and Origin) and add others automatically.
                </p>
              </>
            )}
            {reqTab === 'body' && (
              !bodyAllowed ? (
                <p className="http-muted">{draft.method} requests can't have a body.</p>
              ) : (
                <>
                  <div className="http-body-types">
                    {BODY_TYPES.map(b => (
                      <label key={b.value}>
                        <input
                          type="radio"
                          name="bodyType"
                          checked={draft.bodyType === b.value}
                          onChange={() => patch({ bodyType: b.value })}
                        />
                        {b.label}
                      </label>
                    ))}
                    {draft.bodyType === 'json' && (
                      <button className="http-btn http-btn-ghost small" onClick={formatJson} disabled={!!jsonError}>
                        Format
                      </button>
                    )}
                  </div>
                  {(draft.bodyType === 'json' || draft.bodyType === 'text') && (
                    <>
                      <textarea
                        className="http-textarea"
                        value={draft.body}
                        onChange={e => patch({ body: e.target.value })}
                        placeholder={draft.bodyType === 'json' ? '{\n  "key": "value"\n}' : 'Request body'}
                        spellCheck={false}
                      />
                      {jsonError && <p className="http-warn small">Invalid JSON: {jsonError}</p>}
                    </>
                  )}
                  {draft.bodyType === 'form' && (
                    <KeyValueEditor rows={draft.form} onChange={form => patch({ form })} />
                  )}
                </>
              )
            )}
          </div>
        </section>

        <section className="http-panel http-response">
          {!response && !error && !loading && (
            <p className="http-muted http-response-empty">
              Send a request to see the response. Press Enter in the URL, or ⌘/Ctrl + Enter anywhere.
            </p>
          )}
          {loading && <p className="http-muted http-response-empty">Sending…</p>}
          {error && <p className="http-error">{error}</p>}
          {response && (
            <>
              <div className="http-res-head">
                <div className="http-tabs">
                  <button className={resTab === 'body' ? 'active' : ''} onClick={() => setResTab('body')}>Body</button>
                  <button className={resTab === 'headers' ? 'active' : ''} onClick={() => setResTab('headers')}>
                    Headers <span className="http-count">{response.headers.length}</span>
                  </button>
                </div>
                <div className="http-res-stats">
                  <span className={`http-status ${statusClass(response.status)}`}>
                    {response.status} {response.statusText}
                  </span>
                  <span>{response.ms} ms</span>
                  <span>{formatSize(response.size)}</span>
                </div>
              </div>
              <div className="http-panel-body">
                {resTab === 'body' ? (
                  response.body ? (
                    <div className="http-res-body">
                      <button className="http-btn http-btn-ghost small http-copy" onClick={copyBody}>
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <pre>{response.body}</pre>
                    </div>
                  ) : <p className="http-muted">Empty response body.</p>
                ) : (
                  <>
                    <table className="http-headers-table">
                      <tbody>
                        {response.headers.map(([k, v]) => (
                          <tr key={k}><th>{k}</th><td>{v}</td></tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="http-muted small">
                      Cross-origin responses only show headers the server chooses to expose.
                    </p>
                  </>
                )}
              </div>
            </>
          )}
        </section>

        <p className="http-muted small http-footnote">
          Requests, saved items and history are stored in this browser's local storage, including any
          tokens you put in headers. Avoid saving secrets on shared computers.
        </p>
      </div>
    </div>
  )
}
