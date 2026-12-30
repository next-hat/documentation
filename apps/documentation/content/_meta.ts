import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: 'Documentation', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  fr: { display: 'hidden' },
  ru: { display: 'hidden' },
  ja: { display: 'hidden' },
  'zh-Hans': { display: 'hidden' },
  platform: 'Next Hat Platform',
  guides: 'Guides',
  manuals: 'Manuals',
  references: 'References',
  blog: { title: 'Blog', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
