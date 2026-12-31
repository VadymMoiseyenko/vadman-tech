import { useEffect, useId, useRef, useState } from 'react'
import './append-log.css'

import { initial, type Row } from './records'
const tombstone = 'DELETED'
type Action = 'find' | 'add' | 'edit' | 'delete'
const recordMs = 460
type Scan = { key: number, count: number, hit: number, paused: boolean }
const labels = {find: 'Знайти', add: 'Додати', edit: 'Оновити', delete: 'Видалити'} as const

function Drive({progress, active}: {progress: number, active: boolean}) {
  const id = useId()
  return <svg className="drive" viewBox="0 0 240 172" role="img" aria-label="HDD з обертовою пластиною і рухомою головкою">
    <defs>
      <linearGradient id={id} x2="0.85" y2="1">
        <stop stopColor="#f4faf8"/><stop offset=".26" stopColor="#7c919c"/>
        <stop offset=".51" stopColor="#e4edeb"/><stop offset=".73" stopColor="#61717e"/>
        <stop offset="1" stopColor="#bbcdd1"/>
      </linearGradient>
    </defs>
    <rect x="3" y="3" width="234" height="166" rx="14" fill="#394951" stroke="#71878c"/>
    <rect x="10" y="10" width="220" height="152" rx="10" fill="#101c23" stroke="#17272e" strokeWidth="5"/>
    {[14,226].flatMap(x => [14,158].map(y =>
      <circle key={x+'-'+y} cx={x} cy={y} r="3" fill="#91a2a4" stroke="#1b2c33"/>))}
    <circle cx="92" cy="86" r="73" fill={'url(#'+id+')'} stroke="#a9bfca"/>
    <g className="spindle" style={{animationPlayState:active ? 'running' : 'paused'}}>
      {[0, 180].map(angle => <path key={angle} d="M92 86 L65 20 Q86 11 109 17 Z"
        transform={'rotate('+angle+' 92 86)'} fill="#fff" opacity=".36"/>)}
      {Array.from({length: 16}, (_,i) => <circle key={i} cx="92" cy="86" r={23+i*3}
        fill="none" stroke="#1d3740" opacity=".26" strokeWidth=".8"/>)}
      <circle cx="92" cy="86" r="20" fill="#26353d" stroke="#c7d4da" strokeWidth="3"/>
      <circle cx="92" cy="86" r="10" fill={'url(#'+id+')'}/>
      {[0,90,180,270].map(a => <circle key={a} cx="92" cy="71" r="2" fill="#acbec6" transform={'rotate('+a+' 92 86)'}/>)}
    </g>
    <g style={{transformOrigin:'197px 125px',transform:'rotate('+(progress*29-12)+'deg)',transition:'transform .25s'}}>
      <path d="M209 117 L136 72 L127 75 L186 137 Z" fill={'url(#'+id+')'} stroke="#26353d"/>
      <path d="M185 114 L151 87 L190 109 Z" fill="#30414a"/>
      <circle cx="130" cy="74" r="5" fill={active ? '#36ffb0' : '#24414a'} stroke="#0a5348"/>
    </g>
    <circle cx="197" cy="125" r="17" fill={'url(#'+id+')'} stroke="#15272b" strokeWidth="3"/>
    <circle cx="197" cy="125" r="8" fill="#192b34"/>
    <rect x="188" y="26" width="24" height="5" rx="2" fill={active ? '#68ffc5' : '#3f675d'}/>
  </svg>
}

const encoder = new TextEncoder()
function appendIndex(previous: {size: number, offsets: number[], index: Map<number, number>, positions: Map<number, number>}, [key,value]: Row) {
  const {size, offsets} = previous
  const index = new Map(previous.index)
  if (value === tombstone) index.delete(key)
  else index.set(key, size)
  return {
    size: size + encoder.encode(key + ',' + value + '\n').length,
    offsets: [...offsets, size],
    index,
    positions: new Map(previous.positions).set(size, offsets.length),
  }
}

const seed = initial.reduce(appendIndex, {
  size: 0, offsets: [] as number[], index: new Map<number, number>(), positions: new Map<number, number>(),
})

export function AppendLog({indexed = false}: {indexed?: boolean}) {
  const [file, setFile] = useState(seed)
  const mapList = useRef<HTMLDivElement>(null)
  const [rows, setRows] = useState(initial)
  const [key, setKey] = useState('47')
  const [value, setValue] = useState('Potato')
  const [scan, setScan] = useState<Scan | null>(null)
  const [written, setWritten] = useState(false)
  const [error, setError] = useState('')
  const [pulse, setPulse] = useState<'Запис' | 'Читання' | null>(null)
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(pulseTimer.current), [])

  function flashDisk(operation: typeof pulse) {
    clearTimeout(pulseTimer.current)
    setPulse(operation)
    if (operation) pulseTimer.current = setTimeout(() => setPulse(null), recordMs)
  }
  const list = useRef<HTMLDivElement>(null)
  const count = scan?.count ?? 0
  const selected = written ? rows[rows.length-1][0] : scan?.key
  const offset = indexed && selected !== undefined ? file.index.get(selected) : undefined
  const busy = !!scan && count < (indexed ? Number(offset !== undefined) : rows.length)
  const current = written ? rows.length - 1 : indexed ? scan?.hit ?? -1 : count - 1
  const activity = busy && !scan?.paused ? 'Читання' : pulse
  const head = busy ? (indexed ? file.positions.get(offset!)! : count) : Math.max(0, current)
  const hit = scan?.hit ?? -1
  const last = rows[rows.length-1]

  function step() {
    setScan(s => {
      if (!s || s.count >= rows.length) return s
      if (indexed && offset !== undefined) return {...s, count:1, hit:file.positions.get(offset)!}
      return {...s, count:s.count+1, hit:rows[s.count][0] === s.key ? s.count : s.hit}
    })
  }
  useEffect(() => {
    if (!busy || scan?.paused) return
    const timer = setTimeout(step, recordMs)
    return () => clearTimeout(timer)
  }, [busy, scan, rows, indexed, offset, file])
  useEffect(() => {
    const map = mapList.current
    if (map) {
      const entry = map.querySelector<HTMLElement>('.hit')
      map.scrollTop = entry ? entry.offsetTop - map.clientHeight / 2 : 0
    }
    const box = list.current
    if (!box) return
    const row = box.children[current] as HTMLElement | undefined
    if (!row) box.scrollTop = 0
    else if (row.offsetTop < box.scrollTop || row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = row.offsetTop - box.clientHeight / 2
  }, [current, rows, selected])

  function run(action: Action) {
    if (busy) return
    if (!/^\d{1,6}$/.test(key)) return setError('Введи ключ від 0 до 999999.')
    const k = Number(key)
    const v = action === 'delete' ? tombstone : value.trim()
    if (action !== 'delete' && action !== 'find' && (!v || v.includes(',') || v === tombstone))
      return setError('Введи значення без коми. DELETED зарезервовано для видалення.')
    setError('')
    flashDisk(action === 'find' ? null : 'Запис')
    if (action === 'find') {
      setWritten(false)
      setScan({key:k, count:0, hit:-1, paused:false})
    } else {
      setScan(null)
      if (indexed) setFile(appendIndex(file, [k,v]))
      setRows([...rows, [k,v]])
      setWritten(true)
    }
  }

  function reset() {
    flashDisk(null)
    setScan(null); setRows(initial); setFile(seed); setWritten(false); setError('')
    setKey('47'); setValue('Potato')
  }

  const match = rows[hit]?.[1]
  function message() {
    if (error) return error
    if (indexed && written) return last[1] === tombstone
      ? 'Дописано '+last[0]+',DELETED. Ключ прибрано з Map.'
      : 'Дописано '+last.join(',')+'. Тепер index.get('+last[0]+') → '+offset+'.'
    if (indexed && scan) {
      if (offset === undefined) return 'Ключа '+scan.key+' немає в Map. Файл не читаємо.'
      if (busy) return 'index.get('+scan.key+') → '+offset+'. Переходимо на цю позицію у файлі…'
      return 'db.get('+scan.key+') → '+match+'. Прочитано лише рядок №'+(hit+1)+' зі зміщення '+offset+' Б.'
    }
    if (written) return last[1] === tombstone
      ? 'Дописано '+last[0]+',DELETED. Старі рядки залишились на диску.'
      : 'Дописано '+last.join(',')+'. Жодного попереднього рядка не прочитано.'
    if (!scan) return 'Натисни «Знайти», щоб простежити пошук ключа '+key+'.'
    if (busy) return hit < 0 ? 'Шукаємо ключ '+scan.key+' від початку файла…'
      : 'Збіг у рядку '+(hit+1)+' — '+match+'. Далі може бути новіша версія.'
    if (hit < 0) return 'Ключа '+scan.key+' немає. Перевірено весь файл.'
    if (match === tombstone) return 'Ключ '+scan.key+' видалено. Останній збіг — позначка DELETED.'
    return 'db.get('+scan.key+') → '+match+'. Останній збіг у рядку '+(hit+1)+'.'
  }

  const title = indexed ? 'Журнал із Hash Index' : 'Журнал без індексу'
  return <figure className="loglab" aria-label={title}>
    <div className="logtop"><strong>{title}</strong>
      <button onClick={reset}>↺ Скинути</button></div>
    <div className={indexed ? 'hardware indexed' : 'hardware'}>
      <div className="machine">
        <div className="disklabel">HDD
          <span className={activity ? 'active' : ''}>{activity ?? (busy ? 'Пауза' : 'Спокій')}</span>
        </div>
        <Drive progress={head/(rows.length-1)} active={!!activity}/>
        {indexed ? <div className="lookup">
          <b>index.get({selected ?? key})</b>
          <span>{selected === undefined ? 'Ключ → байт' : offset === undefined ? 'Ключ відсутній' : '→ '+offset+' Б'}</span>
        </div> : <div className="ram"><b>RAM</b><span>Місце для індексу</span></div>}
      </div>
      {indexed && <div className="file memory">
        <div className="filename">RAM · Map</div>
        <div className="records" ref={mapList} tabIndex={0} aria-label="Індекс за ключем у байтах">
          {Array.from(file.index, ([k,pos]) =>
            <div key={k} className={selected === k ? 'hit' : ''}>
              <span>{k}</span><small>→</small><b>{pos}</b>
            </div>)}
        </div>
      </div>}
      <div className="file">
        <div className="filename">database.txt <span>{indexed ? file.size+' Б' : rows.length+' ряд.'}</span></div>
        <div className="records" ref={list} tabIndex={0} aria-label="Рядки файла">
          {rows.map(([k,v],i) =>
            <div key={i} className={[i === hit || (written && i === current) ? 'hit' : '',
              i === current && busy ? 'cursor' : '', v === tombstone ? 'deleted' : ''].join(' ')}>
              <small>{indexed ? file.offsets[i] : String(i+1).padStart(2,'0')}</small><span>{k},{v}</span>
            </div>)}
        </div>
      </div>
    </div>
    {indexed ? <div className="comparison">
      <div>Прочитано рядків {scan && !busy && <strong>Пропущено {rows.length-count} з {rows.length}</strong>}</div>
      {['Без індексу','З індексом'].map((label,i) => {
        const reads = i ? count : rows.length
        return <div key={label}>{label}<div className="meter">
          <div style={{width:scan ? 100*reads/rows.length+'%' : '0%'}}/>
        </div><b>{scan && !(i && busy) ? reads : '—'}</b></div>
      })}
    </div> : <>
    <div className="cost">Прочитано <b>{count} / {rows.length}</b> · Дописано <b>{written ? 1 : 0}</b></div>
    <div className="meter"><div style={{width:100*count/rows.length+'%'}}/></div>
    </>}
    <div className="controls">
      <div role="status" className="notice">{message()}</div>
      <div className="fields">
        <label>Ключ<input inputMode="numeric" disabled={busy} maxLength={6} value={key} onChange={e=>{setKey(e.target.value); setError('')}}/></label>
        <label>Значення<input disabled={busy} maxLength={30} value={value} onChange={e=>{setValue(e.target.value); setError('')}}/></label>
      </div>
      <div className="actions">
        {busy && scan ? <>
          <button onClick={()=>{flashDisk(null); setScan({...scan,paused:!scan.paused})}}>{scan.paused?'Продовжити':'Пауза'}</button>
          <button onClick={()=>{flashDisk('Читання'); setScan({...scan,paused:true}); step()}}>Крок →</button>
        </> : (Object.keys(labels) as Action[]).map(a=>
          <button key={a} onClick={()=>run(a)}>{labels[a]}</button>)}
      </div>
      <small>Для нового запису введи інший ключ. «Додати» й «Оновити» виконують той самий set без перевірки ключа.</small>
    </div>
  </figure>
}
