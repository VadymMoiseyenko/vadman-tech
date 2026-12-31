import { useEffect, useState } from 'react'
import { initial } from './records'
import './index-limits.css'

const capacity = 16000
const sizes = [1, 10, 100, 500, 1000, 10000]
const format = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 3 })
const memory = (mb: number) => mb >= 1000 ? format.format(mb / 1000)+' GB' : format.format(mb)+' MB'
const keys = (millions: number) => millions >= 1000 ? millions / 1000+' млрд' : millions+' млн'

export function IndexSize() {
  const [millions, select] = useState(1000)
  const size = millions * 32
  const difference = capacity - size
  const limit = 100 * capacity / Math.max(size, capacity)
  return <figure className="loglab limits" aria-label="Розмір індексу">
    <div className="logtop"><strong>Скільки RAM потрібно?</strong><span>32 Б / ключ</span></div>
    <div className="experiment">
      <div className="key-counts" role="group" aria-label="Кількість унікальних ключів">
        {sizes.map(n => <button key={n} aria-pressed={n === millions} onClick={() => select(n)}>{keys(n)}</button>)}
      </div>
      <div className="memory-total">{keys(millions)} × 32 Б <b>{memory(size)}</b></div>
      <div className="capacity-track" aria-hidden="true">
        <div style={{width:limit+'%'}}><div style={{width:Math.min(100, size / capacity * 100)+'%'}}/></div>
      </div>
      <div className="capacity-labels">
        <span>У RAM · {memory(Math.min(size, capacity))}</span>
        {difference < 0 && <span>Понад ліміт · {memory(-difference)}</span>}
      </div>
    </div>
    <figcaption role="status" className="controls">{difference > 0
      ? 'Із 16 GB для програми й системи залишається '+memory(difference)+'.'
      : difference === 0 ? 'Індекс займає всі 16 GB. Для програми й системи залишилося 0 байтів.'
      : 'У 16 GB поміститься лише '+format.format(100 * capacity / size)+'% індексу. Бракує ще '+memory(-difference)+'.'}</figcaption>
  </figure>
}

export function RangeScan() {
  const [count, setCount] = useState(0)
  const [running, setRunning] = useState(false)
  const done = count === initial.length
  const matches = initial.slice(0, count).filter(([k]) => k >= 40 && k <= 70)
  useEffect(() => {
    if (!running || done) return
    const timer = setTimeout(() => setCount(count + 1), 650)
    return () => clearTimeout(timer)
  }, [running, count, done])

  function toggle() {
    if (done) setCount(0)
    setRunning(done || !running)
  }

  return <figure className="loglab limits" aria-label="Пошук за діапазоном">
    <div className="logtop"><strong>db.getRange(40, 70)</strong>
      <button onClick={() => {setCount(0); setRunning(false)}}>↺ Скинути</button>
    </div>
    <div className="experiment">
      <div className="scan-count">RAM · Map <span>Перевірено {count} з {initial.length}</span></div>
      <div className="key-grid">
        {initial.map(([k], i) => {
          const state = i >= count ? 'pending' : k >= 40 && k <= 70 ? 'included' : 'excluded'
          return <div key={k} className={state} aria-current={i === count - 1 && !done}>
            {k}<small>{state === 'pending' ? '·' : state === 'included' ? '✓' : '×'}</small>
          </div>
        })}
      </div>
      <div className="scan-count">Збіги · {matches.length}</div>
      <div className="range-results">
        {!matches.length && <span>Тут з’являться ключі від 40 до 70</span>}
        {matches.map(([k,v]) => <b key={k}>{k}{done && ' · '+v}</b>)}
      </div>
    </div>
    <div className="controls">
      <div className="notice" role="status">{done ? '56 теж підходить. Читаємо 4 записи за адресами з індексу.'
        : !count ? 'Перевіряємо ключі в порядку додавання.'
        : count === 2 ? '81 > 70. Далі ще можуть бути збіги.'
        : count === 7 ? 'Дійшли до 70. Ще два ключі не перевірено.'
        : '40 ≤ '+initial[count-1][0]+' ≤ 70? '+(matches.at(-1)?.[0] === initial[count-1][0] ? 'Так, зберігаємо адресу.' : 'Ні, пропускаємо.')}</div>
      <div className="actions">
        <button onClick={toggle}>{done ? 'Повторити' : running ? 'Пауза' : count ? 'Продовжити' : 'Знайти'}</button>
        <button disabled={done} onClick={() => {setRunning(false); setCount(count + 1)}}>Крок →</button>
      </div>
    </div>
  </figure>
}
