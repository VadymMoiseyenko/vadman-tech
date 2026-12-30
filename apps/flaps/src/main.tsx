import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router'
import DataInternals from './system-design/DataInternals'
import './style.css'

function SystemDesign() {
  return (
    <main>
      <h1>System Design</h1>
      <Link className="entry" to="/system-design/data-internals">
        <span className="label">01</span>
        <div>
          <h2>Data Internals</h2>
          <p>Як знайти ключ у SSTable за допомогою розрідженого індексу?</p>
        </div>
        <span aria-hidden="true">→</span>
      </Link>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <header>
      <Link to="/" className="brand">
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <path fill="#156345" d="M2 3h29L20 14H2zM2 17h17L2 31z" />
          <path fill="#80cba4" d="M2 3l11 11H2z" />
        </svg>
        Flaps
      </Link>
      <a href="https://github.com/VadymMoiseyenko/vadman-tech">GitHub ↗</a>
    </header>
    <Routes>
      <Route path="/" element={<SystemDesign />} />
      <Route path="/system-design/data-internals" element={<DataInternals />} />
    </Routes>
  </HashRouter>,
)
