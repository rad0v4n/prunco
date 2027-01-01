import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { displayName, searchMaterials } from '../materials'
import type { Materials } from '../types'
import type { Loc } from '../locations'
import { MaterialTag } from './MaterialTag'

interface NumberProps {
  value: number
  onChange: (v: number) => void
  min?: number
  step?: number
}

export function NumberInput({ value, onChange, min, step = 1 }: NumberProps) {
  const [text, setText] = useState(String(value))
  useEffect(() => {
    if (Number(text) !== value) setText(String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const set = (v: number) => {
    const next = min !== undefined ? Math.max(min, v) : v
    setText(String(next))
    onChange(next)
  }
  return (
    <div className="num">
      <button type="button" onClick={() => set(value - step)}>−</button>
      <input
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          const n = Number(e.target.value)
          if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(n)
        }}
      />
      <button type="button" onClick={() => set(value + step)}>+</button>
    </div>
  )
}

// Option list drawn over everything else (fixed to the window) so the menu it belongs to can't clip it.
// It sits under its picker, or above when there is more room there, and closes when the page scrolls or resizes.
function DropList({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  useLayoutEffect(() => {
    const r = ref.current?.parentElement?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 8
    const above = r.top - 8
    const up = below < 160 && above > below
    setStyle({
      left: r.left, width: r.width, maxHeight: Math.min(240, up ? above : below),
      ...(up ? { bottom: window.innerHeight - r.top + 2 } : { top: r.bottom + 2 }),
    })
  }, [])
  useEffect(() => {
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) onClose() }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', onClose)
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', onClose) }
  }, [onClose])
  return <ul ref={ref} style={style}>{children}</ul>
}

interface PickerProps { value: string; onChange: (v: string) => void; materials: Materials }

// Searchable material input: matches the ticker (GRN) as well as the name (High-Carb Grains).
export function MaterialPicker({ value, onChange, materials }: PickerProps) {
  const [open, setOpen] = useState(false)
  const results = open ? searchMaterials(value, materials) : []
  return (
    <div className="picker">
      <input
        value={value}
        placeholder="Ticker or name"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) { e.preventDefault(); onChange(results[0].ticker); setOpen(false) }
        }}
      />
      {results.length > 0 && (
        <DropList onClose={() => setOpen(false)}>
          {results.map((m) => (
            <li key={m.ticker} onMouseDown={(e) => { e.preventDefault(); onChange(m.ticker); setOpen(false) }}>
              <MaterialTag ticker={m.ticker} materials={materials} /> {displayName(m)}
            </li>
          ))}
        </DropList>
      )}
    </div>
  )
}

// Searchable system/planet input styled like the material picker.
export function LocationPicker({ value, onChange, locs }: { value: string; onChange: (v: string) => void; locs: Loc[] }) {
  const [open, setOpen] = useState(false)
  const q = value.trim().toLowerCase()
  const results = open ? locs.filter((l) => !q || l.label.toLowerCase().includes(q)).slice(0, 50) : []
  return (
    <div className="picker">
      <input
        value={value}
        placeholder="System or planet"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) { e.preventDefault(); onChange(results[0].id); setOpen(false) }
        }}
      />
      {results.length > 0 && (
        <DropList onClose={() => setOpen(false)}>
          {results.map((l) => (
            <li key={l.id} onMouseDown={(e) => { e.preventDefault(); onChange(l.id); setOpen(false) }}>
              {l.label}
            </li>
          ))}
        </DropList>
      )}
    </div>
  )
}

export interface Option<T extends string> { value: T; label: string }

// Custom dropdown replacing the native <select>, so the list matches the app style.
export function Select<T extends string>({ value, options, onChange }: { value: T; options: Option<T>[]; onChange: (v: T) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown, true)
    return () => document.removeEventListener('mousedown', onDown, true)
  }, [open])
  const current = options.find((o) => o.value === value)
  return (
    <div className="picker select" ref={ref}>
      <button type="button" className="select-btn" onClick={() => setOpen(!open)}>{current?.label ?? ''}</button>
      {open && (
        <DropList onClose={() => setOpen(false)}>
          {options.map((o) => (
            <li key={o.value} className={o.value === value ? 'sel' : ''} onMouseDown={(e) => { e.preventDefault(); onChange(o.value); setOpen(false) }}>
              {o.label}
            </li>
          ))}
        </DropList>
      )}
    </div>
  )
}
