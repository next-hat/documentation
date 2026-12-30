'use client'

import { useState } from 'react'
import { ChevronRight, Link2 } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { redocLabels, type ApiLabels } from '@/lib/redoc-labels'
import type { ApiModel, Operation } from '@/lib/redoc-model'
import { Description, FieldRow, SchemaFields, SchemaProvider } from './redoc-schema'
import { Samples } from './redoc-samples'
import { RedocSidebar } from './redoc-search'
import './open_api.css'

type MediaTypes = Operation['request']

function MediaFields({ content, model }: { content: MediaTypes; model: ApiModel }) {
  return Object.entries(content ?? {}).map(([mediaType, { schemaId }]) => <div key={mediaType}>
    <code className="api-media-type">{mediaType}</code>
    {schemaId && <SchemaFields schema={model.schemas[schemaId]} />}
  </div>)
}

function Response({ response, model }: { response: Operation['responses'][number]; model: ApiModel }) {
  const { code, description, mediaTypeContent } = response
  const [open, setOpen] = useState(false)
  const label = <><strong>{code}</strong> {description}</>
  return <div className="api-response" data-status={code[0]}>
    {mediaTypeContent ? <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronRight size={16} />{label}</button>
      {open && <MediaFields content={mediaTypeContent} model={model} />}
    </> : <p>{label}</p>}
  </div>
}

function Details({ operation, model, labels }: { operation: Operation; model: ApiModel; labels: ApiLabels }) {
  return <>
    {(['path', 'query'] as const).map(kind => {
      const fields = operation.parameters.filter(param => param.in === kind)
      if (!fields.length) return null
      return <div key={kind}>
        <h4 className="api-field-heading">{labels[kind]}</h4>
        <table className="api-fields"><tbody>
          {fields.map(param => <FieldRow key={param.name} name={param.name} required={param.required} field={{
            ...model.schemas[param.schemaId],
            description: param.description, example: param.example,
          }} />)}
        </tbody></table>
      </div>
    })}
    {operation.request && <>
      <h4 className="api-field-heading">{labels.body}{operation.required && <span className="api-required">{labels.required}</span>}</h4>
      <MediaFields content={operation.request} model={model} />
    </>}
    {operation.responses.length > 0 && <>
      <h4 className="api-responses-heading">{labels.responses}</h4>
      {operation.responses.map(response => <Response key={response.code} response={response} model={model} />)}
    </>}
  </>
}

function Examples({ operation, model, labels }: { operation: Operation; model: ApiModel; labels: ApiLabels }) {
  function samples(content: MediaTypes, label: string) {
    return Object.entries(content ?? {}).flatMap(([mediaType, { schemaId }]) => schemaId && model.examples[schemaId]
      ? [{ label, mediaType, json: model.examples[schemaId] }] : [])
  }
  const request = samples(operation.request, labels.payload)
  const responses = operation.responses.flatMap(item => samples(item.mediaTypeContent, item.code))
  return <>
    <details className="api-endpoint">
      <summary><span className="http-verb" data-method={operation.httpVerb}>{operation.httpVerb}</span>{operation.path}<ChevronRight size={16} /></summary>
      {model.servers.map(server => <code key={server.url}>{server.url}{operation.path}</code>)}
    </details>
    <Samples labels={labels} examples={request} title={labels.requestSamples} />
    <Samples labels={labels} examples={responses} title={labels.responseSamples} />
  </>
}

export default function RedocViewer({ model, version, locale }: { model: ApiModel; version: string; locale: Locale }) {
  const labels = redocLabels[locale]
  const { info, servers } = model
  return <div className="redoc-documentation" data-redoc-version={version}>
    <div className="redoc-wrap">
      <RedocSidebar key={version} model={model} locale={locale} />
      <div className="api-content">
        <div className="api-section">
          <div className="api-main">
            <h1>{info.title} <small>{info.version}</small></h1>
            <Description text={model.intro} />
          </div>
          <div className="api-panel">
            <dl className="api-info">
              {info.contact && <><dt>{labels.contact}</dt><dd><a href={info.contact.email ? `mailto:${info.contact.email}` : info.contact.url}>{info.contact.name}</a></dd></>}
              {info.license && <><dt>{labels.license}</dt><dd>{info.license.url ? <a href={info.license.url}>{info.license.name}</a> : info.license.name}</dd></>}
              {servers.length > 0 && <><dt>{labels.servers}</dt><dd>{servers.map(({ url }) => <code key={url}>{url}</code>)}</dd></>}
            </dl>
          </div>
        </div>
        <SchemaProvider schemas={model.schemas} locale={locale}>
          {model.entries.map(item => {
            const Heading = item.type === 'tag' || item.type === 'section' ? 'h2' : 'h3'
            return <section className="api-section" id={item.id} data-section-id={item.id} tabIndex={-1} key={item.id}>
              {item.type === 'operation' && <span className="api-alias" id={`operation/${item.operationId}`} data-section-id={`operation/${item.operationId}`} />}
              <div className="api-main">
                <Heading><a href={`#${item.id}`}>{item.name}<Link2 size={17} aria-hidden="true" /></a></Heading>
                {item.type === 'schema' ? <SchemaFields schema={model.schemas[item.schemaId]} /> : <Description text={item.description} />}
                {item.type === 'operation' && <Details operation={item} model={model} labels={labels} />}
              </div>
              <div className="api-panel">
                {item.type === 'operation' && <Examples operation={item} model={model} labels={labels} />}
                {item.type === 'schema' && <Samples title={labels.example} labels={labels}
                  examples={[{ label: item.name, mediaType: 'application/json', json: model.examples[item.schemaId] }]} />}
              </div>
            </section>
          })}
        </SchemaProvider>
      </div>
    </div>
  </div>
}
