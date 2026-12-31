import { DocumentationFrame } from './documentation-layout'
import { SearchBox } from './search-field'
import { InlineSearch } from './documentation-controls'
import { translate } from '@/lib/translate'
import type { Locale } from '@/lib/locales'

export function SearchField({ locale }: { locale: Locale }) {
  return <InlineSearch>
    <SearchBox locale={locale} inline />
  </InlineSearch>
}

export function DocumentationSearch({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(locale, text)
  return <DocumentationFrame locale={locale} path="/search">
    <main id="nextra-skip-nav" tabIndex={-1} className="docs-search">
      <header className="section-heading">
        <span className="eyebrow">{t('Next Hat Docs')}</span>
        <h1>{t('Search documentation')}</h1>
        <p>{t('Search service guides, commands and examples.')}</p>
      </header>
      <SearchField locale={locale} />
    </main>
  </DocumentationFrame>
}
