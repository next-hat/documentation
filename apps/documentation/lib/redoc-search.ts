import type { ApiModel } from './redoc-model.ts'

function normalize(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

function words(value: string) {
  return value.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

// Search the exact targets generated for the current version and language.
export function createApiIndex({ entries, schemas }: Pick<ApiModel, 'entries' | 'schemas'>) {
  return entries.map(item => {
    const operation = item.type === 'operation' ? item : undefined
    const keys = [operation?.operationId, operation?.path, operation && `${operation.httpVerb} ${operation.path}`, item.name]
      .filter((key): key is string => !!key).map(normalize)
    const properties = item.type === 'schema' ? Object.keys(schemas[item.schemaId].properties ?? {}) : []
    const title = words(keys.join(' '))
    const details = normalize([item.description, ...properties].join(' '))
    return { item, keys, title, text: title + ' ' + words(details) }
  })
}

export function searchApi(index: ReturnType<typeof createApiIndex>, query: string) {
  const exact = normalize(query)
  const phrase = words(exact)
  if (!phrase) return []
  const terms = phrase.split(' ')
  // Keep literal paths and identifiers precise. For example "create_cargo"
  // should not match a schema containing both "CreatedAt" and "Cargo".
  const literal = exact.includes('_') || exact.includes('/')
  return index.flatMap(({ item, keys, title, text }) => {
    if (literal ? !keys.some(key => key.includes(exact)) : !terms.every(term => text.includes(term))) return []
    const score = keys.includes(exact) ? 0
      : keys.some(key => key.startsWith(exact)) ? 1
      : title.includes(phrase) ? 2
      : terms.every(term => title.includes(term)) ? 3 : 4
    return [{ item, score }]
  }).sort((a, b) => a.score - b.score).map(match => match.item)
}
