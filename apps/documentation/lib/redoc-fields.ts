import type { Schema } from './openapi.ts'
import type { SchemaStore } from './redoc-model.ts'
import type { ApiLabels } from './redoc-labels.ts'

/** Resolve just this level. Recursive fields are visited only when opened. */
export function resolveSchema(schema: Schema, schemas: SchemaStore, visited = new Set<string>()): Schema {
  const { $ref, allOf, ...own } = schema
  if ($ref) {
    const id = $ref.slice(2)
    if (visited.has(id)) return { ...own, title: id.split('/').at(-1) }
    const target = schemas[id]
    if (!target) throw new Error(`Missing schema: ${$ref}`)
    return { ...resolveSchema(target, schemas, new Set(visited).add(id)), ...own }
  }
  if (!allOf) return own
  const parts = [...allOf.map(part => resolveSchema(part, schemas, visited)), own]
  return {
    ...parts.reduce((result, part) => ({ ...result, ...part })),
    properties: Object.fromEntries(parts.flatMap(part => Object.entries(part.properties ?? {}))),
    required: parts.flatMap(part => part.required ?? []),
  }
}

export function fieldType(field: Schema, labels: ApiLabels): string {
  const alternatives = field.oneOf ?? field.anyOf
  const types = [field.type ?? 'object'].flat()
  if (field.nullable && !types.includes('null')) types.push('null')
  if (field.$ref) return field.$ref.split('/').at(-1)!
  if (alternatives) return alternatives.map(item => item.title || fieldType(item, labels)).join(` ${labels.or} `)
  return types.map(type => type === 'array' && field.items
    ? `${labels.arrayOf} ${fieldType(field.items, labels)}` : type).join(` ${labels.or} `)
}
