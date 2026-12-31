import { useLayoutEffect, useRef, useState } from 'react'
import { lookup, makeTable } from './block-search'
import { initial } from './records'
import './sstable.css'

const layouts = [
  {label: 'Порядок запису', table: makeTable(initial, false)},
  {label: 'SSTable', table: makeTable(initial, true)},
]
const validKey = (text: string) => /^\d{1,6}$/.test(text)
type Result = ReturnType<typeof lookup>

function explain(key: number, {entry, upper, reads, match, gap}: Result) {
  if (!reads.length) return `${key} < ${upper}. Ключ менший за перший ключ файла. Диск не читаємо.`
  if (entry?.key === key) return `Ключ ${key} є в індексі. Він вказує прямо на блок ${entry.block.name}.`
  if (!entry) return match
    ? 'Перші ключі не задають меж блоків. Читаємо по черзі до першого збігу.'
    : 'Без сортування ключ міг бути в будь-якому блоці. Довелося прочитати всі три.'

  const bounds = entry.key + ' ≤ ' + key + (upper === undefined ? '' : ' < ' + upper)
  const rule = bounds + '. Перевіряємо лише блок ' + entry.block.name + '.'
  if (!gap) return rule
  return rule + (gap.right === undefined
    ? ' Останній ключ у ньому — ' + gap.left + '.'
    : ` Після ${gap.left} одразу йде ${gap.right}.`)
}

export function SSTable({initialKey, sorted}: {initialKey: string, sorted: boolean}) {
  const start = validKey(initialKey) ? initialKey : '47'
  const [input, setInput] = useState(start)
  const [mode, setMode] = useState(sorted ? 1 : 0)
  const grid = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, DOMRect>())

  // Follow each key/value pair as it moves between fixed block positions.
  function switchOrder(next: number) {
    if (mode === next) return
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      grid.current?.querySelectorAll<HTMLElement>('[data-record]').forEach(row =>
        positions.current.set(row.dataset.record!, row.getBoundingClientRect()))
    }
    setMode(next)
  }
  useLayoutEffect(() => {
    if (!positions.current.size) return
    grid.current?.querySelectorAll<HTMLElement>('[data-record]').forEach(row => {
      const from = positions.current.get(row.dataset.record!)
      if (!from) return
      const to = row.getBoundingClientRect()
      const x = from.left - to.left, y = from.top - to.top
      if (x || y) row.animate([{transform: `translate(${x}px, ${y}px)`}, {transform: 'none'}],
        {duration: 480, easing: 'ease-in-out'})
    })
    positions.current.clear()
  }, [mode])

  const key = Number(input)
  const valid = validKey(input)
  const results = layouts.map(({table}) => valid ? lookup(table, key) : undefined)
  const {table} = layouts[mode]
  const result = results[mode]
  const hit = result?.match
  const path = result?.reads.map(block => block.name).join(' → ')

  return <figure className="loglab sstable" aria-label="Пошук у блоках SSTable">
    <div className="logtop">
      <strong>db.get({valid ? key : '…'})</strong>
      <button onClick={() => {setInput(start); switchOrder(sorted ? 1 : 0)}}>↺ Скинути</button>
    </div>
    <div className="sst-tools">
      <div className="sst-modes" role="group" aria-label="Порядок ключів у файлі">
        {layouts.map(({label}, i) =>
          <button key={label} aria-pressed={i === mode} onClick={() => switchOrder(i)}>{label}</button>)}
      </div>
      <div className="sst-keys">
        <label>Ключ<input inputMode="numeric" maxLength={6} value={input} aria-invalid={!valid}
          onChange={e => setInput(e.target.value)}/></label>
        {[47, 48, 56].map(k =>
          <button key={k} aria-pressed={valid && key === k} onClick={() => setInput(String(k))}>{k}</button>)}
      </div>
    </div>
    <div className="sst-diagram">
      <div className="sst-label">RAM · Розріджений індекс <span>{table.index.length} з {initial.length} ключів</span></div>
      <div className="sst-grid" ref={grid}>
        {table.index.map(({key: first, block}) => {
          const chosen = result?.entry?.block === block
          const read = result?.reads.includes(block)
          return <div key={block.name} className={read ? 'sst-read' : ''}>
            <div className={chosen ? 'sst-index selected' : 'sst-index'}>{first} → {block.name}</div>
            <div className="sst-wire" aria-hidden="true"/>
            <div className="sst-block">
              <strong>Блок {block.name}</strong>
              {block.rows.map(([k, value]) =>
                <div key={k} data-record={k} data-gap={result?.gap?.left === k || undefined}
                  className={hit?.[0] === k ? 'sst-row found' : 'sst-row'}>
                  <b>{k}</b><span>{value}</span>
                </div>)}
              <small>{!result ? '—' : read ? 'Прочитано' : 'Пропущено'}</small>
            </div>
          </div>
        })}
      </div>
      <div className="sst-label">Прочитані блоки на диску <b>{path || (result ? 'Без читання' : '—')}</b></div>
      {layouts.map(({label, table}, i) =>
        <div className="sst-cost" key={label}>
          <span>{label}</span>
          <div>{table.blocks.map(block => {
            const read = results[i]?.reads.includes(block)
            return <span key={block.name} className={read ? 'filled' : ''} aria-hidden={!read}>{block.name}</span>
          })}</div>
          <b>{results[i] ? results[i].reads.length + ' з ' + table.blocks.length : '—'}</b>
        </div>)}
    </div>
    <figcaption className="controls" role="status" aria-atomic="true">
      {result ? <>
        <strong>{hit ? `${key} → ${hit[1]} · Блок ${result.reads.at(-1)?.name}` : `Ключа ${key} у файлі немає`}</strong>
        {explain(key, result)}
      </> : 'Введи ціле число від 0 до 999999 або вибери один із ключів вище.'}
    </figcaption>
  </figure>
}
