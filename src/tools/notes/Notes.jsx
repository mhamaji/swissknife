import { useMemo, useState } from 'react'
import { useLocalStorage } from '../../shared/useLocalStorage'
import './notes.css'

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/** The first non-empty line of a note is its title. */
function titleOf(note) {
  const line = note.body.split('\n').find(l => l.trim())
  return line ? line.trim() : 'Untitled'
}

function previewOf(note) {
  const lines = note.body.split('\n').filter(l => l.trim())
  return lines.slice(1).join(' ').trim()
}

function formatDate(ts) {
  const d = new Date(ts)
  const sameDay = d.toDateString() === new Date().toDateString()
  return sameDay
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function Notes() {
  const [notes, setNotes] = useLocalStorage('notes-items', [])
  const [selectedId, setSelectedId] = useLocalStorage('notes-selected', null)
  const [query, setQuery] = useState('')

  const sorted = useMemo(
    () => [...notes].sort((a, b) => b.updatedAt - a.updatedAt),
    [notes]
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? sorted.filter(n => n.body.toLowerCase().includes(q)) : sorted
  }, [sorted, query])

  const selected = notes.find(n => n.id === selectedId) || null

  function handleNew() {
    const note = { id: newId(), body: '', createdAt: Date.now(), updatedAt: Date.now() }
    setNotes(prev => [note, ...prev])
    setSelectedId(note.id)
    setQuery('')
  }

  function handleChange(body) {
    setNotes(prev => prev.map(n => n.id === selectedId ? { ...n, body, updatedAt: Date.now() } : n))
  }

  function handleDelete() {
    if (!selected) return
    if (selected.body.trim() && !window.confirm(`Delete "${titleOf(selected)}"?`)) return
    const idx = sorted.findIndex(n => n.id === selected.id)
    const next = sorted[idx + 1] || sorted[idx - 1] || null
    setNotes(prev => prev.filter(n => n.id !== selected.id))
    setSelectedId(next ? next.id : null)
  }

  return (
    <div className={`notes${selected ? ' notes--open' : ''}`}>
      <aside className="notes-sidebar">
        <div className="notes-sidebar-top">
          <input
            type="search"
            className="notes-search"
            placeholder="Search notes"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button className="notes-btn notes-btn-primary" onClick={handleNew}>New</button>
        </div>

        <ul className="notes-list">
          {visible.map(n => (
            <li key={n.id}>
              <button
                className={`notes-item${n.id === selectedId ? ' active' : ''}`}
                onClick={() => setSelectedId(n.id)}
              >
                <span className="notes-item-title">{titleOf(n)}</span>
                <span className="notes-item-meta">
                  <span className="notes-item-date">{formatDate(n.updatedAt)}</span>
                  <span className="notes-item-preview">{previewOf(n)}</span>
                </span>
              </button>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="notes-empty">
              {notes.length === 0 ? 'No notes yet.' : 'No matching notes.'}
            </li>
          )}
        </ul>

        <p className="notes-count">
          {notes.length} {notes.length === 1 ? 'note' : 'notes'} · saved in this browser
        </p>
      </aside>

      <section className="notes-editor">
        {selected ? (
          <>
            <div className="notes-editor-bar">
              <button className="notes-btn notes-back" onClick={() => setSelectedId(null)}>
                ← Notes
              </button>
              <span className="notes-editor-date">Edited {formatDate(selected.updatedAt)}</span>
              <button className="notes-btn notes-btn-danger" onClick={handleDelete}>Delete</button>
            </div>
            <textarea
              key={selected.id}
              className="notes-textarea"
              value={selected.body}
              onChange={e => handleChange(e.target.value)}
              placeholder="Start typing… the first line becomes the title."
              autoFocus
            />
          </>
        ) : (
          <div className="notes-placeholder">
            <p>Select a note or create a new one.</p>
            <button className="notes-btn notes-btn-primary" onClick={handleNew}>New note</button>
          </div>
        )}
      </section>
    </div>
  )
}
