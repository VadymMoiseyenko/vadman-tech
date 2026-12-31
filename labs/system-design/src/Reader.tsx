import { IndexSize, RangeScan } from './IndexLimits'
import { AppendLog } from './AppendLog'
import { SSTable } from './SSTable'
import { MemTable, LatestRead, Compaction } from './LSMTree'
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
      const {id, src, type, key, sorted, indexed} = node.attributes ?? {}
      node.data = {
        hName: 'figure',
        hProperties: {kind: node.name, source: id || src || '', variant: type, initial: key, sorted: sorted ?? indexed},
      }
    }
  }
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
        if (props.kind === 'simulation') {
          switch (props.variant) {
            case 'append-log': return <AppendLog />
            case 'hash-index': return <AppendLog indexed />
            case 'index-size': return <IndexSize />
            case 'range-scan': return <RangeScan />
            case 'sstable': return <SSTable initialKey={String(props.initial ?? '47')} sorted={props.sorted !== 'false'} />
            case 'memtable': return <MemTable />
            case 'lsm-read': return <LatestRead />
            case 'compaction': return <Compaction />
          }
        }
        return <p role="alert">Перевірте тип блоку та його параметри або додайте файл.</p>
      },
    }}>{text}</Markdown>
  </article>
}
