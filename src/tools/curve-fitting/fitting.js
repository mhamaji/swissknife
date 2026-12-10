// ─── Linear algebra helpers ───────────────────────────────────────────────────

function transpose(M) {
  return M[0].map((_, j) => M.map(row => row[j]))
}

function matMul(A, B) {
  const rows = A.length, cols = B[0].length, inner = B.length
  return Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) =>
      Array.from({ length: inner }, (_, k) => A[i][k] * B[k][j]).reduce((a, b) => a + b, 0)
    )
  )
}

function matVec(A, v) {
  return A.map(row => row.reduce((s, a, j) => s + a * v[j], 0))
}

/** Gaussian elimination with partial pivoting */
function gaussSolve(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col++) {
    let maxRow = col
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row
    }
    ;[M[col], M[maxRow]] = [M[maxRow], M[col]]
    if (Math.abs(M[col][col]) < 1e-12) continue
    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const factor = M[row][col] / M[col][col]
      for (let k = col; k <= n; k++) M[row][k] -= factor * M[col][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}

// ─── Fitting ──────────────────────────────────────────────────────────────────

/**
 * Polynomial least-squares fit via normal equations.
 * Returns { fn, label } or throws on failure.
 */
export function fitPoly(xs, ys, degree) {
  const n = xs.length
  const d = Math.min(degree, n - 1)
  const A = xs.map(x => Array.from({ length: d + 1 }, (_, k) => Math.pow(x, k)))
  const AT = transpose(A)
  const ATA = matMul(AT, A)
  const ATy = matVec(AT, ys)
  const coeffs = gaussSolve(ATA, ATy)

  const fn = x => coeffs.reduce((sum, c, k) => sum + c * Math.pow(x, k), 0)

  const terms = coeffs
    .map((c, k) => {
      if (Math.abs(c) < 1e-10) return null
      const cf = c.toFixed(4)
      if (k === 0) return cf
      if (k === 1) return `${cf}x`
      return `${cf}x^${k}`
    })
    .filter(Boolean)
    .reverse()

  const label = `y = ${terms.join(' + ').replace(/\+ -/g, '- ')}`
  return { fn, label }
}

/**
 * Exponential fit: y = a·e^(b·x)
 * Linearises in log space — requires all y > 0.
 */
export function fitExponential(xs, ys) {
  const valid = xs.map((x, i) => ({ x, y: ys[i] })).filter(p => p.y > 0)
  if (valid.length < 2) throw new Error('Exponential fit needs y > 0 for all points')
  const lxs = valid.map(p => p.x)
  const lys = valid.map(p => Math.log(p.y))
  const lin = fitPoly(lxs, lys, 1)
  const c0 = lin.fn(0)
  const c1 = lin.fn(1) - lin.fn(0)
  const a = Math.exp(c0)
  const b = c1
  const fn = x => a * Math.exp(b * x)
  const label = `y = ${a.toFixed(4)} · e^(${b.toFixed(4)}x)`
  return { fn, label }
}

/**
 * Logarithmic fit: y = a + b·ln(x)
 * Requires all x > 0.
 */
export function fitLogarithmic(xs, ys) {
  const valid = xs.map((x, i) => ({ x, y: ys[i] })).filter(p => p.x > 0)
  if (valid.length < 2) throw new Error('Logarithmic fit needs x > 0 for all points')
  const lxs = valid.map(p => Math.log(p.x))
  const lys = valid.map(p => p.y)
  const lin = fitPoly(lxs, lys, 1)
  const a = lin.fn(0)
  const b = lin.fn(1) - lin.fn(0)
  const fn = x => a + b * Math.log(x)
  const label = `y = ${a.toFixed(4)} + ${b.toFixed(4)}·ln(x)`
  return { fn, label }
}

/**
 * Dispatch to the correct fitting algorithm by type key.
 * Returns { fn, label } or null on error.
 */
export function computeFit(xs, ys, type) {
  try {
    if (type === 'linear')      return fitPoly(xs, ys, 1)
    if (type === 'quadratic')   return fitPoly(xs, ys, 2)
    if (type === 'exponential') return fitExponential(xs, ys)
    if (type === 'logarithmic') return fitLogarithmic(xs, ys)
  } catch (e) {
    return { fn: null, label: `Could not fit: ${e.message}` }
  }
  return null
}

/** Coefficient of determination R² */
export function computeR2(points, fn) {
  const ys = points.map(p => p.y)
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length
  const ssTot = ys.reduce((s, y) => s + (y - mean) ** 2, 0)
  const ssRes = points.reduce((s, p) => s + (p.y - fn(p.x)) ** 2, 0)
  return ssTot === 0 ? 1 : 1 - ssRes / ssTot
}
