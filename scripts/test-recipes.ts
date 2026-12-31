import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { userInfo } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { recipeFiles, statefile } from '../apps/documentation/lib/statefiles.ts'
import { nanoclLatestBinaryVersion } from '../apps/documentation/lib/vars.ts'

const app = resolve(import.meta.dirname, '../apps/documentation')
const socket = 'unix:///run/nanocl/nanocl.sock'

// This job installs a daemon. Never use a developer's current context or a
// persistent runner. Keep this check ahead of any invocation of Docker or nanocl.
export function checkRunner(env: NodeJS.ProcessEnv) {
  assert.ok(env.GITHUB_ACTIONS === 'true' && env.RUNNER_ENVIRONMENT === 'github-hosted' &&
    env.RUNNER_OS === 'Linux' && env.RUNNER_ARCH === 'X64' && env.RUNNER_TEMP,
  'Recipes require a disposable GitHub-hosted Linux x64 runner')
  assert.ok(!env.DOCKER_HOST && !env.DOCKER_CONTEXT && !env.NANOCL_HOST, 'Refusing a preselected host')
  const engine = env.RECIPE_DOCKER_SOCKET
  assert.ok(engine && /^unix:\/\/\/[^\s]+$/.test(engine), 'Missing local Docker socket from setup-docker-action')
  return { temp: env.RUNNER_TEMP, engine }
}

export function checkDockerApi(api: string) {
  const match = /^1\.(\d+)$/.exec(api)
  assert.ok(match && Number(match[1]) >= 53, 'Nanocl 0.19.0 requires Docker API 1.53 (Docker Engine 29.2 or newer)')
}

type Change = { kind: string; name: string; action: string; orphan: boolean }
type ExpectedChange = [kind: 'cargo' | 'secret' | 'resource', name: string, action: 'create' | 'update']

export function checkPlan(plan: { schema_version: number; items: Change[] }, expected: ExpectedChange[]) {
  assert.equal(plan.schema_version, 1)
  assert.ok(plan.items.every(item => !item.orphan), 'Unexpected orphan')
  const changes = plan.items.filter(item => item.action !== 'unchanged')
    .map(item => [item.kind, item.name, item.action])
  assert.deepEqual(changes, expected, 'Unexpected deployment plan')
}

export function checkResult(stream: string) {
  const result = stream.trim().split('\n').map(line => JSON.parse(line)).findLast(event => event.type === 'result')
  assert.ok(result?.schema_version === 1 && result.success === true, 'Missing successful Statefile result')
}

async function until<T>(message: string, poll: () => T | undefined, timeout = 120_000) {
  const deadline = Date.now() + timeout
  do {
    const result = poll()
    if (result !== undefined) return result
    await delay(1500)
  } while (Date.now() < deadline)
  throw new Error('Timed out waiting for ' + message)
}

async function main() {
  const { temp, engine } = checkRunner(process.env)
  for (const path of ['/run/nanocl', '/etc/nanocl', '/var/lib/nanocl']) {
    assert.ok(!existsSync(path), 'Existing Nanocl installation at ' + path)
  }
  const cwd = mkdtempSync(join(temp, 'recipes-'))
  const env = {
    PATH: process.env.PATH, HOME: cwd, NO_COLOR: '1', LANG: 'C',
    DOCS_PG_PASSWORD: randomBytes(32).toString('hex')
  }
  // Restrict child environment and diagnostics. Rendered Secret data and
  // command output must not end up in the Actions log, even on failure.
  function run(binary: string, args: string[], optional = false) {
    const result = spawnSync(binary, args, {
      cwd, env, encoding: 'utf8', timeout: args[0] === 'install' ? 480_000 : 240_000,
      maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']
    })
    if (result.status !== 0) {
      if (optional) return ''
      throw new Error(`${binary} ${args.slice(0, 4).join(' ')} failed (${result.status ?? result.signal ?? 'unavailable'})`)
    }
    return result.stdout.trim()
  }
  const docker = (...args: string[]) => run('docker', ['--host', engine, ...args])
  const cli = (...args: string[]) => run('nanocl', ['--host', socket, ...args])
  const exec = (id: string, ...args: string[]) => cli('exec', id, '--', ...args)
  checkDockerApi(docker('version', '--format', '{{.Server.APIVersion}}'))
  assert.equal(docker('ps', '--all', '--quiet'), '', 'Runner already has containers')
  assert.ok(!docker('volume', 'ls', '--quiet').split('\n').includes('docs-pgdata'))
  assert.equal(run('nanocl', ['--version']), 'nanocl ' + nanoclLatestBinaryVersion)
  const group = run('id', ['-gn', userInfo().username])
  console.log('Installing Nanocl on the disposable runner')
  run('nanocl', ['install', '--json', '--group', group, '--template', join(temp, 'installer.yml'),
    '--docker-host', engine, '--daemon-hosts', socket])
  const version = await until('the local daemon', () => run('nanocl', ['--host', socket, 'version'], true) || undefined)
  const daemon = version.split('=== [nanocld] ===')[1]
  assert.ok(daemon?.includes('Version: ' + nanoclLatestBinaryVersion) && daemon.includes('Channel: stable'),
    'Expected the matching stable daemon')
  // The socket answers before the scheduler has received the first capacity sample.
  console.log('Waiting for the first node metrics')
  await until('the first node metrics', () =>
    run('nanocl', ['--host', socket, 'metric', 'list', '--wide'], true).includes('nanocl.io/metrs') || undefined)

  const processes = () => cli('ps', '--namespace', 'global', '--kind', 'cargo', '--quiet').split('\n').filter(Boolean)
  const healthy = async (count: number) => until('a healthy replica', () => {
    const ids = processes()
    if (ids.length < count) return
    const process = ids.find(id => run('docker', ['--host', engine, 'inspect', '--type', 'container',
      '--format', '{{if .State.Health}}{{.State.Health.Status}}{{end}}', id], true) === 'healthy')
    return process && docker('inspect', '--type', 'container', '--format', '{{.Id}}', process)
  })
  const get = async (port: number, path: string, status = 200) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'error', signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, status)
    return (await response.text()).trim()
  }

  // The getting-started guide promises a working loopback route and a clean
  // second diff. A kind with an explicit version used to fail the second check.
  const starter = 'get-started/deployment'
  const starterFile = recipeFiles.get(starter)!
  writeFileSync(join(cwd, starterFile), statefile(starter, app), { mode: 0o600 })
  const web = (action: string, ...args: string[]) => cli('state', action, '-s', starterFile, ...args)
  console.log('Checking the local proxy and the second diff')
  checkPlan(JSON.parse(web('diff', '--json')), [
    ['cargo', 'global.docs-web', 'create'],
    ['resource', 'docs-web.test', 'create']
  ])
  try {
    checkResult(web('apply', '--yes', '--json'))
    await until('the local Nginx route', () => run('curl', [
      '--noproxy', '*', '-fsS', '--max-time', '5', '--resolve', 'docs-web.test:80:127.0.0.1', 'http://docs-web.test/'
    ], true).includes('Welcome to nginx') || undefined)
    checkPlan(JSON.parse(web('diff', '--json')), [])
    assert.match(web('diff', '--summary'), /No changes\./)
  } finally {
    checkResult(web('remove', '--yes', '--json'))
    await until('starter cleanup', () => !processes().length || undefined)
  }
  console.log('Local proxy passed')

  const recipes = {
    postgresql: 'global.docs-postgres',
    redis: 'global.docs-redis',
    nodejs: 'global.docs-node',
    'frontend-backend': 'global.docs-stack'
  }
  for (const [recipe, cargo] of Object.entries(recipes)) {
    console.log('Checking ' + recipe)
    const key = 'recipes/' + recipe
    const content = statefile(key, app)
    const filename = recipeFiles.get(key)!
    const path = join(cwd, filename)
    writeFileSync(path, content, { mode: 0o600 })
    const state = (action: string, ...args: string[]) => cli('state', action, '-s', filename, ...args)
    let deployed = false
    async function apply(phase: 'first' | 'recreate' | 'update') {
      const plan = JSON.parse(state('diff', '--json'))
      const expected: ExpectedChange[] = [['cargo', cargo, phase === 'update' ? 'update' : 'create']]
      if (recipe === 'postgresql' && phase === 'first') expected.unshift(['secret', 'docs.pg', 'create'])
      checkPlan(plan, expected)
      console.log('Applying ' + filename + ' (' + phase + ')')
      deployed = true
      checkResult(state('apply', '--yes', '--json'))
      console.log('Waiting for ' + cargo + ' to become healthy')
      const id = await healthy(recipe === 'frontend-backend' ? 2 : 1)
      state('status')
      return id
    }
    try {
      assert.deepEqual(processes(), [])
      const id = await apply('first')
      if (recipe === 'postgresql') {
        const sql = (process: string, query: string) => exec(process, 'psql', '-X', '-U', 'postgres', '-d', 'app', '-v', 'ON_ERROR_STOP=1', '-Atc', query)
        sql(id, 'CREATE TABLE probe (id integer PRIMARY KEY); INSERT INTO probe VALUES (42);')
        console.log('Stopping PostgreSQL and keeping its volume')
        cli('cargo', 'stop', cargo)
        // A stopped process can still be listed with status "exited".
        await until('PostgreSQL shutdown', () => !docker('ps', '--filter', 'id=' + id, '--quiet') || undefined)
        cli('cargo', 'remove', '--skip-confirm', cargo)
        const replacement = await apply('recreate')
        assert.notEqual(replacement, id)
        assert.equal(sql(replacement, 'SELECT id FROM probe;'), '42')
      } else if (recipe === 'redis') {
        const redis = (...args: string[]) => exec(id, 'redis-cli', ...args)
        assert.equal(redis('PING'), 'PONG')
        assert.equal(redis('SET', 'docs:ping', 'hello', 'EX', '30'), 'OK')
        assert.equal(redis('GET', 'docs:ping'), 'hello')
        const ttl = Number(redis('TTL', 'docs:ping'))
        assert.ok(ttl > 0 && ttl <= 30)
        await until('Redis expiration', () => redis('TTL', 'docs:ping') === '-2' || undefined, 45_000)
        assert.equal(redis('EXISTS', 'docs:ping'), '0')
      } else if (recipe === 'nodejs') {
        assert.equal(await get(18081, '/health'), 'ok')
        assert.deepEqual(JSON.parse(await get(18081, '/api')), { version: 'v1' })
        await get(18081, '/missing', 404)
        writeFileSync(path, content.replace("version: 'v1'", "version: 'v2'"))
        await apply('update')
        assert.deepEqual(JSON.parse(await get(18081, '/api')), { version: 'v2' })
      } else {
        assert.match(await get(18082, '/'), /fetch\('\/api'\)/)
        assert.deepEqual(JSON.parse(await get(18082, '/api')), { version: 'v1' })
        assert.deepEqual(JSON.parse(exec(id, 'wget', '-qO-', 'http://127.0.0.1:3000/api')), { version: 'v1' })
        exec(id, 'nginx', '-t')
      }
    } finally {
      if (deployed) {
        console.log('Removing ' + filename)
        checkResult(state('remove', '--yes', '--json'))
        await until('recipe cleanup', () => !processes().length || undefined)
      }
    }
    console.log(recipe + ' passed')
  }
}

if (import.meta.main) await main()
