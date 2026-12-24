import { generateStaticParamsFor } from 'nextra/pages'
import { localePath, type Locale } from '@/lib/locales'
import { getSeoPage } from '@/lib/seo-content'
import { pageMetadata } from '@/lib/seo'
import { DocumentationPage } from '@/components/documentation-page'
import { DocumentationSearch } from '@/components/documentation-search'

type TranslatedLocale = Exclude<Locale, 'en'>

export async function generateTranslatedStaticParams(locale: TranslatedLocale) {
  const content = (await generateStaticParamsFor('mdxPath')())
    .filter(({ mdxPath }) => mdxPath[0] === locale)
    .map(({ mdxPath }) => ({ mdxPath: mdxPath.slice(1) }))
  return [...content, { mdxPath: ['search'] }]
}

export function translatedPageMetadata(locale: TranslatedLocale, mdxPath: string[] = []) {
  return { ...pageMetadata(getSeoPage(localePath(`/${mdxPath.join('/')}`, locale))), ...(mdxPath[0] === 'search' ? { robots: { index: false, follow: true } } : {}) }
}

export async function TranslatedPage({ locale, mdxPath = [] }: { locale: TranslatedLocale; mdxPath?: string[] }) {
  const path = mdxPath.join('/')
  if (path === 'search') return <DocumentationSearch locale={locale} />
  return <DocumentationPage locale={locale} mdxPath={mdxPath} />
}
