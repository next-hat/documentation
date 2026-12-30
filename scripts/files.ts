import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export function walk(directory: string, exclude: ReadonlySet<string> = new Set()): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) return exclude.has(entry.name) ? [] : walk(file, exclude)
    return [file]
  })
}
