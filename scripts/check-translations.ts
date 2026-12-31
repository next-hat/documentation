import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'
import { routeLocale, translatedLocales } from '../apps/documentation/lib/locales.ts'
import { recipeFiles } from '../apps/documentation/lib/statefiles.ts'
import { daemonVersions } from '../apps/documentation/lib/vars.ts'
import uiKeys from '../apps/documentation/lib/translations/source.json' with { type: 'json' }
import { walk } from './files.ts'

const repository = resolve(import.meta.dirname, '..')
const app = join(repository, 'apps/documentation')
const content = join(app, 'content')
const locales = translatedLocales
const originals = walk(content, new Set(locales))
const pages = originals.filter(file => file.endsWith('.mdx'))
// Check the actual menu authors maintain, including computed API version entries.
const navigationKeys = async (path: string) => Object.keys((await import(pathToFileURL(path).href)).default)
const menus = new Map<string, string[]>()
for (const path of originals.filter(file => file.endsWith('/_meta.ts'))) {
  const keys = (await navigationKeys(path)).filter(key => !locales.some(locale => locale === key))
  const children = pages.filter(file => file.startsWith(dirname(path) + '/'))
    .map(file => relative(dirname(path), file).split('/')[0].replace(/\.mdx$/, ''))
  if (dirname(path) === content) children.push('blog')
  assert.deepEqual(new Set(keys), new Set(children), `Navigation must cover current pages in ${path}`)
  menus.set(path, keys)
}
for (const page of pages) assert.ok(menus.has(join(dirname(page), '_meta.ts')), `Missing navigation for ${page}`)
const metadata = (source: string): { title?: string, timestamp?: number } => parse(source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)?.[1] || '')
const fences = (source: string) => [...source.matchAll(/^(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^\1[^\n]*$/gm)].map(match => match[0])
const codeComponents = (source: string) => [...source.matchAll(/<(Terminal|CodeBlock|StatefileBlock)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(match => match[2])
// The language selector keeps the fragment. Match deliberate heading IDs and
// local destinations even when the translated link text or word order changes.
function articleTargets(source: string) {
  const prose = source.replace(/^```[^\n]*\n.*?^```[^\n]*$/gms, '')
  const anchors = [...prose.matchAll(/^#{2,6}\s+.+?\s+\[#([^\]]+)\]\s*$/gm)].map(match => match[1])
  const links = [...prose.matchAll(/\]\((\/[^)\s]+)\)|^\[[^\]]+\]:\s+(\/\S+)/gm)]
    .map(match => routeLocale(match[1] || match[2]).path).sort()
  return { anchors, links }
}
const apiTexts = new Set<string>()
function collect(value: unknown) {
  if (!value || typeof value !== 'object') return
  for (const [key, child] of Object.entries(value)) {
    if ((key === 'description' || key === 'summary') && typeof child === 'string') apiTexts.add(child)
    else collect(child)
  }
}
for (const version of daemonVersions) collect(parse(readFileSync(join(app, `public/specs/nanocld/${version}.yaml`), 'utf8')))
// Cloud-init uses double backticks for inline literals. Some have a single
// closing backtick. Compare the literal contents and keep fenced blocks intact.
const codeFragments = (text: string) => [...text.matchAll(/```[\s\S]*?```|~~~[\s\S]*?~~~|``([^`]+)``?|`([^`]*)`/g)]
  .map(match => match[1] ?? match[2] ?? match[0])
for (const locale of locales) {
  const directory = join(content, locale)
  assert.ok(existsSync(directory), `Missing ${locale} content`)
  const navigation = readFileSync(join(directory, '_meta.ts'), 'utf8')
  for (const language of locales) assert.ok(!new RegExp(`^\\s*['"]?${language}['"]?\\s*:`, 'm').test(navigation), `Nested language entry in ${locale} navigation: ${language}`)
  assert.equal(walk(directory).filter(file => file.endsWith('.mdx')).length, pages.length, `${locale} page coverage`)
  for (const original of originals.filter(file => /\.mdx$|\/_meta\.ts$/.test(file))) {
    const file = join(directory, relative(content, original))
    assert.ok(existsSync(file), `Missing ${file}`)
    if (menus.has(original)) {
      assert.deepEqual(await navigationKeys(file), menus.get(original), `Different menu order in ${file}`)
      continue
    }
    const source = readFileSync(original, 'utf8')
    const translated = readFileSync(file, 'utf8')
    const localized = metadata(translated)
    assert.ok(localized.title, `Missing title: ${file}`)
    assert.equal(localized.timestamp, metadata(source).timestamp, `Inconsistent modification timestamp: ${file}`)
    assert.deepEqual(articleTargets(translated), articleTargets(source), `Changed section IDs or local destinations: ${file}`)
    assert.deepEqual(fences(translated), fences(source), `Changed fenced example: ${file}`)
    if (original.includes('/references/cli/nanocl')) {
      const syntax = (text: string) => [...text.matchAll(/^\| (?:\[)?`([^`]+)`/gm)].map(match => match[1])
      assert.deepEqual(syntax(translated), syntax(source), `Changed command, argument or flag: ${file}`)
    }
    assert.deepEqual(codeComponents(translated), codeComponents(source), `Changed code component: ${file}`)
    const statefiles = (text: string, language: string) => [...text.matchAll(/<StatefileBlock\b[^>]*\/>/g)].map(([tag]) => {
      const example = tag.match(/example="([^"]+)"/)?.[1]
      if (example && recipeFiles.has(example)) assert.ok(tag.includes(`locale="${language}"`), `Missing recipe language: ${file}`)
      return tag.replace(` locale="${language}"`, '')
    })
    assert.deepEqual(statefiles(translated, locale), statefiles(source, 'en'), `Changed Statefile example: ${file}`)
    for (const match of translated.matchAll(/<(?:DocsHome|InstallBlock|License|SourceInstall|QuickInstall|UnixTarInstall|VerifyInstall|Verify|OpenApi|ApiSchema|ConceptFlow)\b[^>]*>/g)) {
      assert.ok(match[0].includes(`locale="${locale}"`), `Missing component locale: ${file}: ${match[0]}`)
    }
  }
  const ui: Record<string, string> = JSON.parse(readFileSync(join(app, `lib/translations/${locale}.json`), 'utf8'))
  for (const key of uiKeys) assert.ok(typeof ui[key] === 'string' && ui[key].trim(), `Missing ${locale} interface text: ${key}`)
  const api: Record<string, string> = JSON.parse(readFileSync(join(app, `lib/translations/spec.${locale}.json`), 'utf8'))
  for (const text of apiTexts) {
    assert.ok(typeof api[text] === 'string' && api[text].trim(), `Missing ${locale} API text: ${text}`)
    assert.deepEqual(codeFragments(api[text]), codeFragments(text), `Changed ${locale} API example: ${text}`)
  }
}
console.log(`Validated ${pages.length} pages per translation, navigation, locale props, unchanged examples, ${uiKeys.length} interface strings and ${apiTexts.size} API strings in all four languages.`)
