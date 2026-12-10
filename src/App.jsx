import { Suspense, useEffect } from 'react'
import { tools, findTool } from './tools'
import { useHashRoute } from './shared/useHashRoute'

const APP_NAME = 'Hamaji Swissknife'

export default function App() {
  const route = useHashRoute()
  const tool = findTool(route)

  useEffect(() => {
    document.title = tool ? `${tool.name} · ${APP_NAME}` : APP_NAME
  }, [tool])

  return (
    <>
      <header className="app-header">
        <a href="#/" className="app-brand">hamaji<span>swissknife</span></a>
        <nav className="app-nav">
          {tools.map(t => (
            <a
              key={t.id}
              href={`#/${t.id}`}
              className={t.id === route ? 'active' : undefined}
              aria-current={t.id === route ? 'page' : undefined}
            >
              {t.name}
            </a>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {tool ? (
          <Suspense fallback={<p className="app-loading">Loading…</p>}>
            <tool.component />
          </Suspense>
        ) : route ? (
          <NotFound />
        ) : (
          <Home />
        )}
      </main>
    </>
  )
}

function Home() {
  return (
    <section className="home">
      <h1 className="home-title">Tools</h1>
      <div className="tool-grid">
        {tools.map(t => (
          <a key={t.id} href={`#/${t.id}`} className="tool-card">
            {t.image && <img src={t.image} alt="" className="tool-card-image" />}
            <div className="tool-card-text">
              <h2>{t.name}</h2>
              <p>{t.description}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

function NotFound() {
  return (
    <section className="home">
      <h1 className="home-title">Tool not found</h1>
      <p className="home-text"><a href="#/">Back to all tools</a></p>
    </section>
  )
}
