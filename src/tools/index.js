import { lazy } from 'react'
import curveFittingImage from './curve-fitting/thumbnail.svg'
import notesImage from './notes/thumbnail.svg'
import httpClientImage from './http-client/thumbnail.svg'

/**
 * Tool registry. To add a tool, create src/tools/<id>/ and add an entry here.
 *   id          - URL slug, used as #/<id>
 *   name        - shown in the nav and on the home card
 *   description - one line for the home card
 *   image       - card illustration (src/tools/<id>/thumbnail.svg, 16:9)
 *   component   - lazily loaded so each tool's code and CSS load only when opened
 */
export const tools = [
  {
    id: 'curve-fitting',
    image: curveFittingImage,
    name: 'Curve Fitting',
    description: 'Plot points and fit linear, quadratic, exponential or logarithmic curves.',
    component: lazy(() => import('./curve-fitting/CurveFitting')),
  },
  {
    id: 'notes',
    image: notesImage,
    name: 'Notes',
    description: 'Quick plain-text notes, saved in this browser.',
    component: lazy(() => import('./notes/Notes')),
  },
  {
    id: 'http-client',
    image: httpClientImage,
    name: 'HTTP Client',
    description: 'Build and send HTTP requests, inspect responses, and keep saved requests and history.',
    component: lazy(() => import('./http-client/HttpClient')),
  },
]

export function findTool(id) {
  return tools.find(t => t.id === id)
}
