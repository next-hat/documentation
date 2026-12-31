import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { parse } from 'yaml'
import { checkDockerApi, checkPlan, checkResult, checkRunner } from './test-recipes.ts'
import { recipeFiles, statefile } from '../apps/documentation/lib/statefiles.ts'
import { locales, localePath } from '../apps/documentation/lib/locales.ts'
import { nanoclRoot, versions } from '../apps/documentation/lib/documentation-routes.ts'
import vars, { nanoclMajorVersion } from '../apps/documentation/lib/vars.ts'

test('the recipe runner refuses local, self-hosted and remote Docker environments', () => {
  const hosted = {
    GITHUB_ACTIONS: 'true', RUNNER_ENVIRONMENT: 'github-hosted', RUNNER_OS: 'Linux', RUNNER_ARCH: 'X64',
    RUNNER_TEMP: '/tmp/test', RECIPE_DOCKER_SOCKET: 'unix:///tmp/test/docker.sock'
  }
  assert.deepEqual(checkRunner(hosted), { temp: hosted.RUNNER_TEMP, engine: hosted.RECIPE_DOCKER_SOCKET })
  assert.throws(() => checkRunner({}), /disposable/)
  assert.throws(() => checkRunner({ ...hosted, RUNNER_ENVIRONMENT: 'self-hosted' }), /disposable/)
  for (const key of ['DOCKER_HOST', 'DOCKER_CONTEXT', 'NANOCL_HOST']) {
    assert.throws(() => checkRunner({ ...hosted, [key]: 'other' }), /preselected/)
  }
  for (const socket of ['', 'tcp://127.0.0.1:2375', 'unix://other/daemon', 'ssh://remote']) {
    assert.throws(() => checkRunner({ ...hosted, RECIPE_DOCKER_SOCKET: socket }), /local Docker socket/)
  }
})

test('the 0.19 installer requires Docker API 1.53', () => {
  checkDockerApi('1.53')
  checkDockerApi('1.57')
  for (const api of ['1.52', '1.9', '', 'unknown']) assert.throws(() => checkDockerApi(api), /API 1\.53/)
})

test('the deployment plan may only touch the named recipe objects', () => {
  const items = [
    { kind: 'namespace', name: 'global', action: 'unchanged', orphan: false },
    { kind: 'secret', name: 'docs.pg', action: 'create', orphan: false },
    { kind: 'cargo', name: 'global.docs-postgres', action: 'create', orphan: false }
  ]
  const plan = { schema_version: 1, items }
  const verify = () => checkPlan(plan, [
    ['secret', 'docs.pg', 'create'],
    ['cargo', 'global.docs-postgres', 'create']
  ])
  verify()
  items[2].orphan = true
  assert.throws(verify, /orphan/)
  items[2].orphan = false
  items[1].action = 'remove'
  assert.throws(verify, /plan/)
  assert.throws(() => checkResult('{"type":"item","success":true}'), /result/)
  const success = '{"schema_version":1,"type":"result","success":true}'
  checkResult('{"type":"summary"}\n' + success + '\n')
  assert.throws(() => checkResult(success + '\n{"schema_version":1,"type":"result","success":false}'), /result/)
})

test('the installer and release links match CI in every language and keep Nightly separate', () => {
  const root = resolve(import.meta.dirname, '..')
  const workflow = readFileSync(join(root, '.github/workflows/recipes.yml'), 'utf8')
  const job = parse(workflow).jobs.recipes
  assert.equal(job['runs-on'], 'ubuntu-24.04')
  assert.equal(versions[0].status, 'Stable')
  assert.ok(workflow.includes(vars.nanoclLinuxTarballUrl))
  assert.ok(workflow.includes(vars.nanoclChecksums.linux + '  nanocl.tar.gz'))
  assert.ok(workflow.includes(vars.nanoclSourceRevision + '/installer.yml'))
  assert.ok(workflow.includes('steps.engine.outputs.sock'))
  const digest = workflow.match(/[a-f0-9]{64}  installer\.yml/)?.[0]
  assert.ok(digest)
  for (const locale of locales) {
    const dir = join(root, 'apps/documentation/content', localePath(nanoclRoot, locale))
    const read = (file: string) => readFileSync(join(dir, file + '.mdx'), 'utf8')
    for (const page of ['index', 'linux', 'macos', 'windows']) {
      const source = read('installation/' + page)
      assert.ok(source.includes('(' + vars.nanoclReleaseUrl + ')'))
      assert.ok(!source.includes('nanocl-' + vars.nanoclLatestBinaryVersion + '-nightly'))
    }
    const daemon = read('installation/daemon')
    assert.ok(daemon.includes(vars.nanoclSourceRevision + '/installer.yml'))
    assert.ok(daemon.includes(digest))
    const nightly = read('nightly/installation')
    assert.ok(nightly.includes('-nightly/'))
    assert.ok(!nightly.includes(vars.nanoclChecksums.linux) && !nightly.includes(digest))
  }
})

test('the local HTTP examples select the registered proxy version and leave a clean diff', () => {
  const app = resolve(import.meta.dirname, '../apps/documentation')
  const deployment = parse(statefile('get-started/deployment', app))
  const rule = parse(statefile('get-started/proxy', app))
  assert.deepEqual(deployment.Resources, rule.Resources)
  assert.equal(rule.Resources[0].Kind, 'ncproxy.io/rule')
  assert.equal(rule.Resources[0].Data.Rules[0].Network, 'Local')
  const resource = { kind: 'resource', name: 'docs-web.test', action: 'unchanged', orphan: false }
  const plan = { schema_version: 1, items: [resource] }
  checkPlan(plan, [])
  resource.action = 'update'
  assert.throws(() => checkPlan(plan, []), /plan/)
})

test('downloaded recipes use the current schema and keep database credentials out of the YAML', () => {
  const root = resolve(import.meta.dirname, '..')
  const app = join(root, 'apps/documentation')
  for (const [example, filename] of recipeFiles) {
    const yaml = statefile(example, app)
    assert.equal(parse(yaml).ApiVersion, 'v' + nanoclMajorVersion, filename)
    assert.doesNotMatch(yaml, /\$(NANOCL|NCPROXY|NCDNS)_VERSION/)
  }
  assert.throws(() => statefile('../package.json', app), /Unknown/)
  const pg = parse(statefile('recipes/postgresql', app))
  assert.deepEqual(pg.Secrets[0].Data, ['POSTGRES_PASSWORD=${{ Envs.DOCS_PG_PASSWORD }}'])
  assert.deepEqual(pg.Cargoes[0].Containers[0].Secrets, [pg.Secrets[0].Name])
})
