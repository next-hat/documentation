'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { Button } from '@next-hat/ui/components/ui/button'

export function RecipeActions({ code, filename, href, labels }: {
  code: string
  filename: string
  href: string
  labels: { copy: string; copied: string; download: string; error: string }
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle')
  useEffect(() => {
    if (state !== 'copied') return
    const timeout = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(timeout)
  }, [state])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setState('copied')
    } catch {
      setState('error')
    }
  }
  return <div data-pagefind-ignore className="recipe-actions mt-5 flex flex-wrap items-center gap-2">
    <span className="mr-auto font-mono text-sm">{filename}</span>
    <Button size="sm" variant="outline" type="button" onClick={copy}>
      {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{state === 'copied' ? labels.copied : labels.copy}</span>
    </Button>
    <Button asChild size="sm" variant="outline">
      <a href={href} download={filename}><Download aria-hidden="true" />{labels.download}</a>
    </Button>
    {state === 'error' && <p role="alert" className="w-full text-sm text-destructive">{labels.error}</p>}
  </div>
}
