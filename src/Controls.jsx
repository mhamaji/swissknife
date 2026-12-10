import { useRef } from 'react'

const FIT_OPTIONS = [
  { value: 'linear',      label: 'Linear' },
  { value: 'exponential', label: 'Exponential' },
  { value: 'quadratic',   label: 'Quadratic' },
  { value: 'logarithmic', label: 'Logarithmic' },
]

/**
 * @param {{
 *   fitType: string,
 *   onFitChange: (v: string) => void,
 *   editingIndex: number,
 *   editValues: {x: string, y: string},
 *   onEditValuesChange: (v: {x: string, y: string}) => void,
 *   onSubmit: (x: number, y: number) => void,
 *   onClearAll: () => void,
 *   onCancelEdit: () => void,
 * }} props
 */
export default function Controls({
  fitType,
  onFitChange,
  editingIndex,
  editValues,
  onEditValuesChange,
  onSubmit,
  onClearAll,
  onCancelEdit,
}) {
  const xRef = useRef(null)

  function handleSubmit() {
    const x = parseFloat(editValues.x)
    const y = parseFloat(editValues.y)
    if (isNaN(x) || isNaN(y)) return
    onSubmit(x, y)
    if (editingIndex < 0) {
      onEditValuesChange({ x: '', y: '' })
      xRef.current?.focus()
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter') handleSubmit()
  }

  const isEditing = editingIndex >= 0

  return (
    <div className={`controls${isEditing ? ' controls--editing' : ''}`}>
      {isEditing && (
        <button className="btn-cancel-edit" title="Cancel edit" onClick={onCancelEdit}>
          ✕
        </button>
      )}
      <div className="field">
        <label htmlFor="xInput">X</label>
        <input
          id="xInput"
          ref={xRef}
          type="number"
          placeholder="0"
          step="any"
          value={editValues.x}
          onChange={e => onEditValuesChange({ ...editValues, x: e.target.value })}
          onKeyDown={handleKey}
        />
      </div>
      <div className="field">
        <label htmlFor="yInput">Y</label>
        <input
          id="yInput"
          type="number"
          placeholder="0"
          step="any"
          value={editValues.y}
          onChange={e => onEditValuesChange({ ...editValues, y: e.target.value })}
          onKeyDown={handleKey}
        />
      </div>
      <div className="field">
        <label htmlFor="fitSelect">Fitting</label>
        <select
          id="fitSelect"
          value={fitType}
          onChange={e => onFitChange(e.target.value)}
        >
          {FIT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <button
        className={isEditing ? 'btn-update' : 'btn-add'}
        onClick={handleSubmit}
      >
        {isEditing ? '✓ Update' : '+ Add Point'}
      </button>
      <button className="btn-clear" onClick={onClearAll}>
        Clear All
      </button>
    </div>
  )
}
