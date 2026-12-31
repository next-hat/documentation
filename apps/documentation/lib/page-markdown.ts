// Read the rendered article at click time. MDX source only contains component
// names for Statefiles, installation commands and interactive schema fields.
export function pageMarkdown(article: HTMLElement): string {
  return children(article).trim()
}

function children(element: Element): string {
  return Array.from(element.childNodes, markdown).join('')
}

function codeBlock(pre: Element): string {
  const source = (pre.querySelector('code') ?? pre).textContent.trimEnd()
  const fence = source.includes('```') ? '~~~' : '```'
  return fence + (pre.getAttribute('data-md-language') ?? '') + '\n' + source + '\n' + fence + '\n\n'
}

function table(element: HTMLTableElement): string {
  const rows = Array.from(element.rows, row => Array.from(row.cells, cell => children(cell).trim()))
  // Schema rows have a property name as their row header and can expand into
  // another table. Keep the current expansion as a nested list.
  if (element.classList.contains('api-fields')) {
    return rows.map(([name, value]) => value === undefined
      ? name.replace(/^/gm, '  ')
      : '- **' + name + '** — ' + value.replace(/\s*\n+\s*/g, ' ')
    ).join('\n') + '\n\n'
  }
  if (!rows.length) return ''
  rows.splice(1, 0, rows[0].map(() => '---'))
  return rows.map(row => '| ' + row.map(value => value.replaceAll('|', '\\|').replace(/\n+/g, ' ')).join(' | ') + ' |').join('\n') + '\n\n'
}

function list(element: Element): string {
  const start = Number(element.getAttribute('start') || 1)
  return Array.from(element.children, (item, index) => {
    const marker = element.tagName === 'OL' ? (start + index) + '. ' : '- '
    return marker + children(item).trim().replace(/\n/g, '\n' + ' '.repeat(marker.length))
  }).join('\n') + '\n\n'
}

function markdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? ''
    // MDX inserts newlines between adjacent blocks. Leave code indentation
    // intact by handling preformatted content separately.
    return text.includes('\n') && !text.trim() ? '' : text.replace(/\s+/g, ' ')
  }
  if (!(node instanceof HTMLElement)) return ''
  if (node.matches('script, style, nav, [hidden], .doc-context, figcaption:not(.concept-flow > figcaption)')) return ''
  if (node.matches('.concept-flow figcaption')) return children(node) + '\n\n'
  if (node.matches('.concept-flow li > div')) return Array.from(node.children, markdown).join(' · ')
  if (node.matches('.concept-flow a span')) return children(node) + ' — '
  // Headless UI marks siblings of the open copy menu inert and aria-hidden.
  // The article is still visible and must match the main copy button's output.
  if (node.getAttribute('aria-hidden') === 'true' && !node.matches('main > [inert]')) return ''
  const pre = node.matches('div.nextra-code') && node.querySelector('pre')
  if (pre) return codeBlock(pre)
  if (node.matches('[data-pagefind-ignore]')) return ''
  if (node instanceof HTMLPreElement) return codeBlock(node)
  if (node instanceof HTMLTableElement) return table(node)
  if (node.matches('ul, ol')) return (node.parentElement?.tagName === 'LI' ? '\n' : '') + list(node)
  if (node instanceof HTMLImageElement) return '![' + node.alt + '](' + node.src + ')'
  if (node.matches('button') && !node.matches('th button, [aria-pressed=true]')) return ''

  const text = children(node)
  if (node instanceof HTMLAnchorElement) return text.trim() ? '[' + text.trim() + '](' + node.href + ')' : ''
  if (/^H[1-6]$/.test(node.tagName)) return '#'.repeat(Number(node.tagName[1])) + ' ' + text.trim() + '\n\n'
  if (node.matches('blockquote, .nextra-callout')) return text.trim().replace(/^/gm, '> ') + '\n\n'
  if (node.matches('.api-required')) return ' (' + text + ')'
  switch (node.tagName) {
    case 'P': return text.trim().replace(/ {2,}(?!\n)/g, ' ') + '\n\n'
    case 'BR': return '  \n'
    case 'HR': return '---\n\n'
    case 'STRONG': return '**' + text + '**'
    case 'EM': return '*' + text + '*'
    case 'CODE': return text.includes('`') ? '`` ' + text + ' ``' : '`' + text + '`'
    case 'DIV': return node.closest('.redoc-schema') ? text + '\n' : text
    default: return text
  }
}
