import { useEffect, useId, useRef, useState } from 'react'
import './append-log.css'

type Row = [number, string]
const initial: Row[] = [[10,'Apple'], [81,'Banana'], [47,'Orange'], [40,'Milk'],
  [93,'Bread'], [18,'Cheese'], [70,'Coffee'], [25,'Tea'], [56,'Water']]
const tombstone = 'DELETED'
type Action = 'find' | 'add' | 'edit' | 'delete'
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
    <g className="spindle">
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

export function AppendLog() {
  const [rows, setRows] = useState(initial)
  const [key, setKey] = useState('47')
  const [value, setValue] = useState('Potato')
  const [scan, setScan] = useState<Scan | null>(null)
  const [written, setWritten] = useState(false)
  const [error, setError] = useState('')
  const [still, setStill] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const count = scan?.count ?? 0
  const busy = !!scan && count < rows.length
  const current = written ? rows.length - 1 : count - 1
  const hit = scan?.hit ?? -1
  const last = rows[rows.length-1]

  function step() {
    setScan(s => {
      if (!s || s.count >= rows.length) return s
      return {...s, count:s.count+1, hit:rows[s.count][0] === s.key ? s.count : s.hit}
    })
  }
  useEffect(() => {
    if (!busy || scan?.paused) return
    const timer = setTimeout(step, 460)
    return () => clearTimeout(timer)
  }, [busy, scan, rows])
  useEffect(() => {
    const box = list.current
    if (!box) return
    const row = box.children[current] as HTMLElement | undefined
    if (!row) box.scrollTop = 0
    else if (row.offsetTop < box.scrollTop || row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = row.offsetTop - box.clientHeight / 2
  }, [current, rows])

  function run(action: Action) {
    if (busy) return
    if (!/^\d{1,6}$/.test(key)) return setError('Введи ключ від 0 до 999999.')
    const k = Number(key)
    const v = action === 'delete' ? tombstone : value.trim()
    if (action !== 'delete' && action !== 'find' && (!v || v.includes(',') || v === tombstone))
      return setError('Введи значення без коми. DELETED зарезервовано для видалення.')
    setError('')
    if (action === 'find') {
      setWritten(false)
      setScan({key:k, count:0, hit:-1, paused:false})
    } else {
      setScan(null)
      setRows([...rows, [k,v]])
      setWritten(true)
    }
  }

  function reset() {
    setScan(null); setRows(initial); setWritten(false); setError('')
    setKey('47'); setValue('Potato')
  }

  const match = rows[hit]?.[1]
  function message() {
    if (error) return error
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

  return <figure className={'loglab'+(still ? ' still' : '')} aria-label="Журнал без індексу">
    <div className="logtop"><strong>Журнал без індексу</strong>
      <button onClick={reset}>↺ Скинути</button></div>
    <div className="hardware">
      <div className="machine">
        <div className="disklabel">HDD <button onClick={() => setStill(!still)} aria-pressed={still}
          aria-label="Зупинити обертання диска">{still ? '▶' : 'Ⅱ'}</button></div>
        <Drive progress={Math.max(0,current)/(rows.length-1)} active={busy || written}/>
        <div className="ram"><b>RAM</b><span>Місце для індексу</span></div>
      </div>
      <div className="file">
        <div className="filename">database.txt <span>{rows.length} ряд.</span></div>
        <div className="records" ref={list} tabIndex={0} aria-label="Рядки файла">
          {rows.map(([k,v],i) =>
            <div key={i} className={[i === hit || (written && i === current) ? 'hit' : '',
              i === current && busy ? 'cursor' : '', v === tombstone ? 'deleted' : ''].join(' ')}>
              <small>{String(i+1).padStart(2,'0')}</small><span>{k},{v}</span>
            </div>)}
        </div>
      </div>
    </div>
    <div className="cost">Прочитано <b>{count} / {rows.length}</b> · Дописано <b>{written ? 1 : 0}</b></div>
    <div className="meter"><div style={{width:100*count/rows.length+'%'}}/></div>
    <div className="controls">
      <div role="status" className="notice">{message()}</div>
      <div className="fields">
        <label>Ключ<input inputMode="numeric" disabled={busy} maxLength={6} value={key} onChange={e=>{setKey(e.target.value); setError('')}}/></label>
        <label>Значення<input disabled={busy} maxLength={30} value={value} onChange={e=>{setValue(e.target.value); setError('')}}/></label>
      </div>
      <div className="actions">
        {busy && scan ? <>
          <button onClick={()=>setScan({...scan,paused:!scan.paused})}>{scan.paused?'Продовжити':'Пауза'}</button>
          <button onClick={()=>{setScan({...scan,paused:true}); step()}}>Крок →</button>
        </> : (Object.keys(labels) as Action[]).map(a=>
          <button key={a} onClick={()=>run(a)}>{labels[a]}</button>)}
      </div>
      <small>Для нового запису введи інший ключ. «Додати» й «Оновити» виконують той самий set без перевірки ключа.</small>
    </div>
  </figure>
}
