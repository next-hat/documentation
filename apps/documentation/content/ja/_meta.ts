import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: 'ドキュメント', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  guides: 'ガイド',
  manuals: 'マニュアル',
  references: 'リファレンス',
  blog: { title: 'ブログ', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
