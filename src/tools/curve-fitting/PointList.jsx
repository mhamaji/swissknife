import { fmt } from './canvasUtils'

/**
 * @param {{
 *   points: Array<{x: number, y: number}>,
 *   editingIndex: number,
 *   onEdit: (i: number) => void,
 *   onRemove: (i: number) => void,
 * }} props
 */
export default function PointList({ points, editingIndex, onEdit, onRemove }) {
  return (
    <div className="point-list-wrap">
      <div className="point-list-header">
        <label>Points</label>
        <span>{points.length} point{points.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="point-list">
        {points.map((p, i) => (
          <div
            key={i}
            className={`point-tag${i === editingIndex ? ' editing' : ''}`}
            title="Click to edit"
            onClick={() => onEdit(i)}
          >
            <span className="point-label">({fmt(p.x)}, {fmt(p.y)})</span>
            <button
              className="remove-btn"
              title="Remove"
              onClick={e => { e.stopPropagation(); onRemove(i) }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
