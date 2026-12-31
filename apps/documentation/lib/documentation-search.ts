import { routeLocale } from './locales.ts'
import { nanoclVersion, productRoot } from './documentation-routes.ts'

export type SearchHit = { title: string; url: string; excerpt: string; heading?: string }
type Fragment = { url: string; title: string; plain_excerpt: string }
type Result = {
  id: string
  data(): Promise<{ url: string; meta: { title: string }; plain_excerpt: string; sub_results: Fragment[] }>
}
type Pagefind = {
  options(settings: { baseUrl: string }): Promise<void>
  search(term: string, options?: { filters: Record<string, string> }): Promise<{ results: Result[] }>
}

const pageSize = 24
let index: Promise<Pagefind> | undefined

async function loadIndex() {
  const path = '/_pagefind/pagefind.js'
  const pagefind: Pagefind = await import(/* webpackIgnore: true */ path)
  await pagefind.options({ baseUrl: '/' })
  return pagefind
}

// Preserve Pagefind's relative ranking within each group. Reserve space for
// other products even when a term is very common in the current manual.
export function prioritize<T>(local: T[], global: T[], key: (value: T) => string) {
  const seen = new Set(local.map(key))
  const others = global.filter(result => !seen.has(key(result)))
  const count = Math.min(local.length, pageSize - Math.min(6, others.length))
  return [...local.slice(0, count), ...others].slice(0, pageSize)
}

export function searchScope(path: string) {
  const product = productRoot(path)
  return product ? { product, edition: nanoclVersion(path)?.id ?? 'current' } : undefined
}

function clean(text: string) {
  return text.replace(/&(amp|quot|lt|gt|#39);/g, (_, key: string) =>
    ({ amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'" })[key]!)
}

// Pagefind can include both an indexed service label and its visible heading.
// The result already displays those above the excerpt.
export function searchHit(title: string, url: string, text: string, heading?: string): SearchHit {
  let excerpt = clean(text).trim()
  for (const prefix of [title, heading]) {
    if (!prefix || !excerpt.startsWith(prefix)) continue
    const rest = excerpt.slice(prefix.length)
    if (/^(?:$|[\s.。])/.test(rest)) excerpt = rest.replace(/^[.。]?\s*/, '')
  }
  return { title, url, excerpt, heading: heading !== title ? heading : undefined }
}

export async function searchDocumentation(term: string, path: string, developmentPages?: SearchHit[]) {
  const filters = searchScope(path)
  const query = term.trim().toLowerCase().replace(/\s+/g, ' ')
  const exact = (title: string) => title.toLowerCase() === query
  // Stemming can rank "nanocl state status" ahead of "nanocl stats". Prefer
  // the exact title within each group, retaining the order of other results.
  function rank(hits: SearchHit[]) {
    hits.sort((a, b) => Number(exact(b.title)) - Number(exact(a.title)))
    const local = filters ? hits.filter(hit => {
      const scope = searchScope(routeLocale(hit.url.split('#')[0]).path)
      return scope?.product === filters.product && scope.edition === filters.edition
    }) : []
    return prioritize(local, hits, page => page.url)
  }

  // Pagefind indexes the exported HTML. Before export, support title and
  // description lookups in the current language without a stale production index.
  if (developmentPages) {
    const words = query.split(' ')
    return rank(developmentPages.filter(page => {
      const fields = (page.title + ' ' + page.excerpt).toLowerCase()
      return words.every(word => fields.includes(word))
    }))
  }

  index ??= loadIndex().catch(error => { index = undefined; throw error })
  const client = await index
  const [all, nearby] = await Promise.all([
    client.search(term), filters ? client.search(term, { filters }) : undefined
  ])
  // Apply the budget before fetching indexed pages. Titles are only available
  // after loading the details of a result.
  const results = prioritize(nearby?.results ?? [], all.results, result => result.id)
  const hits = await Promise.all(results.map(async result => {
    const page = await result.data()
    const title = clean(page.meta.title || page.sub_results[0]?.title || page.url)
    const section = exact(title) ? undefined : page.sub_results[0]
    const url = (section?.url || page.url).replace(/\.html(?=#|$)/, '')
    return searchHit(title, url, section?.plain_excerpt || page.plain_excerpt || '', section?.title && clean(section.title))
  }))
  return rank(hits)
}
