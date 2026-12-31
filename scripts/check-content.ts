import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { contentPages, walk } from './files.ts'
import { locales, localePath, routeLocale } from '../apps/documentation/lib/locales.ts'
import { containsRoute, nanoclVersion, productRoot, versionLinks } from '../apps/documentation/lib/documentation-routes.ts'
import { blogArticles, blogRedirects } from '../apps/documentation/scripts/blog-redirects.ts'

const repository = resolve(import.meta.dirname, '..')
const app = join(repository, 'apps/documentation')
const contentDirectory = join(app, 'content')
const failures: string[] = []

const generated = new Set(['node_modules', '.next', '.docusaurus', 'out', 'build', 'dist', '_pagefind', '.git', '.pnpm-store'])
// The pinned upstream UI checkout still ships these two tool configurations.
const upstreamConfigs = new Set(['prettier.config.js', 'postcss.config.mjs'].map(file => join(repository, 'packages/ui', file)))
for (const path of walk(repository, generated)) {
  if (/\.[cm]?jsx?$/.test(path) && !upstreamConfigs.has(path)) failures.push(`Use TypeScript for ${relative(repository, path)}`)
}

const pages = contentPages(contentDirectory)
const routes = new Set(pages.map(page => page.route))
if (routes.size !== pages.length) failures.push('Content files must resolve to unique public routes')
for (const { route } of pages) {
  const { locale, path } = routeLocale(route)
  if (containsRoute('/references', path)) failures.push(`${route}: references belong under a product`)
  const product = productRoot(path)
  const root = nanoclVersion(path)?.root ?? product
  if (root && root !== '/guides' && path === root && !routes.has(localePath(root + '/references', locale))) {
    failures.push(`${route}: missing references landing page`)
  }
  for (const link of versionLinks(path, routes)) {
    if (!routes.has(localePath(link.path, locale)) || link.current && path !== link.path ||
        nanoclVersion(link.path)?.id !== link.id) {
      failures.push(`${route}: invalid version destination for ${link.id}`)
    }
  }
}
// Search remains local. The original article and feed URLs must be permanently redirected.
for (const language of locales) {
  const locale = language === 'en' ? '' : '/' + language
  routes.add(locale + '/search')
  for (const route of ['/blog', ...blogArticles, '/blog/rss.xml', '/blog/atom.xml', '/blog/feed.json']) {
    assert.ok(!routes.has(locale + route), 'Duplicate blog page: ' + locale + route)
    assert.equal(blogRedirects.get(locale + route), 'https://next-hat.com' + route)
  }
  for (const route of blogArticles) {
    assert.equal(blogRedirects.get('/social' + locale + route + '.png'), 'https://next-hat.com/social' + route + '.png')
  }
}

const sourceWithoutExamples = (source: string) => source
  .replace(/^---\n.*?\n---\n/s, '')
  .replace(/^```[^\n]*\n.*?^```[^\n]*$/gms, '')
  .replace(/\{`[^`]*`\}/gs, '')
  .replace(/\{\/\*.*?\*\/\}/gs, '')

function checkUrl(path: string, url: string) {
  if (!url || /^(?:https?:|mailto:|tel:|data:|#|\/\/)/.test(url)) return
  const pathname = url.split(/[?#]/, 1)[0]
  if (!pathname) return
  const route = pathname.startsWith('/') ? pathname : '/' + relative(contentDirectory, resolve(dirname(path), pathname))
  if (routes.has(route.replace(/\/$/, '') || '/')) {
    const locale = routeLocale('/' + relative(contentDirectory, path)).locale
    if (routeLocale(route).locale !== locale) failures.push(`${relative(repository, path)}: expected localized link ${localePath(route, locale)}`)
    return
  }
  if (extname(pathname) && !/\.\d+$/.test(pathname)) {
    if (!existsSync(join(app, 'public', route))) failures.push(`${relative(repository, path)}: missing asset ${url}`)
  } else {
    failures.push(`${relative(repository, path)}: missing route ${url}`)
  }
}

for (const { path } of pages) {
  const source = readFileSync(path, 'utf8')
  const prose = sourceWithoutExamples(source)
  if (/<StatefileBlock\b/.test(prose) && !/^import StatefileBlock from /m.test(prose)) {
    failures.push(`${relative(repository, path)}: missing StatefileBlock import`)
  }
  for (const [tag] of prose.matchAll(/<StatefileBlock\b[^>]*>/g)) {
    const example = tag.match(/\bexample=["']([\w/-]+)["']/)?.[1]
    if (!example || !existsSync(join(app, 'examples', example + '.yml'))) {
      failures.push(`${relative(repository, path)}: missing example in ${tag}`)
    }
  }
  const frontmatter = source.match(/^---\n(.*?)\n---\n/s)?.[1] || ''
  if (!/^timestamp:\s*\d+$/m.test(frontmatter) && !/<OpenApi\b/.test(prose)) failures.push(`${relative(repository, path)}: missing modification timestamp`)
  const image = frontmatter.match(/^image:\s*['"]?([^'"\s]+)/m)?.[1]
  if (image) checkUrl(path, image)
  if (/^:::/m.test(prose) || /@site\/|@theme\/|<!--/.test(prose)) failures.push(`Legacy Docusaurus syntax: ${relative(repository, path)}`)
  for (const match of prose.matchAll(/\bimport\s+(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g)) {
    const specifier = match[1]
    if (specifier.startsWith('@/') || specifier.startsWith('.')) {
      const base = specifier.startsWith('@/') ? join(app, specifier.slice(2)) : resolve(dirname(path), specifier)
      const candidates = [base, ...['.tsx', '.ts', '.mdx', '.json'].map(extension => base + extension), join(base, 'index.tsx'), join(base, 'index.ts')]
      if (!candidates.some(existsSync)) failures.push(`${relative(repository, path)}: missing import ${specifier}`)
    }
  }
  for (const match of prose.matchAll(/\]\(([^\s)]+)(?:\s+['"][^'"]*['"])?\)|^\[[^\]]+\]:\s+(\S+)|\b(?:href|src)=['"]([^'"]+)['"]/gm)) {
    checkUrl(path, match[1] || match[2] || match[3])
  }
}

if (failures.length) {
  console.error([...new Set(failures)].join('\n'))
  process.exitCode = 1
} else {
  console.log(`Validated ${pages.length} pages, ${blogArticles.length} blog redirects, imports, localized links and assets.`)
}
