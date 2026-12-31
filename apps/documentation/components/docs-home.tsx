import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Box, Cable, Laptop, Server } from 'lucide-react'
import { Button } from '@next-hat/ui/components/ui/button'
import { localePath, type Locale } from '@/lib/locales'
import { translate } from '@/lib/translate'
import { nanoclMajorVersion } from '@/lib/vars'
import { SearchField } from './documentation-search'
import { Handbook } from './handbook'

const services = [
  { path: '/platform/monitoring', icon: Server, title: 'Infrastructure monitoring', summary: 'Connect a Linux host and check its first metrics.' },
  { path: '/platform/vpn', icon: Cable, title: 'Private networking', summary: 'Reach a private subnet through a WireGuard gateway.' },
  { path: '/platform/registry', icon: Box, title: 'Container registry', summary: 'Publish an image and pull it on another server.' },
  { path: '/platform/workstations', icon: Laptop, title: 'Workstations', summary: 'Set up managed Home profiles on Linux workstations.' }
]

type Resource = { title: string; path: string; summary: string; badge?: string }

function Resources({ items }: { items: Resource[] }) {
  return <ul>
    {items.map(({ title, path, summary, badge }) => {
      const Arrow = path.startsWith('/') ? ArrowRight : ArrowUpRight
      return <li key={path}>
        <Link href={path}>
          <h3>{title}{badge && <span className="docs-version">{badge}</span>}</h3>
          <p>{summary}</p>
          <Arrow size={16} aria-hidden="true" />
        </Link>
      </li>
    })}
  </ul>
}

export function DocsHome({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(locale, text)
  const href = (path: string) => localePath(path, locale)
  return <div className="docs-home">
    <section className="docs-hero" aria-labelledby="docs-title">
      <div className="docs-container docs-intro">
        <div>
          <span className="eyebrow">{t('Next Hat Documentation')}</span>
          <h1 id="docs-title">{t('Cloud services and')} <span>{t('open source.')}</span></h1>
          <p>{t('Monitor hosts with Next Hat Platform, deploy applications with Nanocl and route traffic with Nitka.')}</p>
          <SearchField locale={locale} />
          <div className="docs-actions">
            <Button asChild className="h-11 px-5">
              <Link href={href('/platform')}>{t('Platform overview')}<ArrowRight aria-hidden="true" /></Link>
            </Button>
            <Link href={href('/open-source')}>{t('Open-source tools')}<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <Handbook />
      </div>
    </section>

    <section className="docs-services" aria-labelledby="services-title">
      <h2 className="sr-only" id="services-title">{t('Cloud services')}</h2>
      <ul className="docs-container">
        {services.map(({ path, title, summary, icon: Icon }) =>
          <li key={path}>
            <Link href={href(path)}>
              <Icon size={20} aria-hidden="true" />
              <h3>{t(title)}</h3>
              <p>{t(summary)}</p>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        )}
      </ul>
    </section>

    <section className="docs-band" aria-labelledby="workspace-title">
      <div className="docs-container docs-resources">
        <div>
          <span className="eyebrow">Next Hat Platform</span>
          <h2 id="workspace-title">{t('Start with a workspace')}</h2>
          <p>{t('Choose the account or organization that owns your resources. Your role determines what you can manage.')}</p>
          <a href="https://next-hat.com/console">{t('Open Console')}<ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        <Resources items={[
          { title: t('Organizations and roles'), path: href('/platform/organizations'), summary: t('Choose where to register a machine or publish an image.') },
          { title: t('Install the monitoring agent'), path: href('/platform/monitoring-agent'), summary: t('Connect a Linux host and check its first metrics.') },
          { title: t('Alerts and incidents'), path: href('/platform/alerts'), summary: t('Set a CPU threshold and check email delivery.') },
          { title: 'Edge', path: href('/platform/domains'), summary: t('Point a hostname to your origin server.') },
          { title: t('Deploy a private image'), path: href('/guides/private-deployment'), summary: t('Connect Registry, Nanocl, Edge and Monitoring.') },
          { title: t('Troubleshooting'), path: href('/platform/troubleshooting'), summary: t('Diagnose missing metrics, access errors and routing issues.') },
          { title: t('Service status'), path: 'https://status.next-hat.com/', summary: t('Check for incidents and maintenance.') }
        ]} />
      </div>
    </section>

    <section className="docs-container docs-resources" aria-labelledby="tools-title">
      <div>
        <span className="eyebrow">{t('Developer resources')}</span>
        <h2 id="tools-title">{t('Open-source tools')}</h2>
        <p>{t('Deploy applications or route traffic on your own servers without a Next Hat account.')}</p>
        <Link href={href('/open-source')}>{t('Explore the projects')}<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <Resources items={[
        { title: 'Nanocl', badge: nanoclMajorVersion, path: href('/open-source/nanocl'), summary: t('Run containers and virtual machines on your own infrastructure.') },
        { title: t('Deployment recipes'), path: href('/open-source/nanocl/recipes'), summary: t('Run PostgreSQL, Redis, Node.js or a two-container web app.') },
        { title: 'Nitka', badge: 'Alpha', path: href('/open-source/nitka'), summary: t('Configure an independent Linux proxy for HTTP, TCP and UDP.') },
        { title: 'Nanocl Registry', path: 'https://nr.next-hat.com/', summary: t('Browse reusable Statefiles for your deployments.') },
        { title: t('From localhost to VPS'), path: href('/guides/localhost-to-vps'), summary: t('Deploy a web app with Docker and Nginx.') }
      ]} />
    </section>
  </div>
}
