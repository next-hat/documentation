import { useState } from 'react'
import { Check, Copy, ChevronRight } from 'lucide-react'
import type { ApiLabels } from '@/lib/redoc-labels'

type Example = { label: string; mediaType: string; json: string }

function JsonValue({ value, depth, labels }: { value: unknown; depth: number; labels: ApiLabels }) {
  const [open, setOpen] = useState(depth > 0)
  if (value === null || typeof value !== 'object') {
    return <span className={`token ${typeof value}`}>{JSON.stringify(value)}</span>
  }
  const array = Array.isArray(value)
  const entries = Object.entries(value)
  const [left, right] = array ? '[]' : '{}'
  if (!entries.length) return <>{left}{right}</>
  return <>
    <button className="api-fold" type="button" onClick={() => setOpen(!open)} aria-expanded={open}
      aria-label={open ? labels.collapse : labels.expand}><ChevronRight size={14} aria-hidden="true" /></button>
    {left}{open ? <span className="api-json-children">
      {entries.map(([key, child], index) => <span className="api-json-row" key={key}>
        {!array && <>{JSON.stringify(key)}: </>}
        <JsonValue value={child} depth={depth - 1} labels={labels} />
        {index < entries.length - 1 && ','}
      </span>)}
    </span> : ' … '}{right}
  </>
}

export function Samples({ title, examples, labels }: { title: string; examples: Example[]; labels: ApiLabels }) {
  const [selected, setSelected] = useState(0)
  const [{ depth, revision }, setExpansion] = useState({ depth: 2, revision: 0 })
  const [copyLabel, setCopyLabel] = useState<'copy' | 'copied' | 'copyFailed'>('copy')
  const example = examples[selected]
  if (!example) return null

  function expandTo(depth: number) {
    // Reset manually toggled branches even when the last action had the same depth.
    setExpansion(previous => ({ depth, revision: previous.revision + 1 }))
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(example.json)
      setCopyLabel('copied')
    } catch {
      setCopyLabel('copyFailed')
    }
    setTimeout(() => setCopyLabel('copy'), 1800)
  }
  return <div className="api-samples">
    <h4>{title}</h4>
    <div className="api-sample-tabs">
      {examples.map(({ label, mediaType }, index) => <button key={label + mediaType} type="button" aria-pressed={selected === index}
        onClick={() => { setSelected(index); setCopyLabel('copy') }}>{label}</button>)}
    </div>
    <div className="api-sample-body">
      <div className="api-content-type"><small>{labels.contentType}</small>{example.mediaType}</div>
      <div className="api-sample-tools">
        <button type="button" onClick={copy} aria-live="polite">
          {copyLabel === 'copied' ? <Check size={13} /> : <Copy size={13} />}{labels[copyLabel]}
        </button>
        <button type="button" onClick={() => expandTo(Infinity)}>{labels.expandAll}</button>
        <button type="button" onClick={() => expandTo(1)}>{labels.collapseAll}</button>
      </div>
      <pre className="redoc-json"><code>
        <JsonValue key={`${selected}-${revision}`} value={JSON.parse(example.json)} depth={depth} labels={labels} />
      </code></pre>
    </div>
  </div>
}
