import assert from 'node:assert/strict'
import test from 'node:test'
import { parseHelp, syntax } from './nanocl-cli.ts'

test('Clap help handles subcommands, inherited arguments, short-only flags and wrapped descriptions', () => {
  const parent = parseHelp(`Usage: nanocl secret create <NAME> <COMMAND>

Commands:
  env   Create an environment secret
  help  Print help

Arguments:
  <NAME>  Name of the secret

Options:
  -h, --help  Print help`)
  assert.deepEqual(parent.commands, ['env'])
  assert.deepEqual(parent.options, [])
  const child = parseHelp(`Usage: nanocl secret create <NAME> env <VALUES>...

Arguments:
  <VALUES>...  List of values`, parent.arguments)
  assert.deepEqual(child.arguments, ['<NAME>', '<VALUES>...'])
  const flags = parseHelp(`Usage: nanocl state logs [OPTIONS] [-- <ARGS>...]

Options:
  -s, --source <SOURCE>
          Path or URL
  -f
  -h, --help  Print help`)
  assert.deepEqual(flags.options, ['-s, --source <SOURCE>', '-f', '-h, --help'])
})

test('localized syntax refreshes are idempotent and require editorial review on added or removed flags', () => {
  const original = '## Syntaxe [#usage]\n\n\`\`\`text\nnanocl ps\n\`\`\`\n\n' +
    '## Options [#options]\n\n| Option | Description |\n| --- | --- |\n' +
    '| `--limit <OLD>` | Nombre de lignes |\n\n[Retour](/fr)'
  const help = parseHelp('Usage: nanocl ps [OPTIONS]\n\nOptions:\n  -l, --limit <LIMIT>  Results')
  const result = syntax(original, help)
  assert.equal(result, original.replace('nanocl ps', 'nanocl ps [OPTIONS]').replace('--limit <OLD>', '-l, --limit <LIMIT>'))
  assert.equal(syntax(result, help), result)
  assert.throws(() => syntax(result, { ...help, options: ['--wide'] }), /translated description/)
  assert.throws(() => syntax(result, { ...help, options: [] }), /obsolete rows/)
})
