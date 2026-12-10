export const PAD = { top: 40, right: 40, bottom: 50, left: 60 }

// ─── Bounds ───────────────────────────────────────────────────────────────────

export function getDataBounds(points) {
  if (points.length === 0) return { minX: -10, maxX: 10, minY: -10, maxY: 10 }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const dx = maxX === minX ? 1 : (maxX - minX) * 0.15
  const dy = maxY === minY ? 1 : (maxY - minY) * 0.15
  return { minX: minX - dx, maxX: maxX + dx, minY: minY - dy, maxY: maxY + dy }
}

// ─── Coordinate transforms ────────────────────────────────────────────────────

export function dataToCanvas(dx, dy, bounds, width, height) {
  const W = width  - PAD.left - PAD.right
  const H = height - PAD.top  - PAD.bottom
  const cx = PAD.left + ((dx - bounds.minX) / (bounds.maxX - bounds.minX)) * W
  const cy = PAD.top  + (1 - (dy - bounds.minY) / (bounds.maxY - bounds.minY)) * H
  return { cx, cy }
}

export function canvasToData(cx, cy, bounds, width, height) {
  const W = width  - PAD.left - PAD.right
  const H = height - PAD.top  - PAD.bottom
  const x = bounds.minX + ((cx - PAD.left) / W) * (bounds.maxX - bounds.minX)
  const y = bounds.minY + (1 - (cy - PAD.top) / H) * (bounds.maxY - bounds.minY)
  return { x, y }
}

// ─── Tick helpers ─────────────────────────────────────────────────────────────

function niceStep(rough) {
  const exp = Math.floor(Math.log10(rough))
  const frac = rough / Math.pow(10, exp)
  let nice
  if      (frac < 1.5) nice = 1
  else if (frac < 3)   nice = 2
  else if (frac < 7)   nice = 5
  else                  nice = 10
  return nice * Math.pow(10, exp)
}

export function niceTicks(min, max, count) {
  const range = max - min
  const step  = niceStep(range / count)
  const start = Math.ceil(min / step) * step
  const ticks = []
  for (let t = start; t <= max + step * 0.01; t += step) {
    ticks.push(parseFloat(t.toFixed(10)))
    if (ticks.length > count + 2) break
  }
  return ticks
}

export function fmt(n) {
  return Number.isInteger(n) ? n : parseFloat(n.toFixed(4))
}

// ─── Draw functions ───────────────────────────────────────────────────────────

export function drawGrid(ctx, bounds, width, height) {
  const H = height - PAD.top  - PAD.bottom
  const W = width  - PAD.left - PAD.right
  ctx.strokeStyle = '#1e2130'
  ctx.lineWidth   = 1

  for (const t of niceTicks(bounds.minX, bounds.maxX, 8)) {
    const { cx } = dataToCanvas(t, 0, bounds, width, height)
    ctx.beginPath(); ctx.moveTo(cx, PAD.top); ctx.lineTo(cx, PAD.top + H); ctx.stroke()
  }
  for (const t of niceTicks(bounds.minY, bounds.maxY, 6)) {
    const { cy } = dataToCanvas(0, t, bounds, width, height)
    ctx.beginPath(); ctx.moveTo(PAD.left, cy); ctx.lineTo(PAD.left + W, cy); ctx.stroke()
  }
}

export function drawAxes(ctx, bounds, width, height) {
  const H = height - PAD.top  - PAD.bottom
  const W = width  - PAD.left - PAD.right
  ctx.strokeStyle  = '#334155'
  ctx.lineWidth    = 1.5
  ctx.fillStyle    = '#64748b'
  ctx.font         = '11px monospace'
  ctx.textAlign    = 'center'

  for (const t of niceTicks(bounds.minX, bounds.maxX, 8)) {
    const { cx } = dataToCanvas(t, 0, bounds, width, height)
    ctx.beginPath(); ctx.moveTo(cx, PAD.top + H); ctx.lineTo(cx, PAD.top + H + 5); ctx.stroke()
    ctx.fillText(fmt(t), cx, PAD.top + H + 18)
  }
  ctx.textAlign = 'right'
  for (const t of niceTicks(bounds.minY, bounds.maxY, 6)) {
    const { cy } = dataToCanvas(0, t, bounds, width, height)
    ctx.beginPath(); ctx.moveTo(PAD.left - 5, cy); ctx.lineTo(PAD.left, cy); ctx.stroke()
    ctx.fillText(fmt(t), PAD.left - 10, cy + 4)
  }

  ctx.strokeStyle = '#334155'
  ctx.lineWidth   = 1
  ctx.strokeRect(PAD.left, PAD.top, W, H)
}

export function drawPoints(ctx, points, bounds, width, height) {
  for (const p of points) {
    const { cx, cy } = dataToCanvas(p.x, p.y, bounds, width, height)
    ctx.beginPath()
    ctx.arc(cx, cy, 5, 0, Math.PI * 2)
    ctx.fillStyle   = '#6366f1'
    ctx.fill()
    ctx.strokeStyle = '#a5b4fc'
    ctx.lineWidth   = 1.5
    ctx.stroke()
  }
}

export function drawCurve(ctx, fn, bounds, width, height) {
  const steps = 400
  ctx.beginPath()
  ctx.strokeStyle = '#34d399'
  ctx.lineWidth   = 2.5
  ctx.lineJoin    = 'round'
  let first = true
  for (let i = 0; i <= steps; i++) {
    const x = bounds.minX + (i / steps) * (bounds.maxX - bounds.minX)
    const y = fn(x)
    if (!isFinite(y)) { first = true; continue }
    const { cx, cy } = dataToCanvas(x, y, bounds, width, height)
    if (first) { ctx.moveTo(cx, cy); first = false }
    else        { ctx.lineTo(cx, cy) }
  }
  ctx.stroke()
}

export function drawHover(ctx, hover, bounds, width, height) {
  if (!hover) return
  const { cx, cy, x, y, snapped, curveY } = hover
  const H = height - PAD.top  - PAD.bottom
  const W = width  - PAD.left - PAD.right

  // ── Dashed crosshair ──────────────────────────────────────────────────────
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.lineWidth   = 1
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.5)'
  ctx.beginPath(); ctx.moveTo(cx, PAD.top);   ctx.lineTo(cx, PAD.top + H);   ctx.stroke()
  ctx.beginPath(); ctx.moveTo(PAD.left, cy);  ctx.lineTo(PAD.left + W, cy);  ctx.stroke()
  ctx.restore()

  // ── Cursor / data-point highlight ─────────────────────────────────────────
  if (snapped) {
    ctx.beginPath()
    ctx.arc(cx, cy, 7, 0, Math.PI * 2)
    ctx.strokeStyle = '#a5b4fc'
    ctx.lineWidth   = 2
    ctx.stroke()
  }

  // ── Curve projection ──────────────────────────────────────────────────────
  if (curveY !== null && curveY !== undefined) {
    const { cx: curveCx, cy: curveCy } = dataToCanvas(x, curveY, bounds, width, height)
    if (curveCy >= PAD.top && curveCy <= PAD.top + H) {
      // Dashed connector from crosshair intersection to curve point
      ctx.save()
      ctx.setLineDash([3, 3])
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)'
      ctx.lineWidth   = 1
      ctx.beginPath()
      ctx.moveTo(curveCx, cy)
      ctx.lineTo(curveCx, curveCy)
      ctx.stroke()
      ctx.restore()

      // Dot on the curve
      ctx.beginPath()
      ctx.arc(curveCx, curveCy, 4, 0, Math.PI * 2)
      ctx.fillStyle   = '#34d399'
      ctx.fill()
      ctx.strokeStyle = '#6ee7b7'
      ctx.lineWidth   = 1.5
      ctx.stroke()

      // Curve point tooltip (prefers below the dot)
      drawTooltip(ctx, curveCx, curveCy, x, curveY, '#34d399', width, height, 'bottom')
    }
  }

  // ── Cursor tooltip (prefers above) ────────────────────────────────────────
  drawTooltip(ctx, cx, cy, x, y, snapped ? '#a5b4fc' : '#94a3b8', width, height, 'top')
}

function drawTooltip(ctx, cx, cy, x, y, color, width, height, prefer) {
  const label   = `(${fmt(x)}, ${fmt(y)})`
  const tPad    = 8
  const tFont   = '12px monospace'
  const tHeight = 24
  ctx.font      = tFont
  const tWidth  = ctx.measureText(label).width + tPad * 2

  let tx = cx + 10
  let ty = prefer === 'top' ? cy - tHeight - 6 : cy + 6
  if (prefer === 'top'    && ty < PAD.top)                        ty = cy + 6
  if (prefer === 'bottom' && ty + tHeight > height - PAD.bottom)  ty = cy - tHeight - 6
  if (tx + tWidth > width - PAD.right)                            tx = cx - tWidth - 10

  ctx.fillStyle   = 'rgba(15, 17, 23, 0.92)'
  ctx.strokeStyle = color
  ctx.lineWidth   = 1
  ctx.beginPath()
  ctx.roundRect(tx, ty, tWidth, tHeight, 6)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle    = color
  ctx.font         = tFont
  ctx.textAlign    = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, tx + tPad, ty + tHeight / 2)
}
