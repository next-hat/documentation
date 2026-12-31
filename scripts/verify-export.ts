import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { contentPages, walk } from './files.ts'
import { blogRedirects } from '../apps/documentation/scripts/blog-redirects.ts'
import { locales, localePath, routeLocale, ogLocales } from '../apps/documentation/lib/locales.ts'
import { daemonVersions, nanoclMajorVersion } from '../apps/documentation/lib/vars.ts'
import { apiRoute } from '../apps/documentation/lib/documentation-routes.ts'
import { searchScope } from '../apps/documentation/lib/documentation-search.ts'
import { recipeFiles, recipeDownload, statefile } from '../apps/documentation/lib/statefiles.ts'
import { apiSearchLabels } from '../apps/documentation/lib/redoc-labels.ts'

const repository = resolve(import.meta.dirname, '..')
const output = resolve(process.argv[2] ?? join(repository, 'apps/documentation/out'))
if (!existsSync(output)) {
  console.error('Build the documentation before verifying its static export (apps/documentation/out is missing).')
  process.exit(1)
}
const files = walk(output)
const htmlFiles = files.filter(path => path.endsWith('.html'))
const origin = 'https://docs.next-hat.com'
const decodeEntities = (text: string) => text.replace(/&(?:amp|quot|apos|lt|gt|#39|#\d+|#x[\da-f]+);/gi, entity => {
  const fixed: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&lt;': '<', '&gt;': '>' }
  return fixed[entity] || String.fromCodePoint(entity[2]?.toLowerCase() === 'x' ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10))
})
const stripTags = (html: string) => decodeEntities(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
const attributes = (tag: string) => Object.fromEntries([...tag.matchAll(/\b([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g)].map(match => [match[1], decodeEntities(match[2] ?? match[3])]))
const routeForFile = (path: string) => {
  const route = '/' + relative(output, path).replace(/\.html$/, '')
  return route.replace(/\/index$/, '') || '/'
}
const records = new Map(htmlFiles.map(path => {
  const html = readFileSync(path, 'utf8')
  const ids = new Set([...html.matchAll(/\bid=(?:"([^"]*)"|'([^']*)')/g)].map(match => decodeEntities(match[1] ?? match[2])))
  return [path, { html, ids, route: routeForFile(path) }]
}))
const failures: string[] = []
for (const [example, filename] of recipeFiles) {
  const file = join(output, recipeDownload(filename))
  if (!existsSync(file) || readFileSync(file, 'utf8') !== statefile(example, join(repository, 'apps/documentation'))) {
    failures.push(`Recipe download missing or out of date: ${filename}`)
  }
}
const nonIndexableRoutes = new Set(['/404', '/_not-found', ...locales.map(locale => localePath('/search', locale))])
const indexableRecords = [...records.values()].filter(record => !nonIndexableRoutes.has(record.route))
const documents = contentPages(join(repository, 'apps/documentation/content'))
const sourceModified = new Map(documents.flatMap(({ path, route }) => {
  const source = readFileSync(path, 'utf8').match(/^---\r?\n(.*?)\r?\n---\r?\n/s)?.[1] || ''
  const timestamp = source.match(/^timestamp:\s*(\d+)\s*$/m)?.[1]
  if (!timestamp) return []
  return [[route, new Date(Number(timestamp)).toISOString()]]
}))
const resolveExport = (pathname: string) => {
  let decoded
  try { decoded = decodeURIComponent(pathname) } catch { return null }
  if (decoded.includes('\0') || decoded.split('/').includes('..')) return null
  const base = join(output, decoded)
  return [base + '.html', join(base, 'index.html'), base].find(path => existsSync(path) && statSync(path).isFile()) || null
}
for (const source of blogRedirects.keys()) {
  if (resolveExport(source)) failures.push(`${source}: duplicate blog content in documentation export`)
}
const platformScreenshots = {
  '/platform': ['overview'],
  '/platform/organizations': ['overview', 'invite'],
  '/platform/monitoring': ['register', 'machines'],
  '/platform/monitoring-agent': ['agent-native', 'agent-docker'],
  '/platform/alerts': ['rules', 'incidents', 'notifications'],
  '/platform/domains': ['edge'],
  '/platform/vpn': ['vpn'],
  '/platform/registry': ['credentials', 'manifest'],
  '/platform/workstations': ['workstations'],
  '/platform/troubleshooting': ['agent-offline', 'telemetry-unavailable']
}
const serviceRoutes = Object.keys(platformScreenshots).filter(path => path !== '/platform')
const recipeRoutes = ['postgresql', 'redis', 'nodejs', 'frontend-backend'].map(name => '/open-source/nanocl/recipes/' + name)
const requiredRoutes = new Set(documents.map(page => page.route))
for (const locale of locales) {
  requiredRoutes.add(localePath('/search', locale))
  for (const version of daemonVersions) requiredRoutes.add(localePath(apiRoute(version), locale))
}
for (const route of requiredRoutes) if (!resolveExport(route)) failures.push(`Missing exported route: ${route}`)

let checkedLinks = 0
let checkedFragments = 0
for (const [path, { html, route }] of records) {
  const visible = html.replace(/(<script\b[^>]*>).*?<\/script>/gs, '$1</script>')
  for (const tag of visible.matchAll(/<(?:a|link|script|img|iframe|source|video|audio|use)\b[^>]*>/g)) {
    const attrs = attributes(tag[0])
    const references = [attrs.href, attrs.src, attrs.poster]
    if (attrs.srcset) references.push(...attrs.srcset.split(',').map(candidate => candidate.trim().split(/\s+/)[0]))
    for (const reference of references.filter(Boolean)) {
      let url
      try { url = new URL(reference, origin + route) } catch {
        failures.push(`${route}: invalid URL ${reference}`)
        continue
      }
      if (url.origin !== origin || !/^https?:$/.test(url.protocol)) continue
      const target = resolveExport(url.pathname)
      checkedLinks++
      if (!target) {
        failures.push(`${route}: missing local target ${reference}`)
        continue
      }
      if (url.hash && records.has(target)) {
        let fragment
        try { fragment = decodeURIComponent(url.hash.slice(1)) } catch {
          failures.push(`${route}: invalid fragment ${reference}`)
          continue
        }
        if (fragment.startsWith(':~:text=')) continue
        checkedFragments++
        if (!records.get(target)?.ids.has(fragment)) failures.push(`${route}: missing fragment ${reference}`)
      }
    }
  }
  if (/vundefined|\/undefined(?:[\s"<]|$)|\$NANOCL_VERSION|\$NCPROXY_VERSION|\$NCDNS_VERSION/.test(stripTags(visible))) failures.push(`${route}: unresolved documentation version interpolation`)
}

// References must be present in the static export, including when JavaScript is disabled.
const apiMethods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'])
type DaemonSpec = {
  paths: Record<string, Record<string, { operationId: string }>>
  components: { schemas: Record<string, { properties?: Record<string, unknown> }> }
}
const daemonSpecs = new Map<string, DaemonSpec>(daemonVersions.map(version => {
  return [version, parseYaml(readFileSync(join(repository, 'apps/documentation/public/specs/nanocld', `${version}.yaml`), 'utf8'))]
}))
const renderedReference = (record: { html: string }) => record.html.replace(/<(script|style)\b[^>]*>.*?<\/\1>/gs, '')
// Redoc 3 uses the same extracted stylesheets as the rest of the site.
const apiStylesheets = new Set(files.filter(file => {
  if (!file.endsWith('.css')) return false
  const css = readFileSync(file, 'utf8')
  return ['.redoc-documentation', '.api-fields', '.api-search'].every(selector => css.includes(selector))
}))
const hasRedocStyles = (html: string) => [...html.matchAll(/<link\b[^>]*>/g)].some(match => {
  const { rel, href } = attributes(match[0])
  if (rel !== 'stylesheet' || !href) return false
  const file = resolveExport(new URL(href, origin).pathname)
  return file && apiStylesheets.has(file)
})
let checkedRedocOperations = 0
let checkedSchemaLinks = 0
let checkedRedocSchemas = 0
for (const locale of locales) for (const [version, spec] of daemonSpecs) {
  const route = localePath(apiRoute(version), locale)
  const record = records.get(resolveExport(route) ?? '')
  if (!record) continue
  const expected = new Set(Object.values(spec.paths).flatMap(path => Object.entries(path)
    .filter(([method]) => apiMethods.has(method)).map(([, operation]) => operation.operationId)))
  const rendered = new Set([...record.ids].filter(id => id.startsWith('operation/')).map(id => id.slice('operation/'.length)))
  for (const operation of expected) {
    checkedRedocOperations++
    if (!rendered.has(operation)) failures.push(`${route}: operation ${operation} missing from server-rendered Redoc`)
  }
  for (const operation of rendered) if (!expected.has(operation)) failures.push(`${route}: unexpected operation ${operation}, possibly rendered from another version`)
  for (const name of Object.keys(spec.components.schemas)) {
    checkedSchemaLinks++
    if (!record.ids.has(`schema/${name}`)) failures.push(`${route}: missing schema anchor ${name}`)
  }
  if (!hasRedocStyles(record.html)) failures.push(`${route}: missing Redoc stylesheet`)
  const html = renderedReference(record)
  const viewer = [...html.matchAll(/<[^>]+\bdata-redoc-version=[^>]+>/g)]
    .map(match => attributes(match[0])).find(attrs => attrs['data-redoc-version'] === version)
  if (!viewer) failures.push(`${route}: missing the matching Redoc version in exported HTML`)
  const hasApiSearch = [...html.matchAll(/<input\b[^>]*>/g)].map(match => attributes(match[0]))
    .some(attrs => attrs.role === 'combobox' && attrs['aria-label'] === apiSearchLabels[locale].placeholder)
  if (!hasApiSearch) failures.push(`${route}: missing localized API search`)
}
const inlineSchemas = [
  ['/open-source/nanocl/references/statefile', 'Statefile'],
  ['/open-source/nanocl/references/objects/cargo', 'CargoSpec'],
  ['/open-source/nanocl/references/objects/job', 'JobPartial'],
  ['/open-source/nanocl/references/objects/resource', 'ResourceProxyRule'],
  ['/open-source/nanocl/references/objects/resource', 'ResourceDnsRule'],
  ['/open-source/nanocl/references/objects/secret', 'ProxySslConfig'],
  ['/open-source/nanocl/references/objects/virtual-machine', 'VmSpecPartial']
]
for (const locale of locales) for (const [originalRoute, name] of inlineSchemas) {
  const route = localePath(originalRoute, locale)
  const record = records.get(resolveExport(route) ?? '')
  if (!record) continue
  const visible = renderedReference(record)
  const wrappers = [...visible.matchAll(/<[^>]+\bdata-redoc-schema=[^>]+>/g)].map(match => attributes(match[0]))
  const wrapper = wrappers.find(attrs => attrs['data-redoc-schema'] === `#/components/schemas/${name}`)
  checkedRedocSchemas++
  if (!wrapper || wrapper['data-redoc-example'] !== 'false') failures.push(`${route}: missing original embedded Redoc schema ${name} with examples disabled`)
  if (!hasRedocStyles(record.html)) failures.push(`${route}: missing server-rendered Redoc schema styles`)
  const text = stripTags(visible)
  for (const property of Object.keys(daemonSpecs.get(nanoclMajorVersion)!.components.schemas[name].properties || {})) {
    if (!text.includes(property)) failures.push(`${route}: ${name}.${property} missing from exported schema reference`)
  }
}

const checkedCards = new Set<string>()
let checkedStructuredPages = 0
const descriptions = new Map<string, string>()
const pageTitles = new Map<string, string>()
const absoluteUrl = (value: string | undefined) => {
  if (!value) return null
  try { return /^https?:$/.test(new URL(value).protocol) ? new URL(value) : null } catch { return null }
}
const validDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T.+)?$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value.slice(0, 10)
type SchemaLink = string | { '@id'?: string; url?: string; contentUrl?: string }
type SchemaNode = {
  '@type'?: string | string[]
  '@id'?: string
  '@context'?: string
  '@graph'?: SchemaNode[]
  url?: string
  name?: string
  logo?: SchemaLink
  image?: SchemaLink | SchemaLink[]
  inLanguage?: string
  headline?: string
  description?: string
  mainEntityOfPage?: SchemaLink
  isPartOf?: SchemaLink
  breadcrumb?: SchemaNode
  itemListElement?: { item?: SchemaLink; position?: number; name?: string }[]
}
const schemaTypes = (node?: SchemaNode) => [node?.['@type'] ?? ''].flat()
const schemaUrl = (value?: SchemaLink) => typeof value === 'string' ? value : value?.['@id'] || value?.url
const schemaNodes = (value?: SchemaNode | SchemaNode[]): SchemaNode[] => Array.isArray(value) ? value.flatMap(schemaNodes) : value && typeof value === 'object' ? [value, ...schemaNodes(value['@graph'])] : []
const checkMetadataAsset = (route: string, reference?: string) => {
  const url = absoluteUrl(reference)
  if (url?.origin === origin && !resolveExport(url.pathname)) failures.push(`${route}: missing metadata asset ${reference}`)
}
for (const { html, route } of records.values()) {
  const { locale, path: originalRoute } = routeLocale(route)
  const visible = html.replace(/<script\b[^>]*>.*?<\/script>/gs, '')
  const language = attributes(visible.match(/<html\b[^>]*>/)?.[0] || '').lang
  if (language !== locale) failures.push(`${route}: html language must be ${locale}, found ${language || '(missing)'}`)
  const metas = [...visible.matchAll(/<meta\b[^>]*>/g)].map(match => attributes(match[0]))
  const metaValues = (key: string) => metas.filter(attrs => (attrs.name || attrs.property)?.toLowerCase() === key).map(attrs => attrs.content || '')
  const oneMeta = (key: string) => {
    const values = metaValues(key)
    if (values.length !== 1 || !values[0].trim()) failures.push(`${route}: expected one non-empty ${key} metadata field, found ${values.length}`)
    return values[0] || ''
  }
  for (const attrs of metas) {
    if (/^(?:og:(?:image|video|audio)(?::(?:url|secure_url))?|twitter:image(?::src)?)$/.test(attrs.property || attrs.name || '') && attrs.content) checkMetadataAsset(route, attrs.content)
  }
  // Global 404 HTML has its own root layout without documentation structured data.
  if (route === '/404' || route === '/_not-found') continue
  const structured: SchemaNode[] = []
  for (const match of html.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gs)) {
    if (attributes(match[1]).type !== 'application/ld+json') continue
    try {
      const value: SchemaNode | SchemaNode[] = JSON.parse(match[2])
      if (![value].flat().every(node => /^https?:\/\/schema\.org\/?$/.test(node?.['@context'] ?? ''))) failures.push(`${route}: JSON-LD must declare the schema.org context`)
      structured.push(...schemaNodes(value))
    } catch { failures.push(`${route}: invalid JSON-LD`) }
  }
  const site = structured.find(node => schemaTypes(node).includes('WebSite'))
  const organization = structured.find(node => schemaTypes(node).includes('Organization'))
  if (!site || !site.name || absoluteUrl(site.url)?.origin !== origin) failures.push(`${route}: missing documentation WebSite structured data`)
  const localeRoot = origin + localePath('/', locale).replace(/^\/$/, '')
  if (site && (site.inLanguage !== locale || site.url !== localeRoot || site['@id'] !== `${localeRoot}#website`)) failures.push(`${route}: WebSite schema must use the ${locale} language and localized root`)
  if (!organization || organization.name !== 'Next Hat' || !absoluteUrl(organization.url)) failures.push(`${route}: missing Next Hat Organization structured data`)
  for (const node of structured) {
    const assets = [node.logo, ...(Array.isArray(node.image) ? node.image : [node.image])].filter(Boolean)
    for (const asset of assets) if (asset) checkMetadataAsset(route, typeof asset === 'string' ? asset : asset.url || asset.contentUrl)
  }
  if (originalRoute === '/search') {
    const robots = oneMeta('robots').toLowerCase().split(/\s*,\s*/)
    if (!robots.includes('noindex') || !robots.includes('follow') || robots.includes('nofollow')) failures.push(`${route}: search must have noindex, follow metadata`)
    continue
  }
  if (nonIndexableRoutes.has(route)) continue
  // Nextra must forward the page layout to its outer element for the header,
  // article columns and full-width home sections to share the same margins.
  const layout = originalRoute === '/' ? 'home' : 'article'
  if (!visible.includes(`data-docs-layout="${layout}"`)) failures.push(`${route}: missing ${layout} layout`)
  const scope = searchScope(originalRoute)
  if (scope) {
    const filter = attributes(visible.match(/<span\b[^>]*data-pagefind-filter=[^>]+>/)?.[0] || '')
    if (filter['data-product'] !== scope.product || filter['data-edition'] !== scope.edition ||
        filter['data-pagefind-filter'] !== 'product[data-product],edition[data-edition]') {
      failures.push(`${route}: missing product or version search filter`)
    }
  }
  if (originalRoute.endsWith('/references') && !/<div class="docs-table">\s*<table\b/.test(visible)) {
    failures.push(`${route}: missing scroll container for the references table`)
  }
  for (const key of ['robots', 'googlebot']) if (metaValues(key).some(value => /(?:^|[\s,])(?:noindex|nofollow|none)(?:$|[\s,])/.test(value.toLowerCase()))) failures.push(`${route}: indexable page has restrictive ${key} metadata`)

  const titles = [...visible.matchAll(/<title\b[^>]*>(.*?)<\/title>/gs)].map(match => stripTags(match[1]))
  const title = titles[0] || ''
  if (titles.length !== 1 || !title.endsWith(' — Next Hat Docs') || !title.slice(0, -' — Next Hat Docs'.length).trim()) failures.push(`${route}: expected one page-specific title ending in — Next Hat Docs`)
  const titleKey = `${locale}:${title}`
  if (title && pageTitles.has(titleKey)) failures.push(`${route}: title duplicates ${pageTitles.get(titleKey)} within ${locale}`)
  else if (title) pageTitles.set(titleKey, route)
  const description = oneMeta('description')
  if (serviceRoutes.includes(originalRoute)) {
    const body = visible.match(/<main\b[^>]*data-pagefind-body[^>]*>(.*?)<\/main>/s)?.[1] || ''
    const service = body.match(/<span\b([^>]*data-pagefind-meta=[^>]*)>(.*?)<\/span>/s)
    const fields = attributes(service?.[1] || '')
    if (!service || !fields['data-pagefind-meta']?.split(',').includes('title') ||
        stripTags(service[2]) !== title.slice(0, -' — Next Hat Docs'.length) ||
        fields['data-description'] !== description || !fields['data-keywords']) {
      failures.push(`${route}: missing or inconsistent localized service metadata in the Pagefind index source`)
    }
  }
  const descriptionKey = `${locale}:${description}`
  if (description && descriptions.has(descriptionKey)) failures.push(`${route}: description duplicates ${descriptions.get(descriptionKey)} within ${locale}`)
  else if (description) descriptions.set(descriptionKey, route)
  const links = [...visible.matchAll(/<link\b[^>]*>/g)].map(match => attributes(match[0]))
  const canonicalLinks = links.filter(attrs => attrs.rel?.split(/\s+/).includes('canonical'))
  const canonical = origin + (route === '/' ? '' : route)
  if (canonicalLinks.length !== 1 || canonicalLinks[0]?.href !== canonical) failures.push(`${route}: expected one canonical URL ${canonical}`)
  const alternates = links.filter(attrs => attrs.rel?.split(/\s+/).includes('alternate') && (attrs.hrefLang || attrs.hreflang))
  const expectedAlternates = new Map([...locales.map(language => [language, origin + localePath(originalRoute, language).replace(/^\/$/, '')] as const), ['x-default', origin + originalRoute.replace(/^\/$/, '')]])
  if (alternates.length !== expectedAlternates.size) failures.push(`${route}: expected all five language alternates and x-default`)
  for (const [language, expected] of expectedAlternates) {
    const found = alternates.filter(attrs => (attrs.hrefLang || attrs.hreflang) === language)
    if (found.length !== 1 || found[0]?.href !== expected) failures.push(`${route}: ${language} alternate must link to the same page at ${expected}`)
  }
  for (const [type, feed] of [['application/rss+xml', 'rss.xml'], ['application/atom+xml', 'atom.xml'], ['application/feed+json', 'feed.json']]) {
    const found = links.filter(attrs => attrs.rel?.split(/\s+/).includes('alternate') && attrs.type === type)
    const expected = `https://next-hat.com/blog/${feed}`
    let reference
    try { reference = new URL(found[0]?.href || '', canonical).href } catch {}
    if (found.length !== 1 || reference !== expected) failures.push(`${route}: ${type} alternate must use the Platform feed ${expected}`)
  }
  for (const [key, expected] of [
    ['og:url', canonical], ['og:title', title], ['og:description', description], ['og:site_name', 'Next Hat Docs'], ['og:locale', ogLocales[locale]], ['og:type', 'website'],
    ['twitter:card', 'summary_large_image'], ['twitter:site', '@next_hat'], ['twitter:creator', '@next_hat'], ['twitter:title', title], ['twitter:description', description],
    ['og:image:width', '1200'], ['og:image:height', '630'], ['og:image:type', 'image/png']
  ]) if (oneMeta(key) !== expected) failures.push(`${route}: ${key} must match ${expected}`)
  const alternateLocales = metaValues('og:locale:alternate').sort()
  if (JSON.stringify(alternateLocales) !== JSON.stringify(locales.filter(language => language !== locale).map(language => ogLocales[language]).sort())) failures.push(`${route}: Open Graph must list the four other locales`)

  const image = `${origin}/social${route === '/' ? '/index' : route}.png`
  const ogImage = oneMeta('og:image')
  const twitterImage = oneMeta('twitter:image')
  if (ogImage !== image || twitterImage !== image) failures.push(`${route}: Open Graph and Twitter must use the absolute page card ${image}`)
  const imageAlt = oneMeta('og:image:alt')
  if (oneMeta('twitter:image:alt') !== imageAlt) failures.push(`${route}: Twitter image alt must match Open Graph image alt`)
  for (const reference of new Set([ogImage, twitterImage].filter(Boolean))) {
    const url = absoluteUrl(reference)
    const path = url?.origin === origin ? resolveExport(url.pathname) : null
    if (!path || checkedCards.has(path)) continue
    checkedCards.add(path)
    const bytes = readFileSync(path)
    if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || bytes.toString('ascii', 12, 16) !== 'IHDR' || bytes.readUInt32BE(8) !== 13) failures.push(`${route}: social card must be raw PNG bytes ${reference}`)
    else if (bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) failures.push(`${route}: social card must be 1200×630 ${reference}`)
    if (bytes.length >= 5 * 1024 * 1024) failures.push(`${route}: social card must be smaller than 5 MB ${reference}`)
  }

  const pages = structured.filter(node => schemaTypes(node).some(type => ['WebPage', 'TechArticle'].includes(type)))
  if (pages.length !== 1 || pages[0]?.url !== canonical || schemaUrl(pages[0]?.mainEntityOfPage) !== canonical) failures.push(`${route}: expected one page schema with matching absolute url and mainEntityOfPage`)
  const page = pages[0]
  if (page) {
    checkedStructuredPages++
    if ((page.headline || page.name) !== title.replace(/ — Next Hat Docs$/, '') || page.description !== description) failures.push(`${route}: page schema title/description must match HTML metadata`)
    if (page.inLanguage !== locale || schemaUrl(page.isPartOf) !== `${localeRoot}#website`) failures.push(`${route}: page schema language and parent WebSite must match ${locale}`)
  }
  if (originalRoute !== '/') {
    const breadcrumb = structured.find(node => schemaTypes(node).includes('BreadcrumbList')) || (schemaTypes(page?.breadcrumb).includes('BreadcrumbList') ? page.breadcrumb : null)
    const items = breadcrumb?.itemListElement
    if (!Array.isArray(items) || items.length < 2 || schemaUrl(items.at(-1)?.item) !== canonical) failures.push(`${route}: missing breadcrumb ending at the canonical page`)
    else for (const [index, item] of items.entries()) {
      const url = absoluteUrl(schemaUrl(item.item))
      if (item.position !== index + 1 || !item.name || !url || url.origin !== origin || routeLocale(url.pathname).locale !== locale || !resolveExport(url.pathname)) failures.push(`${route}: invalid localized breadcrumb item ${index + 1}`)
    }
  }
}

let checkedSitemapUrls = 0
const sitemapPath = resolveExport('/sitemap.xml')
if (!sitemapPath) failures.push('Missing exported sitemap: /sitemap.xml')
else {
  const sitemap = readFileSync(sitemapPath, 'utf8')
  const urls = [...sitemap.matchAll(/<url\b[^>]*>(.*?)<\/url>/gs)].map(match => ({
    url: decodeEntities(match[1].match(/<loc>(.*?)<\/loc>/s)?.[1] || ''),
    modified: match[1].match(/<lastmod>(.*?)<\/lastmod>/s)?.[1],
    alternates: [...match[1].matchAll(/<xhtml:link\b[^>]*>/g)].map(link => attributes(link[0]))
  }))
  const expected = new Set(indexableRecords.map(({ route }) => origin + (route === '/' ? '' : route)))
  const found = new Set<string>()
  for (const entry of urls) {
    checkedSitemapUrls++
    if (!expected.has(entry.url)) failures.push(`Sitemap includes a non-canonical or non-indexable URL: ${entry.url}`)
    if (found.has(entry.url)) failures.push(`Sitemap contains a duplicate URL: ${entry.url}`)
    found.add(entry.url)
    const originalRoute = routeLocale(absoluteUrl(entry.url)?.pathname || '').path
    if (entry.alternates.length !== locales.length) failures.push(`Sitemap must list five language alternates: ${entry.url}`)
    for (const locale of locales) {
      const alternate = entry.alternates.filter(link => link.hreflang === locale)
      const expected = origin + localePath(originalRoute, locale).replace(/^\/$/, '')
      if (alternate.length !== 1 || alternate[0]?.rel !== 'alternate' || alternate[0]?.href !== expected) failures.push(`Sitemap ${locale} alternate must use ${expected}: ${entry.url}`)
    }
    if (entry.modified !== undefined) {
      const route = absoluteUrl(entry.url)?.pathname
      if (!route || !validDate(entry.modified) || !sourceModified.has(route) || new Date(entry.modified).toISOString() !== sourceModified.get(route)) failures.push(`Sitemap lastmod must match a real source timestamp: ${entry.url}`)
    }
  }
  for (const url of expected) if (!found.has(url)) failures.push(`Sitemap is missing an indexable canonical URL: ${url}`)
}

const robotsPath = resolveExport('/robots.txt')
if (!robotsPath) failures.push('Missing exported robots.txt')
else {
  const lines = readFileSync(robotsPath, 'utf8').split(/\r?\n/).map(line => line.replace(/\s*#.*$/, '').trim()).filter(Boolean)
  if (!lines.some(line => /^User-agent:\s*\*$/i.test(line)) || !lines.some(line => /^Allow:\s*\/$/i.test(line))) failures.push('robots.txt must allow crawling the documentation')
  if (!lines.some(line => line === `Sitemap: ${origin}/sitemap.xml`)) failures.push('robots.txt must advertise the canonical sitemap')
  for (const line of lines) {
    const pattern = line.match(/^Disallow:\s*(.+)$/i)?.[1]
    if (!pattern) continue
    const regex = new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'))
    if (locales.some(locale => regex.test(localePath('/search', locale))) || regex.test('/')) failures.push('robots.txt must keep localized search crawlable so its noindex metadata can be read')
  }
}

for (const { route, path } of documents) {
  const record = records.get(resolveExport(route) ?? '')
  if (!record) continue
  const source = readFileSync(path, 'utf8').replace(/^---\n.*?\n---\n/s, '').replace(/^```[^\n]*\n.*?^```[^\n]*$/gms, '')
  // Generated command pages can contain more than one top-level section.
  const allowed = Math.max(1, [...source.matchAll(/^#\s+.+$/gm)].length)
  const article = renderedReference(record)
  const headings = [...article.matchAll(/<h1\b/g)].length
  if (!headings || headings > allowed) failures.push(`${route}: expected 1–${allowed} H1 headings, found ${headings}`)
  // Copy page uses the rendered code, including the language retained after highlighting.
  const examples = [...source.matchAll(/<StatefileBlock\b/g)].length
  if (examples) {
    const yaml = [...article.matchAll(/<pre\b[^>]*data-md-language="yaml"[^>]*>(.*?)<\/pre>/gs)]
    const links = [...article.matchAll(/<a\b[^>]*>/g)].map(match => attributes(match[0]))
    for (const [, example] of source.matchAll(/<StatefileBlock\b[^>]*example="([^"]+)"/g)) {
      const name = recipeFiles.get(example)
      if (name && !links.some(link => link.download === name && link.href === recipeDownload(name))) {
        failures.push(`${route}: missing download for ${example}`)
      }
      const expected = statefile(example, join(repository, 'apps/documentation')).trimEnd()
      if (!yaml.some(block => decodeEntities(block[1].replace(/<[^>]+>/g, '')).trimEnd() === expected)) {
        failures.push(`${route}: displayed YAML differs from the source for ${example}`)
      }
    }
    if (yaml.length < examples || yaml.some(block => /\$(NANOCL|NCPROXY|NCDNS)_VERSION/.test(stripTags(block[1])))) {
      failures.push(`${route}: missing or unresolved Statefile code block`)
    }
  }
  if (route.endsWith('/open-source/nanocl/installation/linux') && !/<pre\b[^>]*data-md-language="(?:sh|bash)"/.test(article)) {
    failures.push(`${route}: missing shell commands for the installer`)
  }
  const modified = sourceModified.get(route)
  if (modified && !record.html.includes(modified)) failures.push(`${route}: missing source modification time in export`)
}

for (const locale of locales) {
  const home = records.get(resolveExport(localePath('/', locale)) ?? '')
  if (!home?.html.includes('href="https://next-hat.com/blog"')) failures.push(`${locale}: missing Platform blog link`)
  // A Markdown link would make Next.js prefetch the static YAML as an application route.
  const apiGuide = records.get(resolveExport(localePath('/open-source/nanocl/references/api', locale)) ?? '')
  if (apiGuide) {
    const links = [...renderedReference(apiGuide).matchAll(/<a\b[^>]+>/g)].map(match => attributes(match[0]))
    if (!links.some(link => link.href === `/specs/nanocld/${nanoclMajorVersion}.yaml` && Object.hasOwn(link, 'download'))) {
      failures.push(`${locale}: missing OpenAPI file download in the daemon guide`)
    }
  }
  for (const [path, names] of Object.entries({ ...platformScreenshots, '/guides/private-deployment': ['manifest'] })) {
    const route = localePath(path, locale)
    const page = records.get(resolveExport(route) ?? '')
    if (!page) continue
    const images = [...renderedReference(page).matchAll(/<img\b[^>]*>/g)].map(match => attributes(match[0]))
    for (const name of names) {
      // Nextra imports local Markdown images as content-hashed Next.js assets.
      const source = new RegExp(`/${name}(?:\\.[a-f0-9]+)?\\.png$`)
      if (!images.some(image => source.test(image.src) && image.alt?.trim())) {
        failures.push(`${route}: missing ${name}.png or alternative text`)
      }
    }
  }
  // Inspect the article itself. A link in the navigation drawer can otherwise
  // mask a missing service or an English-only link on a localized landing page.
  const entryLinks: Record<string, string[]> = {
    '/': [...serviceRoutes, '/platform', '/open-source', '/open-source/nanocl', '/open-source/nanocl/recipes', '/guides/private-deployment', '/open-source/nitka'],
    '/platform': serviceRoutes,
    '/open-source': ['/open-source/nanocl', '/open-source/nitka', '/open-source/nanocl/recipes'],
    '/open-source/nanocl': ['/open-source/nanocl/installation', '/open-source/nanocl/migrate', '/open-source/nanocl/recipes', '/open-source/nanocl/get-started/statefile'],
    '/open-source/nanocl/recipes': recipeRoutes,
    '/guides': [...serviceRoutes, '/platform', '/open-source/nanocl', '/open-source/nanocl/recipes', '/open-source/nitka', '/guides/server-access', '/guides/localhost-to-vps', '/guides/private-deployment']
  }
  for (const [path, expected] of Object.entries(entryLinks)) {
    const route = localePath(path, locale)
    const record = records.get(resolveExport(route) ?? '')
    if (!record) continue
    const main = renderedReference(record).match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] || ''
    const links = new Set([...main.matchAll(/<a\b[^>]+>/g)].map(match => attributes(match[0]).href?.split('#')[0]))
    for (const destination of expected) {
      const href = localePath(destination, locale)
      if (!links.has(href)) failures.push(`${route}: missing localized link to ${href}`)
    }
    if (path === '/platform') {
      for (const id of ['workspace', 'monitoring', 'vpn', 'registry', 'workstations', 'edge']) {
        if (!record.ids.has(id)) failures.push(`${route}: missing Platform anchor #${id}`)
      }
    }
  }
}

if (failures.length) {
  const grouped = new Map<string, string[]>()
  for (const failure of new Set(failures)) {
    const match = failure.match(/^(\/[^:]*): (.*)$/)
    const reason = match?.[2] || failure
    const location = match?.[1]
    const locations = grouped.get(reason) || []
    if (location) locations.push(location)
    grouped.set(reason, locations)
  }
  for (const [reason, locations] of grouped) {
    console.error(`${reason}${locations.length ? ` (${locations.length} pages: ${locations.slice(0, 3).join(', ')}${locations.length > 3 ? ', …' : ''})` : ''}`)
  }
  process.exitCode = 1
} else {
  console.log(`Verified ${htmlFiles.length} exported HTML pages across ${locales.length} languages, ${documents.length} content routes, ${checkedRedocOperations} Redoc operations, ${checkedSchemaLinks} schema anchors, ${checkedRedocSchemas} embedded schema references, ${indexableRecords.length} SEO metadata sets with language alternates, ${checkedCards.size} PNG social cards, ${checkedStructuredPages} localized page schemas, ${checkedSitemapUrls} canonical sitemap URLs with language alternates, localized crawl/noindex rules, ${checkedLinks} local links/assets, ${checkedFragments} fragment targets, Platform feeds and ${blogRedirects.size} retired blog URLs.`)
}
