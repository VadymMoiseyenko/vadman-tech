import { useState } from 'react'
import { mergeSteps, newer, older, readLatest, replay, writes } from './lsm-model'
import type { Row } from './records'
import './lsm.css'

type FileProps = {
  title: string
  subtitle: string
  rows: Row[]
  empty?: string
  active?: boolean
  highlight?: number
  cursor?: number
  discarded?: number[]
}

function FilePanel({title, subtitle, rows, empty, active, highlight, cursor, discarded}: FileProps) {
  return <div className={'lsm-file' + (active ? ' active' : '')}>
    <div className="lsm-title"><b>{title}</b><span>{subtitle}</span></div>
    {!rows.length && <div className="lsm-empty">{empty}</div>}
    {rows.map(([k, v], i) => {
      const state = highlight === k ? 'hit' : discarded?.includes(k) ? 'obsolete'
        : i === cursor ? 'current' : cursor !== undefined && i < cursor ? 'past' : ''
      return <div key={k} className={'lsm-row ' + state}><b>{k}</b><span>{v}</span></div>
    })}
  </div>
}

export function MemTable() {
  const [count, setCount] = useState(0)
  const [phase, setPhase] = useState<'writing' | 'crash' | 'recovered' | 'flushed'>('writing')
  const log = writes.slice(0, count)
  const next = writes[count]
  const crashed = phase === 'crash'
  const flushed = phase === 'flushed'
  const memory = crashed || flushed ? [] : replay(log)
  const last = log.at(-1)?.[0]

  function reset() {
    setCount(0)
    setPhase('writing')
  }
  function advance() {
    if (crashed) return setPhase('recovered')
    if (flushed) return reset()
    if (!next) return setPhase('flushed')
    setCount(count + 1)
    setPhase('writing')
  }

  const status = crashed ? 'Після збою RAM порожня. Операції залишилися у WAL на диску.'
    : flushed ? 'SSTable №1 збережено. Для наступних запитів готова нова MemTable. Цей WAL уже можна прибрати.'
    : phase === 'recovered' ? 'Повторили операції з WAL. Усі ключі знову доступні в MemTable.'
    : !next ? 'MemTable заповнена. Час записати п’ять пар за зростанням ключів у нову SSTable.'
    : count ? `Ключ ${last} дописали в кінець WAL. У MemTable він на позиції ${memory.findIndex(([k]) => k === last) + 1}.`
    : 'Додай перші два записи. У WAL ключ 70 залишиться першим, а в MemTable першим стане 10.'

  return <figure className="loglab lsm" aria-label="Запис через WAL і MemTable">
    <div className="logtop"><strong>Від запиту до SSTable</strong><button onClick={reset}>↺ Скинути</button></div>
    <div className="lsm-body">
      <div className="lsm-progress">
        <b>{crashed ? 'Збій сервера' : flushed ? 'Flush завершено'
          : next ? `db.set(${next[0]}, '${next[1]}')` : 'MemTable заповнена'}</b>
        <span>{count} з {writes.length} запитів</span>
      </div>
      <div className="lsm-queue" aria-label="Порядок запитів">
        {writes.map(([k], i) => <span key={k} className={i < count ? 'done' : i === count && !crashed ? 'next' : ''}>{k}</span>)}
      </div>
      <div className="lsm-columns lsm-write">
        <FilePanel title="WAL" subtitle="Диск" rows={log} empty="Журнал порожній" active={count > 0 && !flushed}
          highlight={phase === 'writing' ? last : undefined}/>
        <FilePanel title="MemTable" subtitle="RAM" rows={memory} active={memory.length > 0}
          empty={crashed ? 'Дані втрачено' : flushed ? 'Нова таблиця' : 'Очікує на запис'}
          highlight={phase === 'writing' ? last : undefined}/>
        <FilePanel title="SSTable №1" subtitle="Диск" rows={flushed ? replay(log) : []}
          empty="З’явиться після flush" active={flushed}/>
      </div>
    </div>
    <figcaption className="controls">
      <div role="status">{status}</div>
      <div className="actions">
        <button onClick={advance}>{crashed ? 'Відновити з WAL' : flushed ? 'Повторити'
          : next ? 'Додати запис' : 'Flush на диск'}</button>
        {!flushed && !crashed && <button disabled={!count} onClick={() => setPhase('crash')}>Змоделювати збій</button>}
      </div>
    </figcaption>
  </figure>
}

const sources = ['MemTable', 'SSTable №2', 'SSTable №1']

export function LatestRead() {
  const [input, setInput] = useState('47')
  const [value, setValue] = useState('')
  const key = Number(input)
  const valid = /^\d{1,6}$/.test(input)
  const memory: Row[] = value ? [[47, value]] : []
  const tables = [memory, newer, older]
  const hit = valid ? readLatest(key, tables) : undefined
  const path = valid ? sources.slice(0, (hit?.source ?? sources.length - 1) + 1) : []
  const status = !valid ? 'Введи ціле число від 0 до 999999.'
    : !hit ? `Ключа ${key} немає в жодній із трьох структур.`
    : hit.value === undefined ? 'У MemTable є позначка видалення. Повертаємо «ключ відсутній» і зупиняємо пошук.'
    : `db.get(${key}) → ${hit.value}. Найновішу версію знайдено в ${sources[hit.source]}.`

  return <figure className="loglab lsm" aria-label="Пошук найновішої версії">
    <div className="logtop"><strong>db.get({valid ? key : '…'})</strong>
      <button onClick={() => {setInput('47'); setValue('')}}>↺ Скинути</button>
    </div>
    <div className="lsm-body">
      <div className="lsm-query">
        <div className="lsm-keys">
          <label>Ключ<input inputMode="numeric" maxLength={6} value={input} aria-invalid={!valid}
            onChange={e => setInput(e.target.value)}/></label>
          {[47, 25, 10, 48].map(k =>
            <button key={k} aria-pressed={valid && k === key} onClick={() => setInput(String(k))}>{k}</button>)}
        </div>
        <label>MemTable
          <select value={value} onChange={e => {setValue(e.target.value); setInput('47')}}>
            <option value="">Порожня</option>
            <option value="Pear">47 → Pear</option>
            <option value="DELETED">47 → DELETED</option>
          </select>
        </label>
      </div>
      <div className="lsm-columns lsm-path">
        {sources.map((title, i) => {
          const found = hit?.source === i
          const visited = i < path.length
          return <div key={title} className={!visited ? 'skipped' : found ? 'found' : ''}>
            <b>{title}</b>
            <span>{['RAM', 'Новіша', 'Старіша'][i]}</span>
            <strong>{!valid ? '—' : !visited ? 'Пропущено' : found ? hit.value ?? 'DELETED' : 'Немає'}</strong>
          </div>
        })}
      </div>
    </div>
    <figcaption className="controls" role="status">
      {path.length > 0 && <strong>{path.join(' → ')}</strong>}
      {status}
    </figcaption>
  </figure>
}

const steps = mergeSteps(older, newer)

export function Compaction() {
  const [count, setCount] = useState(0)
  const next = steps[count]
  const completed = steps.slice(0, count)
  const result = completed.map(step => step.row)
  const discarded = completed.filter(step => step.duplicate).map(step => step.row[0])
  const left = older[next?.oldPos], right = newer[next?.newPos]
  const status = !next ? 'Готово. Маємо вісім ключів. Старі значення Tea й Orange залишилися у вхідних файлах.'
    : next.duplicate ? `Обидва файли містять ${next.row[0]}. Беремо ${next.row[1]} із SSTable №2 та просуваємося в обох файлах.`
    : !left || !right ? `Один файл закінчився. Дописуємо ${next.row[0]} → ${next.row[1]}.`
    : `Порівнюємо ${left[0]} і ${right[0]}. Менший ключ ${next.row[0]} переносимо разом зі значенням ${next.row[1]}.`

  return <figure className="loglab lsm" aria-label="Злиття двох SSTable">
    <div className="logtop"><strong>Compaction</strong><button onClick={() => setCount(0)}>↺ Скинути</button></div>
    <div className="lsm-body">
      <div className="lsm-progress"><b>{next ? left && right ? 'Наступне порівняння' : 'Решта записів' : 'Злиття завершено'}</b>
        <span>Записано {count} з {steps.length}</span></div>
      <div className="lsm-columns lsm-merge">
        <FilePanel title="SSTable №1" subtitle="Старіша" rows={older}
          cursor={next?.oldPos ?? older.length} discarded={discarded}/>
        <FilePanel title="SSTable №2" subtitle="Новіша" rows={newer} cursor={next?.newPos ?? newer.length}/>
        <FilePanel title="Результат" subtitle="Нова SSTable" rows={result}
          highlight={result.at(-1)?.[0]} empty="Поки порожньо" active/>
      </div>
    </div>
    <figcaption className="controls">
      <div role="status">{status}</div>
      <div className="actions merge-actions">
        <button onClick={() => setCount(next ? count + 1 : 0)}>{next ? 'Крок →' : 'Повторити'}</button>
        <button disabled={!count} onClick={() => setCount(count - 1)}>← Назад</button>
        <button disabled={!next} onClick={() => setCount(steps.length)}>До кінця</button>
      </div>
    </figcaption>
  </figure>
}
