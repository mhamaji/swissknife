import { newRow } from './request'

/**
 * Editable list of { id, key, value, enabled } rows.
 * A blank row is always kept at the end so there is somewhere to type.
 */
export default function KeyValueEditor({ rows, onChange, keyPlaceholder = 'Key', valuePlaceholder = 'Value' }) {
  function update(id, patch) {
    let next = rows.map(r => (r.id === id ? { ...r, ...patch } : r))
    const last = next[next.length - 1]
    if (!last || last.key || last.value) next = [...next, newRow()]
    onChange(next)
  }

  function remove(id) {
    const next = rows.filter(r => r.id !== id)
    onChange(next.length ? next : [newRow()])
  }

  return (
    <div className="http-kv">
      {rows.map((r, i) => {
        const isTrailing = i === rows.length - 1 && !r.key && !r.value
        return (
          <div key={r.id} className={`http-kv-row${r.enabled ? '' : ' disabled'}`}>
            <input
              type="checkbox"
              checked={r.enabled}
              onChange={e => update(r.id, { enabled: e.target.checked })}
              disabled={isTrailing}
              aria-label="Enabled"
            />
            <input
              className="http-input"
              placeholder={keyPlaceholder}
              value={r.key}
              onChange={e => update(r.id, { key: e.target.value })}
            />
            <input
              className="http-input"
              placeholder={valuePlaceholder}
              value={r.value}
              onChange={e => update(r.id, { value: e.target.value })}
            />
            <button
              className="http-icon-btn"
              onClick={() => remove(r.id)}
              disabled={isTrailing}
              aria-label="Remove row"
              title="Remove"
            >✕</button>
          </div>
        )
      })}
    </div>
  )
}
