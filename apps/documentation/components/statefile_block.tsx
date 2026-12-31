import type { Locale } from '@/lib/locales'
import { translate } from '@/lib/translate'
import { recipeDownload, recipeFiles, statefile } from '@/lib/statefiles'
import CodeBlock from './code_block'
import { RecipeActions } from './recipe-actions'

export default function StatefileBlock({ example, locale = 'en' }: { example: string; locale?: Locale }) {
  const code = statefile(example)
  const filename = recipeFiles.get(example)
  const t = (text: string) => translate(locale, text)
  return <>
    {filename && <RecipeActions code={code} filename={filename} href={recipeDownload(filename)} labels={{
      copy: t('Copy Statefile'), copied: t('Copied'), download: t('Download'),
      error: t('Copy failed. Select the YAML below.')
    }} />}
    <CodeBlock language="yaml" copy={!filename}>{code}</CodeBlock>
  </>
}
