import nextra from 'nextra'
import { blogRedirects } from './scripts/blog-redirects.ts'

const withNextra = nextra({
  defaultShowCopyCode: true,
  mdxOptions: { rehypePrettyCodeOptions: { theme: { light: 'github-light', dark: 'github-dark' } } }
})

export default withNextra({
  // The dev server must also handle paths outside the exported page inventory.
  output: process.env.NODE_ENV === 'development' ? undefined : 'export',
  ...(process.env.NODE_ENV === 'development' && {
    redirects: async () => Array.from(blogRedirects, ([source, destination]) => ({ source, destination, permanent: true }))
  }),
  trailingSlash: false,
  images: { unoptimized: true },
  serverExternalPackages: ['redoc'],
  transpilePackages: ['@next-hat/ui'],
  experimental: { cpus: 4, globalNotFound: true, staticGenerationMaxConcurrency: 1 }
})
