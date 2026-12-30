import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { apiSearchLabels, redocLabels } from '@/lib/redoc-labels'
import type { ApiItem, ApiModel } from '@/lib/redoc-model'
import { createApiIndex, searchApi } from '@/lib/redoc-search'

function ItemName({ item }: { item: ApiItem }) {
  if (item.type !== 'operation') return <span>{item.name}</span>
  return <><span className="operation-type" data-method={item.httpVerb}>{item.httpVerb}</span><span>{item.operationId}</span></>
}

function groups(entries: ApiItem[]) {
  const menu: { item: ApiItem; children: ApiItem[] }[] = []
  for (const item of entries) {
    if (item.type === 'tag' || item.type === 'section') menu.push({ item, children: [] })
    else menu.at(-1)?.children.push(item)
  }
  return menu
}

function ApiMenu({ entries, onNavigate }: { entries: ApiItem[]; onNavigate: () => void }) {
  const menu = useMemo(() => groups(entries), [entries])
  const [current, setCurrent] = useState('')
  const [expanded, setExpanded] = useState('')
  const list = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const targets = entries.map(({ id }) => document.getElementById(id))
    const offset = document.querySelector('header')?.getBoundingClientRect().height ?? 64
    function track() {
      // The reference is ordered. Only read the positions needed to locate the
      // active item, including after a schema changes the document height.
      let start = 0
      let end = targets.length
      while (start < end) {
        const mid = Math.floor((start + end) / 2)
        if ((targets[mid]?.getBoundingClientRect().top ?? Infinity) <= offset + 2) start = mid + 1
        else end = mid
      }
      setCurrent(entries[start - 1]?.id ?? '')
    }
    track()
    window.addEventListener('scroll', track, { passive: true })
    return () => window.removeEventListener('scroll', track)
  }, [entries])
  useEffect(() => {
    const parent = menu.find(({ item, children }) => item.id === current || children.some(child => child.id === current))
    setExpanded(parent?.item.id ?? '')
  }, [current, menu])
  useEffect(() => {
    // Scroll the sidebar only. scrollIntoView would also move the document.
    const element = list.current?.querySelector('[aria-current="location"]')
    if (!element || !list.current) return
    const box = element.getBoundingClientRect()
    const frame = list.current.getBoundingClientRect()
    if (box.top < frame.top || box.bottom > frame.bottom) list.current.scrollTop += box.top - frame.top - 24
  }, [current, expanded])

  function link(item: ApiItem) {
    return <li key={item.id} data-item-id={item.id}>
      <a href={`#${item.id}`} aria-current={current === item.id ? 'location' : undefined} onClick={onNavigate}>
        <ItemName item={item} />
      </a>
    </li>
  }
  return <ul className="api-menu" ref={list}>
    {menu.map(({ item, children }) => children.length ? <li key={item.id} data-item-id={item.id}>
      <button type="button" aria-expanded={expanded === item.id} aria-current={current === item.id ? 'location' : undefined}
        onClick={() => setExpanded(expanded === item.id ? '' : item.id)}>
        {item.name}<ChevronRight aria-hidden="true" size={14} />
      </button>
      {expanded === item.id && <ul>{children.map(link)}</ul>}
    </li> : link(item))}
  </ul>
}

export function RedocSidebar({ model, locale }: { model: ApiModel; locale: Locale }) {
  const { placeholder, clear } = apiSearchLabels[locale]
  const input = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLUListElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const searchId = useId()
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const index = useMemo(() => createApiIndex(model), [model])
  const matches = useMemo(() => searchApi(index, query), [index, query])
  const searching = query.trim().length > 0

  useEffect(() => {
    // A user can start typing while the static API page is hydrating.
    if (input.current?.value) setQuery(input.current.value)
  }, [])
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true })
  }, [open])

  function update(value: string) {
    if (results.current) results.current.scrollTop = 0
    setQuery(value)
    setActive(0)
  }

  function select(item: ApiItem) {
    update('')
    setOpen(false)
    const section = document.getElementById(item.id)
    window.location.hash = item.id
    section?.scrollIntoView()
    section?.focus({ preventScroll: true })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      if (query) update('')
      else if (open) {
        setOpen(false)
        toggle.current?.focus()
      }
    } else if (event.key === 'Enter' && matches[active]) {
      event.preventDefault()
      select(matches[active])
    } else if (matches.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
      setActive(next)
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
  }

  return <>
    <button className="api-search-toggle" type="button" ref={toggle} onClick={() => setOpen(!open)}
      aria-controls={searchId} aria-expanded={open} aria-label={placeholder}>
      {open ? <X aria-hidden="true" /> : <Search aria-hidden="true" />}
    </button>
    <nav id={searchId} className="menu-content" data-open={open} aria-label={model.info.title} data-pagefind-ignore>
      <div className="api-search" role="search" aria-label={placeholder}>
        <Search size={16} aria-hidden="true" />
        <input ref={input} className="search-input" role="combobox" inputMode="search"
          placeholder={placeholder} aria-label={placeholder} autoComplete="off" spellCheck={false}
          aria-expanded={!!matches.length} aria-controls={matches.length ? listId : undefined}
          aria-autocomplete="list" aria-activedescendant={matches[active] ? `${listId}-${active}` : undefined}
          value={query} onChange={event => update(event.target.value)} onKeyDown={onKeyDown} />
        {query && <button type="button" aria-label={clear} onClick={() => { update(''); input.current?.focus() }}>
          <X size={16} aria-hidden="true" />
        </button>}
      </div>
      {!searching ? <ApiMenu entries={model.entries} onNavigate={() => setOpen(false)} /> : matches.length === 0
        ? <p className="api-search-empty" role="status">{redocLabels[locale].noResultsFound}</p>
        : <ul ref={results} className="api-search-results" id={listId} role="listbox" aria-label={placeholder}>
          {matches.map((item, i) => <li key={item.id} id={`${listId}-${i}`} role="option"
            aria-selected={active === i} onClick={() => select(item)}>
            <ItemName item={item} />
            {item.type === 'operation' && <small>{item.path}</small>}
          </li>)}
        </ul>}
      <a className="api-credit" href="https://redocly.com/redoc/">Redoc by Redocly ↗</a>
    </nav>
  </>
}
