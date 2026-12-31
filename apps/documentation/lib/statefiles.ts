import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { nanoclMajorVersion, ncproxyMajorVersion, ncdnsMajorVersion } from './vars.ts'

// These names match the commands readers run after saving each file.
export const recipeFiles = new Map([
  ['get-started/deployment', 'Statefile.yml'],
  ['get-started/proxy', 'proxy.yml'],
  ['recipes/postgresql', 'postgresql.yml'],
  ['recipes/redis', 'redis.yml'],
  ['recipes/nodejs', 'nodejs.yml'],
  ['recipes/frontend-backend', 'stack.yml'],
  ['recipes/registry-secret', 'registry-secret.yml'],
  ['recipes/private-deployment', 'site.yml']
])

const examples = new Set([
  'advanced/args', 'advanced/context', 'advanced/secret-env', 'advanced/secret-tls-cargo',
  'advanced/substate', 'advanced/vm-proxy', 'advanced/vm', 'advanced/vpn-cargo',
  ...recipeFiles.keys()
])

export function statefile(example: string, app = process.cwd()) {
  if (!examples.has(example)) throw new Error(`Unknown Statefile example: ${example}`)
  return readFileSync(join(app, 'examples', example + '.yml'), 'utf8')
    .replaceAll('$NANOCL_VERSION', 'v' + nanoclMajorVersion)
    .replaceAll('$NCPROXY_VERSION', 'v' + ncproxyMajorVersion)
    .replaceAll('$NCDNS_VERSION', 'v' + ncdnsMajorVersion)
}

export function recipeDownload(filename: string) {
  return `/downloads/nanocl/${nanoclMajorVersion}/${filename}`
}
