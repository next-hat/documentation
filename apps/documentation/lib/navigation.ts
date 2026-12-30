import type { MetaRecord } from 'nextra'

// Nextra normalizes shorthand page titles to objects before exposing MetaRecord.
export type Navigation = Record<string, string | MetaRecord[string]>
