import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: 'Документация', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  guides: 'Руководства',
  manuals: 'Инструкции',
  references: 'Справочники',
  blog: { title: 'Блог', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
