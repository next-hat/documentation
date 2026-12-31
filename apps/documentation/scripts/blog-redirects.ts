// Blog posts moved to the Platform. Keep the same URLs for Next dev, preview and Nginx.
export const blogArticles = [
  '/blog/nanocl-0.14',
  '/blog/nanocl-0.15',
  '/blog/nanocl-0.16',
  '/blog/automating-deployment-with-github-actions-and-nanocl',
  '/blog/your-own-private-internet-with-nanocl-and-wireguard',
  '/blog/nanocl-0.17',
  '/blog/nanocl-0.18'
]

const routes = new Map([
  ['/blog', '/blog'],
  ['/blog/archive', '/blog'],
  ['/blog/authors', '/blog'],
  ['/blog/tags', '/blog'],
  ['/blog/tags/nanocl', '/blog'],
  ['/blog/tags/release', '/blog#releases'],
  ['/blog/tags/docker', '/blog#guides'],
  ['/blog/tags/devops', '/blog#guides']
])

for (const route of blogArticles) {
  routes.set(route, route)
  if (route.startsWith('/blog/nanocl-')) routes.set('/blog/tags/' + route.slice('/blog/nanocl-'.length).replace('.', '-'), route)
}
for (const tag of ['wireguard', 'vpn', 'security', 'self-hosted', 'networking', 'privacy', 'cloud']) {
  routes.set('/blog/tags/' + tag, '/blog/your-own-private-internet-with-nanocl-and-wireguard')
}
for (const tag of ['ci-cd', 'github-actions', 'automation', 'deployment', 'open-source', 'cloud-infrastructure', 'software-development']) {
  routes.set('/blog/tags/' + tag, '/blog/automating-deployment-with-github-actions-and-nanocl')
}

export const blogRedirects = new Map<string, string>()
for (const prefix of ['', '/fr', '/ru', '/ja', '/zh-Hans']) {
  for (const [source, path] of routes) {
    blogRedirects.set(prefix + source, 'https://next-hat.com' + path)
    blogRedirects.set('/social' + prefix + source + '.png', 'https://next-hat.com/social' + path.split('#')[0] + '.png')
  }
  for (const name of ['atom.xml', 'rss.xml', 'feed.json']) {
    blogRedirects.set(prefix + '/blog/' + name, 'https://next-hat.com/blog/' + name)
  }
}

if (import.meta.main) {
  for (const [source, destination] of blogRedirects) {
    const { pathname, hash } = new URL(destination)
    // Platform cards have a strict canonical URL. Keep tracking arguments on
    // pages and feeds, before the optional filter fragment.
    const query = source.startsWith('/social/') ? '' : '$is_args$args'
    const aliases = [source, source + '/']
    if (!/\.(?:png|xml|json)$/.test(source)) aliases.push(source + '.html')
    for (const path of aliases) console.log(`${path} "${pathname}${query}${hash}";`)
  }
}
