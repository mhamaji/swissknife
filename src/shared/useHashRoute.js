import { useState, useEffect } from 'react'

/** Returns the current route from the URL hash: '#/curve-fitting' → 'curve-fitting', '' for home. */
function readRoute() {
  return window.location.hash.replace(/^#\/?/, '')
}

export function useHashRoute() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}
