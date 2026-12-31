import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { locales, localePath } from '../apps/documentation/lib/locales.ts'
import { nanoclRoot } from '../apps/documentation/lib/documentation-routes.ts'
import { nanoclLatestBinaryVersion } from '../apps/documentation/lib/vars.ts'

type Command = {
  usage: string
  commands: string[]
  arguments: string[]
  options: string[]
}

const cliRoot = nanoclRoot + '/references/cli'
const slug = (name: string) => name.replaceAll(' ', '-')

// Read only the syntax column. Help descriptions may wrap, carry default
// values, or differ from the explanations written for documentation readers.
export function parseHelp(help: string, inherited: string[] = []): Command {
  const usage = help.match(/^Usage: (nanocl\b.+)$/m)?.[1]?.trim()
  assert.ok(usage, 'Missing nanocl usage line')
  const rows = (heading: string) => {
    const section = (help + '\n').match(new RegExp('^' + heading + ':\\n((?: +.*\\n|\\n)*)', 'm'))?.[1] ?? ''
    return section.split('\n').filter(line => /^ {2,6}\S/.test(line))
      .map(line => line.trim().split(/ {2,}/)[0])
  }
  const commands = rows('Commands').filter(name => name !== 'help')
  const options = rows('Options')
  for (const command of commands) assert.match(command, /^[a-z][a-z0-9-]*$/)
  for (const option of options) assert.match(option, /^--?[\w-]+/)
  // Clap carries <NAME> in the usage of 'secret create env' but prints
  // its explanation only in the parent command.
  const args = [...new Set([...inherited, ...rows('Arguments')])]
  return { usage, commands, arguments: args, options: options.length === 1 && options[0] === '-h, --help' ? [] : options }
}

function inspectCli() {
  const run = (args: string[]) => execFileSync('nanocl', args, {
    env: { PATH: process.env.PATH, NO_COLOR: '1', LANG: 'C', COLUMNS: '240' },
    encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'pipe']
  }).trimEnd() + '\n'
  assert.equal(run(['--version']).trim(), 'nanocl ' + nanoclLatestBinaryVersion, 'Install the documented CLI version')
  const tree = new Map<string, Command>()
  function visit(name: string, inherited: string[] = []) {
    const help = parseHelp(run([...name.split(' ').slice(1), '--help']), inherited)
    tree.set(name, help)
    for (const subcommand of help.commands) visit(name + ' ' + subcommand, help.arguments)
  }
  visit('nanocl')
  return tree
}

function table(source: string, section: string, rows: (previous: string[]) => string[]) {
  const pattern = new RegExp('(^## [^\\n]+ \\[#' + section + '\\]\\n\\n\\|[^\\n]+\\n\\|[^\\n]+\\n)((?:\\|[^\\n]+\\n)*)', 'm')
  const match = source.match(pattern)
  const next = rows(match ? match[2].trimEnd().split('\n').filter(Boolean) : [])
  if (!match && !next.length) return source
  assert.ok(match && next.length, 'Update the translated section [#' + section + ']')
  return source.replace(pattern, () => match[1] + next.join('\n') + '\n')
}

// Preserve localized prose, headings, examples and the links below a table.
// A new or removed option needs editorial review before anything is written.
export function syntax(source: string, help: Command) {
  const usage = /(^## [^\n]+ \[#usage\]\n\n```text\n)[^\n]+(\n```)/m
  assert.match(source, usage)
  let result = source.replace(usage, (_, start, end) => start + help.usage + end)
  for (const section of ['arguments', 'options'] as const) {
    const key = (syntax: string) => syntax.match(/--[\w-]+/)?.[0] ?? syntax.match(/^-\w|\w+/)?.[0]
    result = table(result, section, previous => {
      const descriptions = new Map(previous.map(row => {
        const match = row.match(/^\| `([^`]+)` \| (.+) \|$/)
        assert.ok(match, 'Invalid table row ' + row)
        return [key(match[1]), match[2]]
      }))
      const next = help[section].map(item => {
        const description = descriptions.get(key(item))
        assert.ok(description, 'Add a translated description for ' + item)
        descriptions.delete(key(item))
        return '| `' + item + '` | ' + description + ' |'
      })
      assert.ok(!descriptions.size, 'Review obsolete rows for ' + [...descriptions.keys()].join(', '))
      return next
    })
  }
  return result
}

async function synchronize(write: boolean) {
  const tree = inspectCli()
  const pending = new Map<string, { after: string, slug: string }>()
  const changed = new Set<string>()
  const content = resolve(import.meta.dirname, '../apps/documentation/content')
  for (const locale of locales) {
    const route = localePath(cliRoot, locale)
    const directory = join(content, route)
    const order = Object.keys((await import(pathToFileURL(join(directory, '_meta.ts')).href)).default)
      .filter(id => /^nanocl(?:-|$)/.test(id))
    const files = readdirSync(directory).filter(file => /^nanocl(?:-.+)?\.mdx$/.test(file))
    assert.deepEqual(new Set(order), new Set([...tree.keys()].map(slug)), 'Update command navigation in ' + directory)
    assert.deepEqual(new Set(files), new Set(order.map(id => id + '.mdx')), 'Check translated command pages in ' + directory)
    const pages = new Map([...tree.keys()].map(name => {
      const file = join(directory, slug(name) + '.mdx')
      const source = readFileSync(file, 'utf8')
      const intro = source.split('\n# ' + name + '\n\n')[1]?.split('\n')[0]
      assert.ok(intro, 'Missing command description in ' + file)
      const link = '[`' + name + '`](' + route + '/' + slug(name) + ')'
      return [name, { source, link, description: intro.replace(/[.。]$/, '') }]
    }))
    function save(id: string, before: string, after: string) {
      if (before !== after) changed.add(id)
      pending.set(join(directory, id + '.mdx'), { after, slug: id })
    }
    const children = (name: string) => tree.get(name)!.commands.map(sub => name + ' ' + sub)
      .sort((a, b) => order.indexOf(slug(a)) - order.indexOf(slug(b)))
    const row = (name: string) => {
      const { link, description } = pages.get(name)!
      return '| ' + link + ' | ' + description + ' |'
    }
    for (const [name, help] of tree) {
      const { source } = pages.get(name)!
      try {
        save(slug(name), source, table(syntax(source, help), 'commands', () => children(name).map(row)))
      } catch (error) {
        throw new Error(locale + ' / ' + name, { cause: error })
      }
    }

    // The full index is another view of the same tree, including nested
    // subcommands. Its introduction, column headings and footer are local.
    const index = readFileSync(join(directory, 'commands.mdx'), 'utf8')
    const header = index.match(/^\| .+\n\| --- \| --- \|$/m)?.[0]
    const other = index.match(/^## .+ \[#other\]$/m)?.[0]
    assert.ok(header && other, 'Missing index headings in ' + locale)
    const sections: string[] = []
    const standalone: string[] = []
    function rows(name: string): string[] {
      return [row(name), ...children(name).flatMap(rows)]
    }
    for (const name of children('nanocl')) {
      const group = children(name)
      if (!group.length) {
        standalone.push(row(name))
        continue
      }
      const { link, description } = pages.get(name)!
      sections.push('## ' + name + ' [#' + name.split(' ')[1] + ']', link + ' · ' + description,
        [header, ...group.flatMap(rows)].join('\n'))
    }
    sections.push(other, [header, ...standalone].join('\n'))
    const body = /^## nanocl [\s\S]*?(?=\n\n\[nanocld\])/m
    assert.match(index, body)
    save('commands', index, index.replace(body, () => sections.join('\n\n')))
  }

  if (changed.size && !write) throw new Error('Run pnpm cli:sync and review ' + [...changed].join(', '))
  // When one translation changes, keep the same timestamp for the whole page.
  const timestamp = Date.now()
  if (write) {
    for (const [file, page] of pending) {
      if (!changed.has(page.slug)) continue
      writeFileSync(file, page.after.replace(/^timestamp: \d+$/m, 'timestamp: ' + timestamp))
    }
  }
  console.log(`nanocl ${nanoclLatestBinaryVersion}: ${tree.size} commands and index in ${locales.length} languages, ${changed.size} updated.`)
}

if (import.meta.main) {
  assert.ok(['--write', '--check'].includes(process.argv[2]), 'Expected --write or --check')
  await synchronize(process.argv[2] === '--write')
}
