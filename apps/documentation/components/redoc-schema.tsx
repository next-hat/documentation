'use client'

import { createContext, use, useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import Markdown from 'react-markdown'
import type { Locale } from '@/lib/locales'
import type { Schema } from '@/lib/openapi'
import { fieldType, resolveSchema } from '@/lib/redoc-fields'
import { redocLabels, type ApiLabels } from '@/lib/redoc-labels'
import type { SchemaStore } from '@/lib/redoc-model'
import './open_api.css'

const SchemaContext = createContext<{ schemas: SchemaStore; labels: ApiLabels }>({ schemas: {}, labels: redocLabels.en })

export function SchemaProvider({ schemas, locale, children }: { schemas: SchemaStore; locale: Locale; children: ReactNode }) {
  return <SchemaContext value={{ schemas, labels: redocLabels[locale] }}>{children}</SchemaContext>
}

export function Description({ text }: { text?: string }) {
  if (!text) return null
  return <div className="api-description">
    {/[\x60*\[\n<]/.test(text) ? <Markdown>{text.replace(/<br\s*\/?>/gi, '  \n')}</Markdown> : <p>{text}</p>}
  </div>
}

function FieldInfo({ field }: { field: Schema }) {
  const { labels } = use(SchemaContext)
  return <>
    <div className="api-type">{fieldType(field, labels)} {field.format && <code>{field.format}</code>}
      {field.minimum !== undefined && <code>≥ {field.minimum}</code>}
    </div>
    {field.enum && <div>{labels.enum} {field.enum.map(value => <code key={JSON.stringify(value)}>{JSON.stringify(value)}</code>)}</div>}
    {field.default !== undefined && <div>{labels.default} <code>{JSON.stringify(field.default)}</code></div>}
    {field.example !== undefined && <div>{labels.example} <code>{JSON.stringify(field.example)}</code></div>}
    <Description text={field.description} />
  </>
}

export function FieldRow({ name, field, required }: { name: string; field: Schema; required?: boolean }) {
  const { schemas, labels } = use(SchemaContext)
  const [open, setOpen] = useState(false)
  const resolved = resolveSchema(field, schemas)
  const expandable = !!(resolved.properties || resolved.additionalProperties || resolved.oneOf || resolved.anyOf || resolved.items)
  return <>
    <tr>
      <th scope="row">
        {expandable ? <button type="button" aria-expanded={open} aria-label={`${open ? labels.collapse : labels.expand} ${name}`}
          onClick={() => setOpen(!open)}>{name}<ChevronRight aria-hidden="true" size={14} /></button> : name}
        {required && <span className="api-required">{labels.required}</span>}
      </th>
      <td><FieldInfo field={field.$ref ? { ...resolved, $ref: field.$ref } : resolved} /></td>
    </tr>
    {open && <tr><td colSpan={2}><div className="api-nested">
      <SchemaFields schema={resolved} nested />
    </div></td></tr>}
  </>
}

function Variants({ options }: { options: Schema[] }) {
  const { labels } = use(SchemaContext)
  const [selected, setSelected] = useState(0)
  return <>
    <div className="api-variants">
      <span>{labels.oneOf}</span>
      {options.map((variant, index) => <button key={index} type="button" aria-pressed={selected === index}
        onClick={() => setSelected(index)}>{variant.title || fieldType(variant, labels)}</button>)}
    </div>
    <SchemaFields key={selected} schema={options[selected]} />
  </>
}

export function SchemaFields({ schema, nested = false }: { schema: Schema; nested?: boolean }) {
  const { labels, schemas } = use(SchemaContext)
  const field = resolveSchema(schema, schemas)
  const variants = field.oneOf ?? field.anyOf
  const fields = Object.entries(field.properties ?? {}).sort(([a], [b]) => a.localeCompare(b, 'en'))
  const extra = field.additionalProperties
  if (!fields.length && !extra && !variants && !field.items) return <FieldInfo field={field} />
  return <>
    {!nested && <Description text={field.description} />}
    {variants && <Variants options={variants} />}
    {field.items && <>
      {!nested && <div className="api-type">{fieldType(field, labels)}</div>}
      <SchemaFields schema={field.items} />
    </>}
    {(fields.length > 0 || extra) && <table className="api-fields"><tbody>
      {fields.map(([name, value]) => <FieldRow key={name} name={name} field={value} required={field.required?.includes(name)} />)}
      {extra && <FieldRow name={labels.additional} field={extra === true ? {} : extra} />}
    </tbody></table>}
  </>
}

type EmbeddedProps = { pointer: string; schemas: SchemaStore; schemaId: string; locale: Locale; example?: string }

export default function RedocSchema({ pointer, schemas, schemaId, locale, example }: EmbeddedProps) {
  return <div className="redoc-documentation redoc-schema" data-redoc-schema={pointer} data-redoc-example={String(!!example)}>
    <SchemaProvider schemas={schemas} locale={locale}>
      <SchemaFields schema={schemas[schemaId]} />
      {example && <pre><code>{example}</code></pre>}
    </SchemaProvider>
  </div>
}
