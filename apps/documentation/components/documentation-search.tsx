import { Search } from 'nextra/components'
import { InlineSearch } from './documentation-controls'
import { translate } from '@/lib/translate'
import type { Locale } from '@/lib/locales'

export function SearchField({ locale }: { locale: Locale }) {
  const t = (text: string) => translate(locale, text)
  return <InlineSearch>
    <Search
      aria-label={t('Search documentation')}
      placeholder={t('Search documentation…')}
      emptyResult={t('No results found.')}
      errorText={t('Search failed.')}
      loading={t('Searching…')}
    />
  </InlineSearch>
}

export function DocumentationSearch({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(locale, text)
  return <main id="nextra-skip-nav" tabIndex={-1} className="docs-search">
    <header className="section-heading">
      <span className="eyebrow">{t('Next Hat Docs')}</span>
      <h1>{t('Search documentation')}</h1>
      <p>{t('Search guides, commands, examples, and release notes.')}</p>
    </header>
    <SearchField locale={locale} />
  </main>
}
