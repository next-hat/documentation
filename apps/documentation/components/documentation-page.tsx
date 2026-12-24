import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { nanoclMajorVersion } from '@/lib/vars'
import { importPage } from 'nextra/pages'
import { useMDXComponents as getMDXComponents } from '@/mdx-components'
import { getSeoPage } from '@/lib/seo-content'
import { localePath, type Locale } from '@/lib/locales'
import { translate } from '@/lib/translate'
import { PageSeo } from './page-seo'
import { LocalizedCopyPage } from './localized-copy-page'
const Wrapper = getMDXComponents().wrapper
export async function DocumentationPage({ mdxPath = [], locale = 'en' }: { mdxPath?: string[]; locale?: Locale }) {
  const contentPath = locale === 'en' ? mdxPath : [locale, ...mdxPath]
  const { default: Content, toc, metadata, sourceCode } = await importPage(contentPath)
  const seoPage = getSeoPage(localePath(`/${mdxPath.join('/')}`, locale))
  const t = (text: string) => translate(locale, text)
  const isNanocl = mdxPath[1] === 'nanocl' && mdxPath[2] !== 'daemon'
  return <Wrapper toc={toc} metadata={metadata} sourceCode="">
    <LocalizedCopyPage sourceCode={sourceCode} locale={locale} />
    <PageSeo page={seoPage} />
    {isNanocl && <Link className="docs-version doc-context" href={localePath('/guides/nanocl/overview', locale)}>Nanocl v{nanoclMajorVersion}</Link>}
    {mdxPath[0] === 'platform' && <a className="docs-version doc-context" href="https://next-hat.com/console">Console<ArrowUpRight size={14} aria-hidden="true" /></a>}
    {mdxPath[1] === 'nitka' && <span className="docs-version doc-context">Nitka · Alpha</span>}
    <Content params={{ mdxPath: contentPath }} />
    {isNanocl && <nav data-pagefind-ignore className="docs-related" aria-label={t('Related resources')}>
      <span className="eyebrow">{t('Related resources')}</span>
      {mdxPath[2] !== 'cli' && <Link href={localePath('/references/nanocl/cli/overview', locale)}>{t('CLI commands')}</Link>}
      <Link href={localePath(`/references/nanocl/daemon/v${nanoclMajorVersion}`, locale)}>{t('Daemon API')}</Link>
      <a href="https://nr.next-hat.com/">{t('Statefile registry')}<ArrowUpRight size={14} aria-hidden="true" /></a>
      <a href="https://learn.next-hat.com/courses">Next Hat Learn<ArrowUpRight size={14} aria-hidden="true" /></a>
    </nav>}
  </Wrapper>
}
