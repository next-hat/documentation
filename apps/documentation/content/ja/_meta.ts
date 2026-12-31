import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: 'ドキュメント', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  'open-source': 'オープンソース',
  guides: 'ガイド',
  blog: { title: 'ブログ', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
