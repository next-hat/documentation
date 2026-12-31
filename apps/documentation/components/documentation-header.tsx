'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Check, ChevronDown, Menu, SearchIcon, X } from 'lucide-react'
import { GitHubIcon } from 'nextra/icons'
import { setMenu, useMenu, useThemeConfig } from 'nextra-theme-docs'
import { PublicHeader, PublicHeaderBrand, PublicHeaderLink, PublicHeaderNavigation } from '@next-hat/ui/components/header/public-header'
import { Button } from '@next-hat/ui/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@next-hat/ui/components/ui/dropdown-menu'
import { LanguageSwitcher, ThemeSwitcher } from './documentation-controls'
import { localePath, routeLocale, type Locale } from '@/lib/locales'
import { containsRoute, nanoclVersion, productRoot } from '@/lib/documentation-routes'
import { useEffect, useRef, type ComponentProps } from 'react'

export function DocumentationHeader({ locale, labels, products, versions }: {
  locale: Locale
  products: { path: string; label: string }[]
  versions: { href: string; name: string; status: string; current: boolean }[]
  labels: {
    product: string
    version: string
    docs: string
    platform: string
    search: string
    sections: string
    openSource: string
    guides: string
    references: string
    blog: string
    language: string
    theme: ComponentProps<typeof ThemeSwitcher>['labels']
  }
}) {
  const { search } = useThemeConfig()
  const menu = useMenu()
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menu) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      setMenu(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [menu])
  const pathname = routeLocale(usePathname()).path
  const product = products.find(item => item.path === productRoot(pathname))
  const section = product?.label ?? (pathname === '/open-source' ? labels.openSource : labels.docs)
  const version = versions.find(item => item.current)
  const root = nanoclVersion(pathname)?.root ?? product?.path
  const inlineSearch = pathname === '/' || pathname === '/search'
  const links = [
    ...(root && root !== '/guides'
      ? [{ path: root + '/references', href: root + '/references', label: labels.references }]
      : [{ path: '/platform', href: '/platform', label: labels.platform },
        { path: '/open-source', href: '/open-source', label: labels.openSource }]),
    { path: '/guides', href: '/guides', label: labels.guides },
    { path: '/blog', href: 'https://next-hat.com/blog', label: labels.blog }
  ]
  const active = (path: string) => containsRoute(path, pathname)

  return <PublicHeader brand={<div className="docs-brand flex min-w-0 items-center gap-1">
    <PublicHeaderBrand homeHref={localePath('/', locale)} />
    <span aria-hidden="true" className="text-primary sm:ml-2">/</span>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" className="min-w-0 px-1.5" aria-label={labels.product + ' · ' + section}>
          <span className="truncate">{product?.path === '/platform' ? 'Platform' : section}</span>
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-max min-w-52 max-w-[calc(100vw-1rem)]"><DropdownMenuGroup>
        {[{ path: '/', label: labels.docs }, ...products, { path: '/open-source', label: labels.openSource }].map(item =>
          <DropdownMenuItem asChild key={item.path}>
            <Link href={localePath(item.path, locale)} onClick={() => setMenu(false)} aria-current={product === item || item.path === pathname ? 'true' : undefined}>
              {item.label}{(product === item || item.path === pathname) && <Check className="ml-auto" aria-hidden="true" />}
            </Link>
          </DropdownMenuItem>)}
      </DropdownMenuGroup></DropdownMenuContent>
    </DropdownMenu>
    {version && <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" className="docs-edition px-2 text-xs" aria-label={[labels.version, version.name, version.status].filter(Boolean).join(' · ')}>
          <span className="font-mono">{version.name}</span>
          {version.status && <span className="hidden text-muted-foreground lg:inline">{version.status}</span>}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-max min-w-48 max-w-[calc(100vw-1rem)]"><DropdownMenuGroup>
        {versions.map(item => <DropdownMenuItem asChild key={item.href}>
          <Link href={item.href} onClick={() => setMenu(false)} aria-current={item.current ? 'page' : undefined}>
            {[item.name, item.status].filter(Boolean).join(' · ')}{item.current && <Check className="ml-auto" aria-hidden="true" />}
          </Link>
        </DropdownMenuItem>)}
      </DropdownMenuGroup></DropdownMenuContent>
    </DropdownMenu>}
  </div>}>
    {!inlineSearch && <>
      <div className="hidden min-w-0 md:block">{search}</div>
      <button type="button" onClick={() => {
        setMenu(true)
        requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.nextra-mobile-nav input')?.focus())
      }} aria-label={labels.search} className="flex size-8 items-center justify-center md:hidden">
        <SearchIcon size={18} aria-hidden="true" />
      </button>
    </>}
    <a href="https://github.com/next-hat/documentation" aria-label="GitHub" className="hidden size-8 shrink-0 lg:flex items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
      <GitHubIcon height="24" aria-hidden="true" />
    </a>
    <PublicHeaderNavigation className="lg:hidden xl:flex" aria-label={labels.sections}>
      {links.map(link => <PublicHeaderLink key={link.path} href={localePath(link.href, locale)} active={active(link.path)}>{link.label}</PublicHeaderLink>)}
    </PublicHeaderNavigation>
    <LanguageSwitcher locale={locale} label={labels.language} />
    <ThemeSwitcher labels={labels.theme} />
    {pathname === '/' && <Button asChild className="hidden md:inline-flex">
      <a href="https://next-hat.com/console">Console</a>
    </Button>}
    <div className="hidden md:block xl:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={labels.sections}><Menu aria-hidden="true" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-max min-w-48"><DropdownMenuGroup>
          {links.map(link => <DropdownMenuItem asChild key={link.path}><Link href={localePath(link.href, locale)} aria-current={active(link.path) ? 'page' : undefined}>{link.label}</Link></DropdownMenuItem>)}
        </DropdownMenuGroup></DropdownMenuContent>
      </DropdownMenu>
    </div>
    <Button ref={menuButton} variant="ghost" size="icon" className="docs-menu md:hidden" aria-label={labels.sections} aria-expanded={menu} onClick={() => setMenu(previous => !previous)}>
      {menu ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
    </Button>
  </PublicHeader>
}
