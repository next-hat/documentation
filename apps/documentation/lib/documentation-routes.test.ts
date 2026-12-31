import assert from 'node:assert/strict'
import test from 'node:test'
import { apiRoute, containsRoute, nanoclRoot, nanoclVersion, productRoot, versionLinks, versions } from './documentation-routes.ts'
import { prioritize, searchDocumentation, searchHit } from './documentation-search.ts'
import { locales, localePath, routeLocale } from './locales.ts'

test('each product owns its references and its version navigation', () => {
  for (const root of ['/open-source/nanocl', '/open-source/nitka', '/open-source/another-project', '/platform']) {
    assert.equal(productRoot(root + '/references/api'), root)
  }
  assert.equal(productRoot('/open-source'), undefined)
  assert.equal(productRoot('/platforms'), undefined)
  assert.equal(containsRoute('/open-source/nanocl', '/open-source/nanocl-console'), false)
  assert.equal(nanoclVersion('/open-source/nitka/references'), undefined)
  assert.deepEqual(versionLinks('/platform/references', new Set()), [])
  assert.equal(apiRoute('0.18'), nanoclRoot + '/0.18/references/api/v0.18')
  assert.equal(apiRoute('0.19'), nanoclRoot + '/references/api/v0.19')
  const archived = apiRoute('0.17')
  const links = versionLinks(archived, new Set([archived, apiRoute('0.19')]))
  assert.equal(links.find(link => link.current)?.id, '0.17')
  assert.equal(links.find(link => link.id === '0.19')?.path, apiRoute('0.19'))
})

test('the version picker retains the nearest existing chapter and the language', () => {
  const routes = new Set(versions.flatMap(({ root }) => [root, root + '/installation', root + '/references/cli', root + '/references/api']))
  const command = nanoclRoot + '/references/cli/nanocl-state'
  routes.add(command)
  routes.add(apiRoute('0.18'))
  routes.add(apiRoute('0.19'))
  for (const locale of locales) {
    for (const page of [command, apiRoute('0.18'), nanoclRoot + '/nightly/installation']) {
      const links = versionLinks(routeLocale(localePath(page, locale)).path, routes)
      assert.equal(links.length, versions.length)
      assert.equal(links.find(item => item.current)?.path, page)
      for (const item of links) {
        assert.equal(routeLocale(localePath(item.path, locale)).locale, locale)
        assert.ok(routes.has(item.path))
        assert.equal(nanoclVersion(item.path)?.id, item.id)
        if (page === command && !item.current) assert.equal(item.path, item.root + '/references/cli')
        if (page === apiRoute('0.18') && item.id !== 'nightly') assert.equal(item.path, apiRoute(item.id))
      }
    }
  }
})

test('search excerpts avoid repeated headings without trimming parts of other words', () => {
  assert.equal(searchHit('Registry', '/', 'Registry Registry. Push images.', 'Registry').excerpt, 'Push images.')
  assert.deepEqual(searchHit('Registry', '/', 'TLS. Check the certificate', 'TLS'),
    { title: 'Registry', url: '/', heading: 'TLS', excerpt: 'Check the certificate' })
  assert.equal(searchHit('A', '/', 'Apple').excerpt, 'Apple')
  assert.equal(searchHit('部署', '/', '部署。安装示例').excerpt, '安装示例')
})

test('search gives the current product and edition priority without hiding other matches', async () => {
  const pool = Array.from({ length: 60 }, (_, i) => String(i))
  assert.deepEqual(prioritize(pool.slice(30), pool, key => key), [...pool.slice(30, 48), ...pool.slice(0, 6)])
  for (const locale of locales) {
    const pages = ['/platform/registry', nanoclRoot, nanoclRoot + '/0.18/references/cli', '/open-source/nitka']
      .map(url => ({ title: 'Registry', url: localePath(url, locale), excerpt: 'TLS' }))
    const stable = await searchDocumentation('registry TLS', nanoclRoot + '/0.18', pages)
    assert.deepEqual(stable, [pages[2], pages[0], pages[1], pages[3]])
    assert.deepEqual(await searchDocumentation('registry', '/', pages), pages)
    assert.deepEqual(await searchDocumentation('inconnu', nanoclRoot, pages), [])
  }
})

test('exact titles rise within their product and edition while related results stay in order', async () => {
  for (const locale of locales) {
    const hit = (path: string, title: string) => ({
      url: localePath(nanoclRoot + path, locale), title, excerpt: 'nanocl stats'
    })
    const current = hit('/references/cli/nanocl-stats', 'nanocl stats')
    const related = hit('/references/cli/nanocl-state-status#usage', 'nanocl state status')
    const archive = hit('/0.18/references/cli#commands', 'Commands')
    const guide = hit('/operations/automation', 'Automation')
    const pages = [related, archive, guide, current]
    for (const query of ['nanocl stats', 'NANOCL   STATS']) {
      assert.deepEqual(await searchDocumentation(query, nanoclRoot, pages), [current, related, guide, archive])
      assert.deepEqual(await searchDocumentation(query, nanoclRoot + '/0.18', pages), [archive, current, related, guide])
      assert.deepEqual(await searchDocumentation(query, '/', pages), [current, related, archive, guide])
    }
    assert.deepEqual(pages, [related, archive, guide, current])
  }
})
