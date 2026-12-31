'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Globe } from 'lucide-react'
import { setMenu } from 'nextra-theme-docs'
import { Button } from '@next-hat/ui/components/ui/button'
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList } from '@next-hat/ui/components/ui/combobox'
import { routeLocale } from '@/lib/locales'
import { productName } from '@/lib/documentation-routes'
import { searchDocumentation, searchScope, type SearchHit } from '@/lib/documentation-search'

// Keep excerpts as plain text. Only React-created marks are rendered.
function highlight(text: string, words: RegExp) {
  return text.split(words).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)
}

export function ProductSearch({ labels, developmentPages }: {
  labels: {
    search: string; placeholder: string; empty: string; error: string; loading: string
    global: string; local: string; guides: string; docs: string
  }
  developmentPages?: SearchHit[]
}) {
  const router = useRouter()
  const path = routeLocale(usePathname()).path
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [global, setGlobal] = useState(false)
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<SearchHit[]>([])
  const [status, setStatus] = useState<'loading' | 'empty' | 'error'>('empty')
  const term = query.trim()
  const scope = searchScope(path)
  const words = new RegExp('(' + term.split(/\s+/).slice(0, 10)
    .map(word => word.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'iu')

  useEffect(() => {
    function focus(event: KeyboardEvent) {
      if (event.defaultPrevented || !input.current?.getClientRects().length ||
        input.current.closest('.nextra-mobile-nav') || event.shiftKey || event.altKey) return
      if (event.target instanceof HTMLElement &&
        (event.target.matches('input,textarea,select') || event.target.isContentEditable)) return
      if (event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault()
        input.current.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])

  useEffect(() => {
    if (!term) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const hits = await searchDocumentation(term, global ? '/' : path, developmentPages)
        if (!cancelled) {
          setResults(hits)
          setStatus('empty')
        }
      } catch {
        if (!cancelled) setStatus('error')
      }
    }, 140)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [term, global, path, developmentPages])

  function changeQuery(value: string) {
    setQuery(value)
    if (value.trim() === term) return
    setOpen(Boolean(value.trim()))
    setResults([])
    setStatus('loading')
  }

  function section(url: string) {
    const result = searchScope(routeLocale(url.split('#')[0]).path)
    if (!result) return labels.docs
    if (result.product === '/guides') return labels.guides
    const name = productName(result.product)
    if (result.edition === 'current') return name
    return name + ' · ' + (result.edition === 'nightly' ? 'Nightly' : result.edition)
  }

  return <div className="nextra-search relative flex min-w-0 items-center">
    <Combobox<SearchHit> items={results} filter={null} value={null} autoHighlight
      inputValue={query} onInputValueChange={changeQuery}
      open={open && Boolean(term)} onOpenChange={setOpen}
      itemToStringLabel={item => item.title}
      onValueChange={item => {
        if (!item || !item.url.startsWith('/') || item.url.startsWith('//')) return
        setMenu(false)
        changeQuery('')
        input.current?.blur()
        router.push(item.url)
      }}>
      <ComboboxInput ref={input} aria-label={labels.search} placeholder={labels.placeholder}
        showTrigger={false} autoComplete="off" className="w-full" />
      {scope && <Button size="icon" variant="ghost" type="button" className="absolute right-0.5 size-7"
        aria-label={global ? labels.local : labels.global} title={global ? labels.local : labels.global}
        aria-pressed={global} onMouseDown={event => event.preventDefault()}
        onClick={() => {
          setResults([])
          setStatus('loading')
          setGlobal(!global)
          input.current?.focus()
          setOpen(Boolean(term))
        }}><Globe aria-hidden="true" className={global ? 'text-primary' : 'text-muted-foreground'} /></Button>}
      <ComboboxContent className="nextra-search-results">
        {scope && <div className="border-b px-3 py-2 text-xs text-muted-foreground">
          {global ? labels.global : labels.local + ' · ' + section(path)}
        </div>}
        {!results.length && <div role="status" className="p-3 text-sm">{labels[status]}</div>}
        <ComboboxList>
          {(item: SearchHit) => <ComboboxItem key={item.url} value={item} className="cursor-pointer items-start px-3 py-2">
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">{section(item.url)}</div>
              <div className="font-semibold wrap-anywhere">
                {highlight(item.title, words)}
                {item.heading && <span className="font-normal"> › {highlight(item.heading, words)}</span>}
              </div>
              {item.excerpt && <div className="line-clamp-2 text-xs leading-5 text-muted-foreground wrap-anywhere">
                {highlight(item.excerpt, words)}
              </div>}
            </div>
          </ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
    {!query && <kbd className="pointer-events-none absolute rounded border bg-background px-1.5 font-mono text-xs text-muted-foreground">/</kbd>}
  </div>
}
