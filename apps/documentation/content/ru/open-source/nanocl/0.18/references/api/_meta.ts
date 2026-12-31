import type { Navigation } from '@/lib/navigation'

const referenceTheme = {
  layout: 'full',
  sidebar: false,
  toc: false,
  pagination: false,
  copyPage: false,
  breadcrumb: false,
} as const

export default {
  index: "Первый запрос к API",
  'v0.18': { title: 'v0.18', theme: referenceTheme }
} satisfies Navigation
