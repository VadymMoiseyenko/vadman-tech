import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Reader } from './Reader'

export function Preview() {
  const [draft, setDraft] = useState('')
  const files = useRef(new Map<string,string>()).current
  const [version, setVersion] = useState(0)
  useEffect(() => () => files.forEach(url => URL.revokeObjectURL(url)), [files])
  return <main>
    <Link className="back" to="/">← System Design</Link>
    <h2>Перегляд чернетки</h2>
    <p>Текст і вибрані файли залишаються в цій вкладці до виходу зі сторінки. Зовнішні медіа завантажуються за посиланнями.</p>
    <textarea aria-label="Markdown" placeholder="# Назва статті" rows={8} value={draft}
      onChange={e => setDraft(e.target.value)} />
    <label>Медіа для попереднього перегляду
      <input type="file" accept="image/*,video/*" multiple onChange={e => {
        const additions: string[] = []
        for (const file of e.target.files ?? []) {
          const previous = files.get(file.name)
          if (previous) URL.revokeObjectURL(previous)
          files.set(file.name, URL.createObjectURL(file))
          const path = './assets/' + encodeURIComponent(file.name).replaceAll('(', '%28').replaceAll(')', '%29')
          if (!draft.includes(path)) additions.push(file.type.startsWith('video/')
            ? '::video{src="' + path + '"}' : '![Зображення](' + path + ')')
        }
        setDraft([draft, ...additions].filter(Boolean).join('\n\n'))
        setVersion(v => v + 1)
        e.target.value = ''
      }} />
    </label>
    <details><summary>Як вставити медіа й посилання</summary>
      <pre>{[
        '![Підпис](./assets/image.gif)',
        '::video{src="./assets/demo.mp4"}',
        '::youtube{id="VIDEO_ID_11"}',
        '[Data Internals](../data-internals/)',
        '::simulation{type="sstable" key="47"}',
      ].join('\n\n')}</pre>
    </details>
    {draft && <Reader key={version} text={draft} slug="preview" files={files} />}
  </main>
}
