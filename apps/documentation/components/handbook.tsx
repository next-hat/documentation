// The four services around a field guide. All strokes and surfaces follow the UI theme.
export function Handbook() {
  const paper = 'hsl(var(--card))'
  const side = 'hsl(var(--muted))'
  const accent = 'hsl(var(--primary))'
  return <svg className="docs-handbook" viewBox="0 0 640 430" fill="none" aria-hidden="true">
    <defs>
      <pattern id="docs-grid" width="48" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 12 24 0 48 12 24 24Z" stroke="currentColor" opacity=".1" />
      </pattern>
      <radialGradient id="grid-fade">
        <stop offset=".45" stopColor="white" />
        <stop offset="1" stopColor="white" stopOpacity="0" />
      </radialGradient>
      <mask id="docs-grid-mask"><ellipse cx="320" cy="215" rx="340" ry="215" fill="url(#grid-fade)" /></mask>
      <g id="service-base">
        <path d="M-65 0v12L0 45l65-33V0" fill={side} />
        <path d="M-65 0 0-33 65 0 0 33ZM0 33v12" fill={paper} />
        <path d="m-56 11 26 13" opacity=".5" />
        <path d="m40 19 13-6.5" stroke={accent} strokeWidth="3" />
      </g>
      <path id="docs-wire" d="M108 107 532 319M108 319 532 107" />
    </defs>
    <rect width="640" height="430" fill="url(#docs-grid)" mask="url(#docs-grid-mask)" />
    <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor">
      <path d="M108 107 320 4 532 107V319L320 425 108 319Z" strokeDasharray="2 6" opacity=".22" />
      <use href="#docs-wire" stroke={accent} strokeWidth="11" opacity=".1" />
      <use href="#docs-wire" stroke={accent} opacity=".7" />
      <use href="#docs-wire" className="docs-signal" stroke={accent} strokeDasharray="17 310" strokeDashoffset="-73" strokeWidth="4" />
      {/* Monitoring */}
      <g transform="translate(108 107)">
        <use href="#service-base" />
        <path fill={side} d="M-44-44v45L1 24 44 2v-46Z" />
        <path fill={paper} d="m-44-44 43-22 45 22L1-21Z" />
        <path d="M1-21v45M-44-22 1 1l43-22m-74-22 26-13m-18 17 26-13m-18 17 26-13M-35-28l23 12m-23 10L-12 6" />
        <path d="m9-14 6-3m6-3 6-3m6-3 4-2M9 8l6-3m6-3 6-3m6-3 4-2" stroke={accent} strokeWidth="2.6" />
      </g>
      {/* WireGuard */}
      <g transform="translate(532 107)">
        <use href="#service-base" />
        <path fill={paper} d="M0-73q14 14 35 15v23Q35 1 0 16-35 1-35-35v-23Q-14-59 0-73Z" />
        <path d="M0-63q13 10 27 12v16Q27-6 0 7-27-6-27-35v-16q14-2 27-12Z" opacity=".55" />
        <path d="m-13-30 9 10 19-21" stroke={accent} strokeWidth="4" />
      </g>
      {/* Registry */}
      <g transform="translate(108 319)">
        <use href="#service-base" />
        <path d="m-39-39 39-20 39 20v40L0 21-39 1Z" fill={side} />
        <path d="M0 21v-40l39-20v40ZM0-19l-39-20 39-20 39 20Z" fill={paper} />
        <path d="m-25-46 39 20v15l5-6 6 1v-16l-39-20Z" fill={accent} stroke={accent} />
        <path d="m-30-10 14 7m-14-1 8 4" />
      </g>
      {/* Workstation */}
      <g transform="translate(532 319)">
        <use href="#service-base" />
        <path fill={side} d="m-47 1 35-18 58 29-34 18Z" />
        <path fill={paper} d="M-12-17v-49l58 29v49Z" />
        <path d="m-28 1 32 16m-24-20 42 21m-34-25 42 21" opacity=".55" />
        <path d="m-2-45 8 11-8 3m16 6 13 6.5" stroke={accent} strokeWidth="3" />
      </g>
      {/* Bound handbook */}
      <g transform="translate(320 213)">
        <path fill={side} d="m-119-10 102-52 136 68v24L17 82l-136-68Z" />
        <path fill={paper} d="m-113-9 129 65 97-49v21L16 77l-129-65Z" />
        <path d="M16 56v21m6-17 84-42M22 69l70-35m-189-26L4 59m-73-30 43 21" opacity=".45" />
        <path d="m-119-15 102-52 136 68v6L17 58l-136-68Z" fill={side} />
        <path d="m-119-15 102-52 136 68L17 53Z" fill={paper} />
        <path d="m-119-15 14-7L31 46l-14 7v29l-136-68Z" fill={accent} />
        <path d="m-119-15 136 68v29" />
        <path d="m59 41 18-9v35l-9-3-9 12Z" fill={accent} />
        <g transform="matrix(.96 .48 -.96 .48 -17 -56)">
          <rect x="7" y="6" width="113" height="70" rx="3" />
          <path d="M23 60V22l40 38V22" stroke={accent} strokeWidth="8" strokeLinecap="square" />
          <path d="M79 24h26M79 35h26M79 46h16M79 57h22" strokeWidth="3" />
        </g>
      </g>
    </g>
    <g textAnchor="middle" fill="currentColor" fontFamily="var(--font-mono)" fontSize="17">
      <text x="108" y="182">Monitoring</text><text x="532" y="182">WireGuard</text>
      <text x="108" y="394">Registry</text><text x="532" y="394">Home</text>
    </g>
  </svg>
}
