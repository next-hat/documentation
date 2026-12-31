import type { Metadata } from 'next'
import { Layout, Footer, LastUpdated } from 'nextra-theme-docs'
import { Head } from 'nextra/components'
import { SearchBox } from './search-field'
import { getPageMap } from 'nextra/page-map'
import type { PageMapItem } from 'nextra'
import { nanoclVersion, productRoot, versionLinks, versions } from '@/lib/documentation-routes'
import { DocumentationHeader } from './documentation-header'
import { translate } from '@/lib/translate'
import { localePath, dateLocales, translatedLocales, type Locale } from '@/lib/locales'
import { blogFeeds, pageMetadata, serializeJsonLd, siteSchema, SITE_URL } from '@/lib/seo'
import { documentRoutes, getSeoPage } from '@/lib/seo-content'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import 'nextra-theme-docs/style.css'
import '@/app/globals.css'

export function documentationMetadata(locale: Locale): Metadata {
 return {
  ...pageMetadata(getSeoPage(localePath('/', locale))),
  metadataBase: new URL(SITE_URL),
  title: { default: translate(locale, 'Next Hat Documentation'), template: '%s — Next Hat Docs' },
  applicationName: 'Next Hat Docs',
  publisher: 'Next Hat', creator: 'Next Hat',
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  icons: { icon: { url: '/img/logo3.png', type: 'image/png' }, apple: '/img/logo3.png' },
  alternates: { types: blogFeeds }
 }
}

export function DocumentationLayout({ children, locale }: { children: React.ReactNode; locale: Locale }) {
  return <html lang={locale} dir="ltr" suppressHydrationWarning>
    <Head color={{ hue: { light: 17.5, dark: 24.6 }, saturation: { light: 88.3, dark: 95 }, lightness: { light: 40.4, dark: 53.1 } }} backgroundColor={{ light: "rgb(253, 253, 252)", dark: "rgb(0, 0, 0)" }} />
    <body>
      <script defer src="https://analytics.next-hat.com/script.js" data-website-id="4573c95a-5bb4-48c8-aff5-a52ef0545de9" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteSchema(locale)) }} />
      {children}
    </body>
  </html>
}

// Show the current subcommand beside its parent without listing 100+ commands
// or modifying Nextra's shared map for other pages.
function showCurrentCommand(items: PageMapItem[], route: string): PageMapItem[] {
  const name = route.split('/').at(-1)!
  return items.map(item => {
    if ('children' in item && route.startsWith(item.route + '/')) {
      return { ...item, children: showCurrentCommand(item.children, route) }
    }
    if ('data' in item) {
      const meta = item.data[name]
      if (typeof meta === 'object' && meta.display === 'hidden') {
        return { data: { ...item.data, [name]: getSeoPage(route).title } }
      }
    }
    return item
  })
}

// Resolve the current subtree on the server. Nextra uses this same map for
// the sidebar, mobile drawer, breadcrumbs and previous/next links.
export async function DocumentationFrame({ children, locale, path }: {
  children: React.ReactNode
  locale: Locale
  path: string
}) {
  const t = (text: string) => translate(locale, text)
  const product = productRoot(path)
  const version = nanoclVersion(path)
  const root = version?.root ?? product ?? (path === '/open-source' ? path : '/')
  const [pages, projects] = await Promise.all([
    getPageMap(localePath(root, locale)), getPageMap(localePath('/open-source', locale))
  ])
  const chapter = path.includes('/references/cli/nanocl-') ? showCurrentCommand(pages, localePath(path, locale)) : pages
  const pageMap = chapter.filter(item => {
    if (!('name' in item)) return true
    if (version?.root === versions[0].root && versions.slice(1).some(other => other.id === item.name)) return false
    return !translatedLocales.some(language => language === item.name)
  }).map(item => {
    if (product && 'data' in item) {
      // Start with just the current chapter expanded, including on mobile.
      return { data: { ...item.data, '*': { theme: { collapsed: true } } } }
    }
    // The global directories link to each product without expanding its manual.
    if (!product && 'children' in item) {
      const { children: _, ...link } = item
      return { ...link, frontMatter: {} }
    }
    return item
  })
  const products = [
    { path: '/platform', label: 'Next Hat Platform' },
    ...projects.flatMap(item => 'children' in item
      ? [{ path: '/open-source/' + item.name, label: String('title' in item ? item.title : item.name) }] : []),
    { path: '/guides', label: t('Guides') }
  ]
  const choices = versionLinks(path, documentRoutes).map(({ path, id, status, current }) => ({
    href: localePath(path, locale), name: id === 'nightly' ? 'Nightly' : id, status: status && t(status), current
  }))
  return <Layout pageMap={pageMap}
    navbar={<DocumentationHeader locale={locale} products={products} versions={choices} labels={{
      product: t('Switch product'), version: t('Change Nanocl version'), docs: t('Documentation'), platform: t('Cloud services'), search: t('Search documentation'), sections: t('Sections'), openSource: t('Open source'), guides: t('Guides'), references: t('References'), blog: t('Blog'), language: t('Change language'), theme: { toggle: t('Toggle theme'), light: t('Light'), dark: t('Dark'), system: t('System') } }} />}
    footer={<Footer className="docs-container">
      <div className="site-footer">
        <a href="https://next-hat.com" className="footer-brand">Next Hat</a>
        <nav aria-label={t('Footer')}>
          <a href="https://next-hat.com/console">Console</a>
          <a href="https://next-hat.com/oss">{t('Open-source tools')}</a>
          <a href="https://status.next-hat.com/">{t('Service status')}</a>
          <a href="https://next-hat.com/blog">{t('Blog')}</a>
          <a href="https://github.com/next-hat/documentation">GitHub</a>
          <a href="https://discord.gg/WV4Aac8uZg">{t('Community')}</a>
        </nav>
        <span>© {new Date().getFullYear()} {t('Next Hat & contributors')}</span>
      </div>
    </Footer>}
    docsRepositoryBase="https://github.com/next-hat/documentation/tree/master/apps/documentation"
    editLink={t('Edit this page on GitHub')}
    feedback={{ content: t('Suggest an improvement'), labels: 'documentation' }}
    sidebar={{ defaultMenuCollapseLevel: 1, autoCollapse: true }}
    toc={{ title: t('On this page'), backToTop: t('Scroll to top') }}
    search={<SearchBox locale={locale} />}
    lastUpdated={<LastUpdated locale={dateLocales[locale]}>{t('Last updated on')}</LastUpdated>}
    darkMode={false}
    nextThemes={{ defaultTheme: 'system', storageKey: 'next-hat-docs-theme' }}>
    {children}
  </Layout>
}
