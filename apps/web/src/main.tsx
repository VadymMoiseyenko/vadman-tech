import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router'
import { SystemDesign, Article, Preview } from '@vadman-tech/system-design'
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
      <Route path="/system-design/:slug" element={<Article />} />
      <Route path="/preview" element={<Preview />} />
    </Routes>
  </HashRouter>,
)
