import { Link } from 'react-router'

export { default as DataInternals } from './DataInternals'

export function SystemDesign() {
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
