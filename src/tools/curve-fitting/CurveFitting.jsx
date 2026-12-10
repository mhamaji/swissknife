import { useState } from 'react'
import { useLocalStorage } from '../../shared/useLocalStorage'
import Controls from './Controls'
import PointList from './PointList'
import Canvas from './Canvas'
import './curve-fitting.css'

export default function CurveFitting() {
  const [points,  setPoints]  = useLocalStorage('curve-fitting-points', [])
  const [fitType, setFitType] = useLocalStorage('curve-fitting-fit', 'linear')

  // Edit state — not persisted, resets on page load
  const [editingIndex, setEditingIndex] = useState(-1)
  const [editValues,   setEditValues]   = useState({ x: '', y: '' })

  // ─── Point mutations ──────────────────────────────────────────────────────
  function handleSubmit(x, y) {
    if (editingIndex >= 0) {
      // Update existing point
      setPoints(prev => prev.map((p, i) => i === editingIndex ? { x, y } : p))
      cancelEdit()
    } else {
      // Add new point
      setPoints(prev => [...prev, { x, y }])
    }
  }

  function handleRemove(i) {
    setPoints(prev => prev.filter((_, idx) => idx !== i))
    if (editingIndex === i) cancelEdit()
    else if (editingIndex > i) setEditingIndex(idx => idx - 1)
  }

  function handleClear() {
    setPoints([])
    cancelEdit()
  }

  // ─── Edit helpers ─────────────────────────────────────────────────────────
  function startEdit(i) {
    setEditingIndex(i)
    setEditValues({ x: String(points[i].x), y: String(points[i].y) })
  }

  function cancelEdit() {
    setEditingIndex(-1)
    setEditValues({ x: '', y: '' })
  }

  return (
    <div className="curve-fitting">
      <h1>Curve <span>Fitting</span></h1>

      <Controls
        fitType={fitType}
        onFitChange={setFitType}
        editingIndex={editingIndex}
        editValues={editValues}
        onEditValuesChange={setEditValues}
        onSubmit={handleSubmit}
        onClearAll={handleClear}
        onCancelEdit={cancelEdit}
      />

      <PointList
        points={points}
        editingIndex={editingIndex}
        onEdit={startEdit}
        onRemove={handleRemove}
      />

      <Canvas points={points} fitType={fitType} />

      <p className="hint">
        Hover over the graph to inspect coordinates — snaps to data points within 20px
      </p>
    </div>
  )
}
