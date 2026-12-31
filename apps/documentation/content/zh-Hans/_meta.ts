import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: '文档', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  'open-source': '开源项目',
  guides: '指南',
  blog: { title: '博客', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
