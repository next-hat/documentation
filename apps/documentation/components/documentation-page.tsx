import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { DocumentationFrame } from './documentation-layout'
import { nanoclRoot, nanoclVersion, productRoot, apiRoute } from '@/lib/documentation-routes'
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
  const { default: Content, toc, metadata } = await importPage(contentPath)
  const path = '/' + mdxPath.join('/')
  const seoPage = getSeoPage(localePath(path, locale))
  const t = (text: string) => translate(locale, text)
  const version = nanoclVersion(path)
  const product = productRoot(path)
  const fullApi = /\/references\/api\/v[\d.]+$/.test(path)
  const isPlatform = mdxPath[0] === 'platform'
  return <DocumentationFrame locale={locale} path={path}>
    <Wrapper toc={toc} metadata={metadata} sourceCode="" data-docs-layout={mdxPath.length ? 'article' : 'home'}>
      <LocalizedCopyPage locale={locale} />
      <PageSeo page={seoPage} />
      {product && <span hidden data-pagefind-filter="product[data-product],edition[data-edition]"
        data-product={product} data-edition={version?.id ?? 'current'} />}
      {/* A guide's visible heading describes the task. Index the localized service
          name from the navigation as its search title as well. */}
      {isPlatform && mdxPath.length > 1 && <span
        hidden
        data-pagefind-meta="title,description[data-description],keywords[data-keywords]"
        data-pagefind-weight="10"
        data-description={seoPage.description}
        data-keywords={seoPage.keywords?.join(', ')}
      >{seoPage.title}</span>}
      {isPlatform && <a data-pagefind-ignore className="docs-version doc-context" href="https://next-hat.com/console">Console<ArrowUpRight size={14} aria-hidden="true" /></a>}
      {mdxPath[1] === 'nitka' && <span data-pagefind-ignore className="docs-version doc-context">Nitka · Alpha</span>}
      <Content params={{ mdxPath: contentPath }} />
      {version && !fullApi && <nav data-pagefind-ignore className="docs-related" aria-label={t('Related resources')}>
        <span className="eyebrow">{t('Related resources')}</span>
        <Link href={localePath(version.root + '/references', locale)}>{t('References')}</Link>
        <Link href={localePath(version.root + '/references/cli', locale)}>{t('CLI commands')}</Link>
        <Link href={localePath(version.id === 'nightly' ? version.root + '/references/api' : apiRoute(version.id), locale)}>{t('Daemon API')}</Link>
        {version.root === nanoclRoot && <>
          <a href="https://nr.next-hat.com/">{t('Statefile registry')}<ArrowUpRight size={14} aria-hidden="true" /></a>
          <Link href={localePath(nanoclRoot + '/recipes', locale)}>{t('Deployment recipes')}</Link>
          <Link href={localePath('/guides', locale)}>{t('All guides')}</Link>
        </>}
      </nav>}
    </Wrapper>
  </DocumentationFrame>
}
