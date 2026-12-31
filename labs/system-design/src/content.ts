import { useEffect, useState } from 'react'

const repo = 'VadymMoiseyenko/vadman-tech'
const directory = 'labs/system-design/content'
const local = new URL(import.meta.env.BASE_URL, location.origin).href
const localContent = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const raw = 'https://raw.githubusercontent.com/' + repo + '/main/' + directory + '/'
const api = 'https://api.github.com/repos/' + repo + '/contents/' + directory + '/'
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function media(source: string, slug: string, offline: boolean) {
  if (/^https:\/\//i.test(source)) return source
  if (!/^(\.\/)?assets\//.test(source)) return undefined
  const root = (offline || localContent ? local : raw) + slug + '/'
  try {
    const url = new URL(source, root)
    return url.href.startsWith(root + 'assets/') ? url.href : undefined
  } catch { return undefined }
}

type Result<T> = { path: string, value?: T, offline?: boolean, error?: boolean }

export function useContent<T>(path: string, parse: (text: string) => T) {
  const [result, setResult] = useState<Result<T>>({path})
  useEffect(() => {
    const controller = new AbortController()
    const sources = localContent ? [local] : [api, raw, local]
    async function read() {
      for (const root of sources) {
        try {
          const response = await fetch(root + path + (root === api ? '?ref=main' : ''), {
            cache: 'no-store',
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
            headers: root === api ? {Accept: 'application/vnd.github.raw+json'} : {},
          })
          if (response.status === 404 && root === api) break
          if (!response.ok || response.headers.get('content-type')?.includes('text/html')) continue
          const value = parse(await response.text())
          if (!controller.signal.aborted) setResult({path, value, offline: root === local && !localContent})
          return
        } catch {
          if (controller.signal.aborted) return
        }
      }
      if (!controller.signal.aborted) setResult({path, error: true})
    }
    void read()
    return () => controller.abort()
  }, [path, parse])
  return result.path === path ? result : {path} as Result<T>
}
