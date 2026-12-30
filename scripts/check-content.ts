import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import inventory from './migrate-content.inventory.json' with { type: 'json' }
import { walk } from './files.ts'
import { blogRedirects } from '../apps/documentation/scripts/blog-redirects.ts'

const repository = resolve(import.meta.dirname, '..')
const app = join(repository, 'apps/documentation')
const contentDirectory = join(app, 'content')
const documents = inventory.pages.filter(page => page.source.startsWith('docs/'))
const migrationAudit = process.argv.includes('--migration')
const failures: string[] = []

const generated = new Set(['node_modules', '.next', 'out', 'build', 'dist', '_pagefind', '.git', '.pnpm-store'])
// The pinned upstream UI checkout still ships these two tool configurations.
const upstreamConfigs = new Set(['prettier.config.js', 'postcss.config.mjs'].map(file => join(repository, 'packages/ui', file)))
for (const path of walk(repository, generated)) {
  if (/\.[cm]?jsx?$/.test(path) && !upstreamConfigs.has(path)) failures.push(`Use TypeScript for ${relative(repository, path)}`)
}

const pages = walk(contentDirectory).filter(path => /\.mdx?$/.test(path))
const routes = new Set(pages.map(path => {
  const route = '/' + relative(contentDirectory, path).replace(/\.mdx?$/, '')
  return route.replace(/\/index$/, '') || '/'
}))
if (routes.size !== pages.length) failures.push('Content files must resolve to unique public routes')
// Search remains local. The original article and feed URLs must be permanently redirected.
const moved = inventory.pages.filter(page => page.source.startsWith('blog/'))
for (const locale of ['', '/fr', '/ru', '/ja', '/zh-Hans']) {
  routes.add(locale + '/search')
  for (const route of ['/blog', ...moved.map(page => page.route), '/blog/rss.xml', '/blog/atom.xml', '/blog/feed.json']) {
    assert.ok(!routes.has(locale + route), 'Duplicate blog page: ' + locale + route)
    assert.equal(blogRedirects.get(locale + route), 'https://next-hat.com' + route)
  }
  for (const page of moved) {
    assert.equal(blogRedirects.get('/social' + locale + page.route + '.png'), 'https://next-hat.com/social' + page.route + '.png')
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
  if (routes.has(route.replace(/\/$/, '') || '/')) return
  if (extname(pathname) && !/\.\d+$/.test(pathname)) {
    if (!existsSync(join(app, 'public', route))) failures.push(`${relative(repository, path)}: missing asset ${url}`)
  } else {
    failures.push(`${relative(repository, path)}: missing route ${url}`)
  }
}

for (const original of documents) {
  const target = join(repository, original.target)
  if (!existsSync(target)) {
    failures.push(`Missing migrated page: ${original.source} → ${original.target}`)
    continue
  }
  if (migrationAudit) {
    const source = readFileSync(target, 'utf8').replace(/^---\n.*?\n---\n/s, '')
    const headings = [...source.matchAll(/^#{1,6}\s+.+$/gm)].map(match => match[0])
    const hashes = [...source.matchAll(/^```[^\n]*\n(.*?)^```[^\n]*$/gms)]
      .map(match => createHash('sha256').update(match[1]).digest('hex'))
    let originalHeading = 0
    for (const heading of headings) if (heading === original.headings[originalHeading]) originalHeading++
    if (originalHeading !== original.headings.length) failures.push(`Original heading order/content changed during migration: ${original.target}`)
    if (JSON.stringify(hashes) !== JSON.stringify(original.codeBlockHashes)) failures.push(`Code examples changed during migration: ${original.target}`)
  }
}

for (const path of pages) {
  const source = readFileSync(path, 'utf8')
  const prose = sourceWithoutExamples(source)
  const frontmatter = source.match(/^---\n(.*?)\n---\n/s)?.[1] || ''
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

assert.equal(documents.length, inventory.documents)
assert.equal(moved.length, inventory.blogPosts)
if (failures.length) {
  console.error([...new Set(failures)].join('\n'))
  process.exitCode = 1
} else {
  console.log(`Validated ${pages.length} content pages, ${documents.length} preserved document routes, ${moved.length} migrated articles, imports, links, and assets${migrationAudit ? ', original headings and code examples' : ''}.`)
}
