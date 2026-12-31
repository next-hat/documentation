import { daemonVersions, nanoclMajorVersion } from './vars.ts'

export const nanoclRoot = '/open-source/nanocl'
export const versions = [
  { id: nanoclMajorVersion, root: nanoclRoot, status: 'Stable' },
  { id: '0.18', root: nanoclRoot + '/0.18', status: 'Previous' },
  { id: 'nightly', root: nanoclRoot + '/nightly', status: '' }
] as const

export function containsRoute(root: string, path: string) {
  return path === root || path.startsWith(root + '/')
}

// The landing page of every open-source project owns its own navigation.
export function productRoot(path: string) {
  return path.match(/^\/(?:platform|guides|open-source\/[^/]+)(?=\/|$)/)?.[0]
}

export function productName(root: string) {
  return root.split('/').at(-1)!.split('-').map(word => word.replace(/^./, c => c.toUpperCase())).join(' ')
}

export function nanoclVersion(path: string) {
  if (productRoot(path) !== nanoclRoot) return
  // Archived API specifications have their own version, without a separate
  // handbook. Keep them out of searches scoped to the current release.
  const api = path.match(/\/references\/api\/v(\d+\.\d+)$/)?.[1]
  if (api && daemonVersions.includes(api) && !versions.some(version => version.id === api)) {
    return { id: api, root: nanoclRoot, status: 'HTTP API' }
  }
  return versions.find(version => version.root !== nanoclRoot && containsRoute(version.root, path)) ?? versions[0]
}

export function apiRoute(version: string) {
  const root = versions.find(item => item.id === version)?.root ?? nanoclRoot
  return `${root}/references/api/v${version}`
}

// Older and development versions have a smaller editorial inventory. Keep
// readers in the same chapter when the exact article does not exist.
export function versionLinks(path: string, routes: Set<string>) {
  const current = nanoclVersion(path)
  if (!current) return []
  const choices = versions.some(version => version.id === current.id) ? versions : [...versions, current]
  return choices.map(version => {
    let relative = path.slice(current.root.length)
    if (relative.startsWith('/references/api/v') && version !== current) {
      relative = version.id === 'nightly' ? '/references/api' : '/references/api/v' + version.id
    }
    while (relative && !routes.has(version.root + relative)) {
      relative = relative.slice(0, relative.lastIndexOf('/'))
    }
    return { ...version, path: version.root + relative, current: version === current }
  })
}
