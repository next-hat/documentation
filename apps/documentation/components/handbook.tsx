// A Statefile above its command and host layers. Purely illustrative, with
// fixed technical labels that mirror the references below the illustration.
export function Handbook() {
  return <svg className="docs-handbook" viewBox="0 0 510 290" fill="none" aria-hidden="true">
    <defs>
      <pattern id="manual-dots" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="7" cy="7" r=".9" fill="currentColor" opacity=".18" />
      </pattern>
      <path id="manual-page" d="M119 102 240 32 382 114 261 184Z" />
    </defs>
    <path d="M31 55h448v182H31z" fill="url(#manual-dots)" />
    <g stroke="currentColor" strokeLinejoin="round" strokeWidth="1.25">
      <path strokeDasharray="3 5" opacity=".42" d="M131 33 131 212M261 155V280M370 63V212M239 9V144M42 157l193 112M344 247l111-64M47 119l28-16M417 107l36-20" />
      <path fill="var(--color-muted)" d="m119 172 142 82 121-70v-20L240 82 119 152Z" />
      <path fill="var(--color-card)" d="M119 152 240 82 382 164 261 234Z" />
      <path d="M261 234v20m15-22 41-24m-41 29 41-24m-163-33 76 44" />
      <path d="m130 166 4 2m4 3 4 2m211 15 14-8" stroke="var(--color-primary)" strokeWidth="4" />
      <use href="#manual-page" y="34" fill="var(--color-background)" />
      <use href="#manual-page" y="26" fill="var(--color-secondary)" />
      <path stroke="var(--color-primary)" strokeWidth="2" d="m118 117 143 82 121-70" />
      <use href="#manual-page" fill="var(--color-card)" />
      <path fill="var(--color-primary)" stroke="var(--color-primary)" d="m119 102 17-10 142 82-17 10z" />
      <g transform="matrix(.866 .5 -.866 .5 240 32)">
        <path strokeWidth="3" d="M19 22h58m-58 16h33m-23 13h68m-68 12h48m-48 12h60" />
        <path stroke="var(--color-primary)" strokeWidth="3" d="M19 51h5m-5 12h5m-5 12h5" />
        <rect x="111" y="18" width="34" height="34" rx="3" />
        <path d="m116 35 6-5m-6 5 6 5m18-5-6-5m6 5-6 5m-3-14-6 18" strokeWidth="2" />
        <path d="M19 96h126M19 104h33m64 0h29" opacity=".4" />
      </g>
      <path d="m325 69 40-23h90M108 143H51M350 215l40 23h80" stroke="var(--color-primary)" />
    </g>
    <g fill="var(--color-primary)">
      <circle cx="325" cy="69" r="3" /><circle cx="108" cy="143" r="3" /><circle cx="350" cy="215" r="3" />
    </g>
    <g fill="currentColor" fontFamily="var(--font-mono)" fontWeight="500" fontSize="13">
      <text x="375" y="38">Statefile</text>
      <text x="52" y="135">CLI</text>
      <text x="398" y="230">nanocld</text>
    </g>
  </svg>
}
