import { FileCode2 } from 'lucide-react'
import { translate } from '@/lib/translate'
import type { Locale } from '@/lib/locales'
import { nanoclMajorVersion } from '@/lib/vars'
import CodeBlock from './code_block'

export function DeploymentVisual({ locale }: { locale: Locale }) {
  return <figure className="docs-example">
    <figcaption>
      <FileCode2 size={16} aria-hidden="true" />
      Statefile.yml
      <span>{translate(locale, 'Your first Statefile')}</span>
    </figcaption>
    <CodeBlock language="yaml">{`ApiVersion: v${nanoclMajorVersion}
Namespace: global

Cargoes:
  - Name: hello-world
    Containers:
      - Name: web
        Image: nginx:alpine`}</CodeBlock>
    <CodeBlock language="sh">nanocl state apply -s Statefile.yml</CodeBlock>
  </figure>
}
