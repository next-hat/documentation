import type { Navigation } from '@/lib/navigation'

export default {
  index: { title: '文档', type: 'page', display: 'hidden', theme: { copyPage: false, layout: 'full', toc: false, pagination: false, breadcrumb: false } },
  platform: 'Next Hat Platform',
  guides: '指南',
  manuals: '操作手册',
  references: '参考',
  blog: { title: '博客', type: 'page', href: 'https://next-hat.com/blog' }
} satisfies Navigation
