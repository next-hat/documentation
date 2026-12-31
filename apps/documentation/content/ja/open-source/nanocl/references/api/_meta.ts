import type { Navigation } from '@/lib/navigation'
import { daemonVersions, nanoclMajorVersion } from '../../../../../../lib/vars.ts'

const referenceTheme = {
  layout: 'full',
  sidebar: false,
  toc: false,
  pagination: false,
  copyPage: false,
  breadcrumb: false,
} as const

export default {
  overview: '概要',
  index: "最初の API リクエスト",
  ...Object.fromEntries(daemonVersions.filter(version => version !== '0.18').map(version => [
    `v${version}`,
    { title: `v${version}${version === nanoclMajorVersion ? '（安定版）' : ''}`, theme: referenceTheme },
  ])),
} satisfies Navigation
