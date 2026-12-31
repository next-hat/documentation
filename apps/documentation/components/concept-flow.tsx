import Link from 'next/link'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { localePath, type Locale } from '@/lib/locales'
import { nanoclRoot } from '@/lib/documentation-routes'
import { translate } from '@/lib/translate'

// The nested rows are parallel destinations, for example the three services
// a daemon coordinates. Links keep each step useful at any viewport width.
const flows = {
  architecture: [
    [['nanocl', 'Client', 'references/cli']],
    [['nanocld', 'HTTP API', 'references/api']],
    [['nstore', 'Desired state', 'references/statefile'], ['Docker', 'Processes', 'configuration/process-operations'], ['ncproxy · ncdns', 'Controllers', 'concepts/controllers']]
  ],
  workloads: [
    [['Statefile', 'Deployment', 'references/statefile']],
    [['Cargo', 'Service', 'references/objects/cargo'], ['Job', 'Finite task', 'references/objects/job'], ['VM', 'Guest OS', 'references/objects/virtual-machine']]
  ],
  networking: [
    [['127.0.0.1:18082', 'Docker host', 'configuration/cargo-networking']],
    [['Nginx · 80', 'Frontend', 'recipes/frontend-backend#flow']],
    [['Node.js · 3000', 'Same replica', 'configuration/multi-container-cargoes']]
  ],
  storage: [
    [['PostgreSQL', 'Database', 'recipes/postgresql']],
    [['/var/lib/postgresql/data', 'Mount point', 'recipes/postgresql#storage']],
    [['docs-pgdata', 'Named volume', 'recipes/postgresql#persist']]
  ],
  controllers: [
    [['Resource', 'Kind and data', 'references/objects/resource']],
    [['ncproxy · Nginx', 'Traffic routing', 'references/objects/resource#proxy-rule'], ['ncdns · dnsmasq', 'Name resolution', 'references/objects/resource#dns-rule']]
  ],
  lifecycle: [
    [['state diff', 'Plan', 'references/cli/nanocl-state-diff']],
    [['state apply', 'Apply changes', 'references/cli/nanocl-state-apply']],
    [['state status', 'Verify health', 'references/cli/nanocl-state-status']]
  ]
} as const

export function ConceptFlow({ kind, locale = 'en', caption }: {
  kind: keyof typeof flows
  locale?: Locale
  caption: string
}) {
  const horizontal = flows[kind].every(step => step.length === 1)
  return <figure className="concept-flow" data-linear={horizontal}>
    <figcaption>{caption}</figcaption>
    <ol>
      {flows[kind].map((step, index) => <li key={step[0][0]}>
        {index > 0 && <>
          <ArrowDown className="flow-down" size={18} aria-hidden="true" />
          <ArrowRight className="flow-right" size={18} aria-hidden="true" />
        </>}
        <div>
          {step.map(([title, detail, path]) => <Link key={title} href={localePath(nanoclRoot + '/' + path, locale)}>
            <span>{translate(locale, detail)}</span>
            <strong>{title}</strong>
          </Link>)}
        </div>
      </li>)}
    </ol>
  </figure>
}
