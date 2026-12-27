const PATHS = {
  copy: 'M9 9h11v11H9z M5 15V4h11',
  check: 'M5 12l5 5 9-10',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  hammer: 'M9 7l5-4 7 7-4 5z M13 11L4 20',
  supplies: 'M3 8l9-4 9 4-9 4z M3 8v8l9 4 9-4V8 M12 12v8',
  contracts: 'M5 5h14v14H5z M9 10h6 M9 14h4',
  bases: 'M4 20V9l8-5 8 5v11 M4 20h16 M9 20v-6h6v6',
  alerts: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 20a2 2 0 0 0 4 0',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 4-6 8-6s8 2 8 6',
  view: 'M3 5h18v14H3z M9 5v14',
  burn: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 1-6 1-10z',
  lines: 'M4 6h16 M4 12h16 M4 18h16 M8 4v4 M15 10v4 M10 16v4',
  factory: 'M3 21V9l6 4V9l6 4V4h6v17z',
  refresh: 'M20 11a8 8 0 1 0-2 6 M20 4v7h-7',
  buy: 'M12 4v12 M6 10l6 6 6-6 M5 20h14',
  sell: 'M12 20V8 M6 14l6-6 6 6 M5 4h14',
  weight: 'M6 8h12l2 12H4z M9 8a3 3 0 1 1 6 0',
  volume: 'M12 3l8 4v10l-8 4-8-4V7z M4 7l8 4 8-4 M12 11v10',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  route: 'M4 12h14 M14 7l5 5-5 5',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5 M12 6v2 M12 16v2',
  edit: 'M4 20l4-1 11-11-3-3L5 16z',
  close: 'M6 6l12 12 M18 6L6 18',
  trash: 'M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13',
  plus: 'M12 5v14 M5 12h14',
  export: 'M12 4v12 M7 11l5 5 5-5 M5 20h14',
  import: 'M12 16V4 M7 9l5-5 5 5 M5 20h14',
}

// Solid (filled) shapes for the main buttons; drawn with evenodd so inner shapes cut holes.
const SOLID: Partial<Record<keyof typeof PATHS, string>> = {
  contracts: 'M5 3h14v18H5z M8 7h8v2H8z M8 11h8v2H8z M8 15h5v2H8z',
  bases: 'M12 2.5l10 9h-3V21h-5v-6h-4v6H5v-9.5H2z',
  alerts: 'M12 2a6 6 0 0 0-6 6v5l-2 3v1h16v-1l-2-3V8a6 6 0 0 0-6-6z M9.5 20a2.5 2.5 0 0 0 5 0z',
  view: 'M3 4h18v16H3z M5 6h4v12H5z M11 6h2v12h-2z M15 6h4v12h-4z',
  profile: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M3 22c0-5 4-8 9-8s9 3 9 8z',
}

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  const solid = SOLID[name]
  if (solid) {
    return (
      <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={solid} fillRule="evenodd" />
      </svg>
    )
  }
  return (
    <svg
      className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
