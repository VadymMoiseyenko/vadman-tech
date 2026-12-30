import { AppendLog } from './AppendLog'
import { useState } from 'react'
import Markdown from 'react-markdown'
import directives from 'remark-directive'
import gfm from 'remark-gfm'
import type { Root } from 'mdast'
import { Link } from 'react-router'
import { media } from './content'

function embeds() {
  return (tree: Root) => {
    for (const node of tree.children) {
      if (node.type !== 'leafDirective') continue
      const {id, src, type, key, indexed} = node.attributes ?? {}
      node.data = {
        hName: 'figure',
        hProperties: {kind: node.name, source: id || src || '', variant: type, initial: key, indexed},
      }
    }
  }
}

function Blocks({initial, indexed}: {initial: string, indexed: boolean}) {
  const [key, setKey] = useState(Math.min(69, Math.max(38, Math.round(Number(initial)) || 47)))
  const starts = [38, 46, 60]
  const target = starts.filter(n => n <= key).length - 1
  return <figure>
    <label>Шукаємо ключ <strong>{key}</strong>
      <input type="range" min="38" max="69" value={key} onChange={e => setKey(e.target.valueAsNumber)} />
    </label>
    <div className="blocks">{starts.map((start, i) =>
      <span key={start} className={(indexed ? i === target : i <= target) ? 'read' : ''}>
        {start}–{(starts[i + 1] ?? 70) - 1}
      </span>)}</div>
    <figcaption>{indexed ? 'За індексом' : 'Послідовно'} · Блоків до перевірки включно з цільовим — {indexed ? 1 : target + 1}</figcaption>
  </figure>
}

type Props = {text: string, slug: string, offline?: boolean, files?: Map<string,string>}
export function Reader({text, slug, offline = false, files}: Props) {
  function resolve(path: string) {
    if (files && !/^https:\/\//i.test(path)) {
      try { return files.get(decodeURIComponent(path.replace(/^(\.\/)?assets\//, ''))) }
      catch { return undefined }
    }
    return media(path, slug, offline)
  }
  const title = text.match(/^#\s+(.+)$/m)?.[1] || 'System Design'
  return <article>
    <title>{title + ' · vadman-tech'}</title>
    <Markdown skipHtml remarkPlugins={[gfm, directives, embeds]} components={{
      a({href = '', children}) {
        const internal = href.match(/^\.\.\/([a-z0-9-]+)(?:\/(?:index\.md)?)?$/)
        if (internal) return <Link to={'/system-design/' + internal[1]}>{children}</Link>
        if (/^(https?:\/\/|mailto:)/i.test(href)) return <a href={href}>{children}</a>
        return <span>{children}</span>
      },
      img({src, alt, title}) {
        const url = typeof src === 'string' && resolve(src)
        return url ? <img loading="lazy" src={url} alt={alt ?? ''} title={title} />
          : <em>Зображення недоступне — {alt}</em>
      },
      table({children}) { return <div className="scroll"><table>{children}</table></div> },
      figure({node}) {
        const props = node?.properties ?? {}
        const source = String(props.source ?? '')
        if (props.kind === 'youtube' && /^[\w-]{11}$/.test(source)) {
          return <iframe loading="lazy" title="Відео YouTube" allowFullScreen
            src={'https://www.youtube-nocookie.com/embed/' + source} />
        }
        if (props.kind === 'video') {
          const url = resolve(source)
          if (url) return <video controls playsInline preload="metadata" src={url} />
        }
        if (props.kind === 'simulation' && props.variant === 'append-log') return <AppendLog />
        if (props.kind === 'simulation' && props.variant === 'sstable') {
          return <Blocks key={String(props.initial)} initial={String(props.initial)} indexed={props.indexed !== 'false'} />
        }
        return <p role="alert">Перевірте тип блоку та його параметри або додайте файл.</p>
      },
    }}>{text}</Markdown>
  </article>
}
