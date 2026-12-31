import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

export function walk(directory: string, exclude: ReadonlySet<string> = new Set()): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) return exclude.has(entry.name) ? [] : walk(file, exclude)
    return [file]
  })
}

export function contentPages(directory: string) {
  return walk(directory).filter(path => /\.mdx?$/.test(path)).map(path => {
    const slug = relative(directory, path).replace(/\.mdx?$/, '')
    return { path, route: ('/' + slug).replace(/\/index$/, '') || '/' }
  })
}
