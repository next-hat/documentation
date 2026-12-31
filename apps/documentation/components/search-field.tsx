import { routeLocale, type Locale } from '@/lib/locales'
import { seoPages } from '@/lib/seo-content'
import { translate } from '@/lib/translate'
import { ProductSearch } from './product-search'

export function SearchBox({ locale, inline = false }: { locale: Locale; inline?: boolean }) {
  const t = (text: string) => translate(locale, text)
  const developmentPages = process.env.NODE_ENV === 'development'
    ? seoPages.filter(page => routeLocale(page.path).locale === locale && routeLocale(page.path).path !== '/search')
        .map(page => ({ url: page.path, title: page.title, excerpt: page.description }))
    : undefined
  return <ProductSearch developmentPages={developmentPages} labels={{
    search: t('Search documentation'), placeholder: inline ? t('Search documentation…') : t('Search…'),
    empty: t('No results found.'), error: t('Search failed.'), loading: t('Searching…'),
    global: t('Search all products'), local: t('Prioritize this product'),
    guides: t('Guides'), docs: t('Documentation')
  }} />
}
