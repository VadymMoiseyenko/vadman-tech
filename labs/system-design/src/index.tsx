import { Link, useParams } from 'react-router'
import { slugPattern, useContent } from './content'
import { Reader } from './Reader'
export { Preview } from './Preview'

type Entry = {slug: string, title: string, description: string}
function catalog(text: string): Entry[] {
  const list = JSON.parse(text)
  if (!Array.isArray(list) || !list.every(item => typeof item?.slug === 'string' &&
    slugPattern.test(item.slug) && typeof item.title === 'string' &&
    typeof item.description === 'string')) throw new Error('Invalid catalog')
  return list
}

function Status({error, offline, value}: {error?: boolean, offline?: boolean, value?: unknown}) {
  if (error) return <p role="alert">Матеріал недоступний. <button onClick={() => location.reload()}>Спробувати ще раз</button></p>
  if (offline) return <p role="status">Показано копію з останньої збірки. Нові зміни можуть бути недоступні.</p>
  return value == null ? <p role="status">Завантаження…</p> : null
}

export function SystemDesign() {
  const list = useContent('articles.json', catalog)
  return <main>
    <h1>System Design</h1>
    <Status {...list} />
    {list.value?.map(({slug, title, description}, i) =>
      <Link key={slug} className="entry" to={'/system-design/' + slug}>
        <span className="label">{String(i + 1).padStart(2, '0')}</span>
        <div><h2>{title}</h2><p>{description}</p></div>
        <span aria-hidden="true">→</span>
      </Link>)}
    <p><Link className="back" to="/preview">Переглянути чернетку →</Link></p>
  </main>
}

function Page({slug}: {slug: string}) {
  const page = useContent(slug + '/index.md', String)
  return <>
    <Status {...page} />
    {page.value && <Reader slug={slug} text={page.value} offline={page.offline} />}
  </>
}

export function Article() {
  const {slug = ''} = useParams()
  return <main>
    <Link className="back" to="/">← System Design</Link>
    {slugPattern.test(slug) ? <Page slug={slug} /> : <p>Статтю не знайдено.</p>}
  </main>
}
