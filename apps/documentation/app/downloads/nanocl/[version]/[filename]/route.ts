import { recipeFiles, statefile } from '@/lib/statefiles'
import { nanoclMajorVersion } from '@/lib/vars'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return Array.from(recipeFiles.values(), filename => ({ version: nanoclMajorVersion, filename }))
}

export async function GET(_request: Request, { params }: {
  params: Promise<{ version: string; filename: string }>
}) {
  const { version, filename } = await params
  const recipe = Array.from(recipeFiles).find(([, name]) => name === filename)
  if (version !== nanoclMajorVersion || !recipe) return new Response(null, { status: 404 })
  return new Response(statefile(recipe[0]), {
    headers: {
      'Content-Type': 'application/yaml; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`
    }
  })
}
