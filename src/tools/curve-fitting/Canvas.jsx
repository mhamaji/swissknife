import { useRef, useEffect, useState, useCallback } from 'react'
import {
  PAD,
  getDataBounds,
  dataToCanvas,
  canvasToData,
  drawGrid,
  drawAxes,
  drawPoints,
  drawCurve,
  drawHover,
} from './canvasUtils'
import { computeFit, computeR2 } from './fitting'

const CANVAS_W = 900
const CANVAS_H = 500

/**
 * @param {{
 *   points: Array<{x: number, y: number}>,
 *   fitType: string,
 * }} props
 */
export default function Canvas({ points, fitType }) {
  const canvasRef = useRef(null)
  const [hover, setHover]    = useState(null)
  const [fitInfo, setFitInfo] = useState({ label: 'Add at least 2 points to fit', r2: null })

  const boundsRef = useRef(getDataBounds(points))
  const fitFnRef  = useRef(null)  // current fit function, kept in sync with the draw effect

  // ─── Redraw whenever points, fitType, or hover change ──────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const bounds = getDataBounds(points)
    boundsRef.current = bounds

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
    drawGrid(ctx, bounds, CANVAS_W, CANVAS_H)
    drawAxes(ctx, bounds, CANVAS_W, CANVAS_H)

    if (points.length < 2) {
      fitFnRef.current = null
      setFitInfo({ label: 'Add at least 2 points to fit', r2: null })
      drawPoints(ctx, points, bounds, CANVAS_W, CANVAS_H)
      drawHover(ctx, hover, bounds, CANVAS_W, CANVAS_H)
      return
    }

    const xs  = points.map(p => p.x)
    const ys  = points.map(p => p.y)
    const fit = computeFit(xs, ys, fitType)

    if (fit?.fn) {
      fitFnRef.current = fit.fn
      drawCurve(ctx, fit.fn, bounds, CANVAS_W, CANVAS_H)
      const r2 = computeR2(points, fit.fn)
      setFitInfo({ label: fit.label, r2 })
    } else {
      fitFnRef.current = null
      setFitInfo({ label: fit?.label ?? 'Fit failed', r2: null })
    }

    drawPoints(ctx, points, bounds, CANVAS_W, CANVAS_H)
    drawHover(ctx, hover, bounds, CANVAS_W, CANVAS_H)
  }, [points, fitType, hover])

  // ─── Mouse handlers ─────────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect   = canvas.getBoundingClientRect()
    const scaleX = CANVAS_W / rect.width
    const scaleY = CANVAS_H / rect.height
    const px     = (e.clientX - rect.left) * scaleX
    const py     = (e.clientY - rect.top)  * scaleY

    const clampedX = Math.max(PAD.left, Math.min(CANVAS_W - PAD.right,  px))
    const clampedY = Math.max(PAD.top,  Math.min(CANVAS_H - PAD.bottom, py))

    const bounds = boundsRef.current
    const { x, y } = canvasToData(clampedX, clampedY, bounds, CANVAS_W, CANVAS_H)

    // Snap to nearest data point within 20px
    let snapped = null
    let bestDist = 20
    for (const p of points) {
      const { cx: pcx, cy: pcy } = dataToCanvas(p.x, p.y, bounds, CANVAS_W, CANVAS_H)
      const d = Math.hypot(clampedX - pcx, clampedY - pcy)
      if (d < bestDist) { bestDist = d; snapped = p }
    }

    // Curve projection at the current x
    const fn = fitFnRef.current
    const curveY = fn ? fn(x) : null
    const curveInBounds = curveY !== null && isFinite(curveY) &&
      curveY >= bounds.minY && curveY <= bounds.maxY

    if (snapped) {
      const { cx, cy } = dataToCanvas(snapped.x, snapped.y, bounds, CANVAS_W, CANVAS_H)
      setHover({ cx, cy, x: snapped.x, y: snapped.y, snapped: true, curveY: fn ? fn(snapped.x) : null })
    } else {
      setHover({ cx: clampedX, cy: clampedY, x, y, snapped: false, curveY: curveInBounds ? curveY : null })
    }
  }, [points])

  const handleMouseLeave = useCallback(() => setHover(null), [])

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />
      <div className="equation-badge">{fitInfo.label}</div>
      {fitInfo.r2 !== null && (
        <div className="r2-badge">R² = {fitInfo.r2.toFixed(5)}</div>
      )}
    </div>
  )
}
