import Link from 'next/link'
import {
  ArrowRight, ArrowUpRight, Boxes, Braces, CodeXml, Container,
  FileCode2, Library, Network, PanelsTopLeft, Terminal,
} from 'lucide-react'
import { localizedPosts } from '@/lib/blog'
import { localePath, type Locale } from '@/lib/locales'
import { translate } from '@/lib/translate'
import { nanoclMajorVersion } from '@/lib/vars'
import { DeploymentVisual } from './deployment-visual'
import { SearchField } from './documentation-search'
import { Handbook } from './handbook'

const products = [
  {
    name: 'Next Hat Platform', icon: PanelsTopLeft, path: '/platform',
    summary: 'Use the Console to manage machines, private images and access.',
    links: [['Workspaces', '/platform#workspace'], ['Monitoring', '/platform#monitoring'], ['Container registry', '/platform#registry']],
  },
  {
    name: 'Nanocl', icon: Boxes, path: '/guides/nanocl/overview',
    summary: 'Run containers and virtual machines on your own infrastructure.',
    links: [['Install Nanocl', '/manuals/nanocl/install/overview'], ['Your first deployment', '/guides/nanocl/get-started/orientation-and-setup'], ['Advanced workloads', '/guides/nanocl/advanced-usage/multi-container-cargoes']],
  },
  {
    name: 'Nitka', icon: Network, path: '/guides/nitka',
    summary: 'Configure an independent Linux proxy for HTTP, TCP and UDP.',
    links: [['Configuration modes', '/guides/nitka#configuration'], ['Check configuration', '/guides/nitka#verify']],
  }
]

const references = [
  { icon: Terminal, label: 'CLI commands', path: '/references/nanocl/cli/overview' },
  { icon: FileCode2, label: 'Statefile specification', path: '/references/nanocl/statefile' },
  { icon: Braces, label: 'Daemon API', path: `/references/nanocl/daemon/v${nanoclMajorVersion}`, version: nanoclMajorVersion },
  { icon: CodeXml, label: 'From Docker Compose', path: '/references/c2ncl/cli' },
  { icon: Container, label: 'Statefile registry', path: 'https://nr.next-hat.com/' }
]

const steps = [
  ['Install your tools', 'Choose your platform and set up the CLI and daemon.', '/manuals/nanocl/install/overview'],
  ['Run your first container', 'Get oriented and deploy a workload on your server.', '/guides/nanocl/get-started/orientation-and-setup'],
  ['Your first Statefile', 'Describe your application in a versioned Statefile.', '/guides/nanocl/get-started/statefile']
]

export function DocsHome({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(locale, text)
  const [post] = localizedPosts(locale)
  return <div className="docs-home">
    <section className="docs-container docs-intro" aria-labelledby="docs-title">
      <div>
        <h1 id="docs-title">{t('Documentation')}</h1>
        <p>{t('Explore Next Hat Platform, deploy with Nanocl and configure Nitka.')}</p>
        <SearchField locale={locale} />
      </div>
      <Handbook />
    </section>

    <div className="docs-container">
      <div className="docs-index">
        <section aria-labelledby="docs-products">
          <h2 className="eyebrow" id="docs-products">{t('Products')}</h2>
          {products.map(({ name, path, summary, icon: Icon, links }) =>
            <div className="docs-product" key={path}>
              <Icon size={24} strokeWidth={1.6} aria-hidden="true" />
              <div>
                <h3>
                  <Link href={localePath(path, locale)}>{name}<ArrowRight size={16} aria-hidden="true" /></Link>
                  {name === 'Nitka' && <span className="docs-version">Alpha</span>}
                </h3>
                <p>{t(summary)}</p>
                <ul className="docs-links">{links.map(([label, href]) =>
                  <li key={href}><Link href={localePath(href, locale)}>{t(label)}</Link></li>
                )}</ul>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="docs-references">
          <h2 className="eyebrow" id="docs-references">{t('Nanocl reference')}</h2>
          <ul className="docs-references">
            {references.map(({ icon: Icon, label, path, version }) => <li key={path}>
              <Link href={localePath(path, locale)}>
                <Icon size={17} aria-hidden="true" />{t(label)}
                {version && <span className="docs-version">v{version}</span>}
                {path.startsWith('https:') ? <ArrowUpRight aria-hidden="true" size={16} /> : <ArrowRight aria-hidden="true" size={16} />}
              </Link>
            </li>)}
          </ul>
          <section className="docs-courses" aria-label={t('Guided courses')}>
            <h3><Library aria-hidden="true" size={18} />Next Hat Learn</h3>
            <a href="https://learn.next-hat.com/courses/shell-discover-your-computer">{t('Shell basics')}<ArrowUpRight size={15} aria-hidden="true" /></a>
            <a href="https://learn.next-hat.com/courses/build-http-server">{t('Build an HTTP server')}<ArrowUpRight size={15} aria-hidden="true" /></a>
          </section>
        </section>
      </div>

      <section className="start-path" aria-labelledby="path-title">
        <div>
          <span className="eyebrow">{t('Guides')}</span>
          <h2 id="path-title">{t('Get started with Nanocl')}</h2>
          <ol>{steps.map(([title, description, route], index) =>
            <li key={route}><Link href={localePath(route, locale)}>
              <span className="path-number">0{index + 1}</span>
              <div><h3>{t(title)}</h3><p>{t(description)}</p></div>
              <ArrowRight size={16} aria-hidden="true" />
            </Link></li>)}
          </ol>
        </div>
        <DeploymentVisual locale={locale} />
      </section>

      <section className="latest-post">
        <div>
          <span className="eyebrow">{t('From the project')}</span>
          <h2><Link href={post.route}>{post.title}<ArrowRight size={17} aria-hidden="true" /></Link></h2>
          <p>{post.description}</p>
        </div>
        <Link href={localePath('/blog', locale)}>{t('All posts')}<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>
  </div>
}
