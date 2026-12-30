import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router'
import { SystemDesign, DataInternals } from '@vadman-tech/system-design'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <header>
      <Link to="/" className="brand">
        vadman-tech
      </Link>
      <a href="https://github.com/VadymMoiseyenko/vadman-tech">GitHub ↗</a>
    </header>
    <Routes>
      <Route path="/" element={<SystemDesign />} />
      <Route path="/system-design/data-internals" element={<DataInternals />} />
    </Routes>
  </HashRouter>,
)
