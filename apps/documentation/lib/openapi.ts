import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { OpenAPIV3_1 } from 'openapi-types'
import { cache } from 'react'
import { parse } from 'yaml'

export const daemonVersions = ['0.18', '0.17', '0.16', '0.15', '0.14', '0.13', '0.12']

// The daemon publishes OpenAPI 3.0 and 3.1. A field can be nullable in
// either dialect, and a $ref may have its own description in 3.1.
export interface Schema {
  $ref?: string
  type?: string | string[]
  nullable?: boolean
  title?: string
  description?: string
  format?: string
  required?: string[]
  properties?: Record<string, Schema>
  additionalProperties?: Schema | boolean
  propertyNames?: Schema
  items?: Schema
  allOf?: Schema[]
  oneOf?: Schema[]
  anyOf?: Schema[]
  discriminator?: OpenAPIV3_1.DiscriminatorObject
  enum?: unknown[]
  default?: unknown
  example?: unknown
  minimum?: number
}

export type RedocSpec = Omit<OpenAPIV3_1.Document, 'paths' | 'components'> & {
  paths: Record<string, OpenAPIV3_1.PathItemObject>
  components: { schemas: Record<string, Schema> }
}

export const readDaemonSpec = cache((version: string): RedocSpec => {
  if (!daemonVersions.includes(version)) throw new Error(`Unknown Nanocl daemon specification: ${version}`)
  const file = join(process.cwd(), 'public', 'specs', 'nanocld', `${version}.yaml`)
  const spec: RedocSpec = parse(readFileSync(file, 'utf8'))
  if (!spec.openapi?.startsWith('3.') || !spec.info || !spec.paths || !spec.components?.schemas) {
    throw new Error(`Invalid Nanocl daemon specification: ${version}`)
  }
  return spec
})

export function decodeSegment(segment: string): string {
  return segment.replaceAll('~1', '/').replaceAll('~0', '~')
}

export function resolvePointer(spec: RedocSpec, pointer: string): unknown {
  if (!pointer.startsWith('#/')) throw new Error(`Unsupported OpenAPI reference: ${pointer}`)
  let value: unknown = spec
  for (const segment of pointer.slice(2).split('/')) {
    const key = decodeSegment(segment)
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) {
      throw new Error(`Missing OpenAPI reference: ${pointer}`)
    }
    value = (value as Record<string, unknown>)[key]
  }
  return value
}

/** Keep only the schemas an embedded definition can resolve through references. */
export function schemaSpec(spec: RedocSpec, pointer: string): RedocSpec {
  const schemas = new Map<string, Schema>()

  function include(reference: string) {
    const match = /^#\/components\/schemas\/([^/]+)(?:\/|$)/.exec(reference)
    if (!match) throw new Error(`Unsupported OpenAPI schema reference: ${reference}`)
    resolvePointer(spec, reference)
    const name = decodeSegment(match[1])
    if (schemas.has(name)) return
    const schema = spec.components.schemas[name]
    // Record the schema before visiting it so recursive references terminate.
    schemas.set(name, schema)
    visit(schema)
  }

  function visit(value: unknown) {
    if (!value || typeof value !== 'object') return
    if ('$ref' in value && typeof value.$ref === 'string') include(value.$ref)
    if ('discriminator' in value) {
      const { discriminator } = value as Schema
      for (const reference of Object.values(discriminator?.mapping ?? {})) {
        // OpenAPI discriminator mappings may use either schema names or references.
        include(Object.hasOwn(spec.components.schemas, reference)
          ? `#/components/schemas/${reference.replaceAll('~', '~0').replaceAll('/', '~1')}`
          : reference)
      }
    }
    for (const child of Object.values(value)) visit(child)
  }

  include(pointer)
  return { openapi: spec.openapi, info: spec.info, paths: {}, components: { schemas: Object.fromEntries(schemas) } }
}
