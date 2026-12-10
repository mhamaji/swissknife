import { lazy } from 'react'

/**
 * Tool registry. To add a tool, create src/tools/<id>/ and add an entry here.
 *   id          - URL slug, used as #/<id>
 *   name        - shown in the nav and on the home card
 *   description - one line for the home card
 *   component   - lazily loaded so each tool's code and CSS load only when opened
 */
export const tools = [
  {
    id: 'curve-fitting',
    name: 'Curve Fitting',
    description: 'Plot points and fit linear, quadratic, exponential or logarithmic curves.',
    component: lazy(() => import('./curve-fitting/CurveFitting')),
  },
  {
    id: 'notes',
    name: 'Notes',
    description: 'Quick plain-text notes, saved in this browser.',
    component: lazy(() => import('./notes/Notes')),
  },
]

export function findTool(id) {
  return tools.find(t => t.id === id)
}
