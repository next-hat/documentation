import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: 'Documentation', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  guides: 'Guides',
  manuals: 'Manuels',
  references: 'Références',
  blog: { title: 'Blog', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
