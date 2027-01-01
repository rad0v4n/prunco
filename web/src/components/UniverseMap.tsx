import { useEffect, useMemo, useRef, useState } from 'react'
import { categoryColor } from '../colors'
import { systemOfLoc } from '../locations'
import type { Base, Contract, Materials, System, Universe } from '../types'

interface Props {
  universe: Universe
  bases: Base[] // only bases toggled on
  contracts: Contract[]
  materials: Materials
  focus?: ReadonlySet<string> | null // materials picked in the top bar: only their arrows and labels stay lit
}

interface View { scale: number; cx: number; cy: number }

const MAX_SCALE = 28 // px per world unit; at this zoom the planet ring of a system is readable
const HOVER_SCALE = 7 // zoom from which hovering near a system shows its planets
const HOVER_PX = 45 // cursor distance in px that counts as near a system
const PLANET_RING = 5.5 // world units
const CHAR_W = 7.8
const GREEN = '#3ddc84'
const BLUE = '#4aa3ff'

const fitView = (pts: [number, number][], w: number, h: number, pad: number, cap = MAX_SCALE): View => {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = Math.min(cap, (w - pad * 2) / Math.max(x1 - x0, 1), (h - pad * 2) / Math.max(y1 - y0, 1))
  return { scale, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }
}

function Chips({ x, y, tickers, materials, focus }: { x: number; y: number; tickers: string[]; materials: Materials; focus?: ReadonlySet<string> | null }) {
  let cx = x
  return (
    <g>
      {tickers.map((t) => {
        const w = t.length * CHAR_W + 8
        const { bg, fg } = categoryColor(materials[t]?.category)
        const el = (
          <g key={t} transform={`translate(${cx},${y - 9})`} opacity={focus && !focus.has(t) ? 0.2 : 1}>
            <rect width={w} height={18} fill={bg} stroke={fg} strokeWidth={1} />
            <text x={4} y={14} fill={fg} fontSize={13} fontFamily="monospace">{t}</text>
          </g>
        )
        cx += w + 3
        return el
      })}
    </g>
  )
}

function Arrow({ a, b, color, id, dim }: { a: [number, number]; b: [number, number]; color: string; id: string; dim?: boolean }) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy)
  if (len < 14) return null
  const ux = dx / len
  const uy = dy / len
  return (
    <line
      x1={a[0] + ux * 8} y1={a[1] + uy * 8} x2={b[0] - ux * 10} y2={b[1] - uy * 10}
      stroke={color} strokeWidth={1.6} markerEnd={`url(#${id})`} opacity={dim ? 0.12 : 0.9}
    />
  )
}

export function UniverseMap({ universe, bases, contracts, materials, focus }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<View | null>(null)
  const interacted = useRef(false)
  const fittedOwned = useRef(false)
  const drag = useRef<{ x: number; y: number } | null>(null)

  const sysById = useMemo(() => new Map(universe.systems.map((s) => [s.id, s])), [universe])
  const allPts = useMemo(() => universe.systems.map((s) => [s.x, -s.y] as [number, number]), [universe])
  const minScale = size.w ? fitView(allPts, size.w, size.h, 30, Infinity).scale : 0.1

  const basesBySystem = useMemo(() => {
    const m = new Map<string, Base[]>()
    for (const b of bases) m.set(b.system, [...(m.get(b.system) ?? []), b])
    return m
  }, [bases])
  const destSystems = useMemo(
    () => new Set(contracts.map((c) => (c.to ? systemOfLoc(c.to) : '')).filter(Boolean)),
    [contracts],
  )

  useEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const clamp = (v: View): View => {
    const scale = Math.min(MAX_SCALE, Math.max(minScale, v.scale))
    const xs = allPts.map((p) => p[0])
    const ys = allPts.map((p) => p[1])
    return {
      scale,
      cx: Math.min(Math.max(v.cx, Math.min(...xs)), Math.max(...xs)),
      cy: Math.min(Math.max(v.cy, Math.min(...ys)), Math.max(...ys)),
    }
  }

  // Initial view: whole universe, then zoom onto the visible (owned or contract destination) systems once bases are known.
  useEffect(() => {
    if (!size.w || interacted.current) return
    const owned = [...new Set([...basesBySystem.keys(), ...destSystems])].map((id) => sysById.get(id)).filter((s): s is System => !!s)
    if (owned.length) {
      fittedOwned.current = true
      setView(clamp(fitView(owned.map((s) => [s.x, -s.y]), size.w, size.h, 120, MAX_SCALE * 0.4)))
    } else if (!fittedOwned.current) {
      setView(clamp(fitView(allPts, size.w, size.h, 30, Infinity)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, basesBySystem, destSystems, sysById, allPts])

  const viewRef = useRef(view)
  const raf = useRef(0)
  const mouse = useRef<{ x: number; y: number } | null>(null)
  const [hoverId, setHoverId] = useState<string | undefined>()
  const hoverRef = useRef<string | undefined>(undefined)
  if (!raf.current) viewRef.current = view
  const clampRef = useRef(clamp)
  clampRef.current = clamp

  useEffect(() => {
    const el = box.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const v = viewRef.current
      if (!v) return
      interacted.current = true
      const r = el.getBoundingClientRect()
      const mx = e.clientX - r.left - r.width / 2
      const my = e.clientY - r.top - r.height / 2
      const scale = Math.min(MAX_SCALE, Math.max(minScaleRef.current, v.scale * Math.exp(-e.deltaY * 0.0015)))
      const wx = v.cx + mx / v.scale
      const wy = v.cy + my / v.scale
      mouse.current = { x: e.clientX - r.left, y: e.clientY - r.top }
      commitRef.current(clampRef.current({ scale, cx: wx - mx / scale, cy: wy - my / scale }))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  // Batch view updates to one per frame and only re-render for hover when the targeted system changes.
  const commitRef = useRef((v: View) => { viewRef.current = v })
  commitRef.current = (v: View) => {
    viewRef.current = v
    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      setView(viewRef.current)
      updateHover()
    })
  }
  const updateHover = () => {
    const v = viewRef.current
    const m = mouse.current
    let next: string | undefined
    if (v && m && v.scale >= HOVER_SCALE) {
      const wx = v.cx + (m.x - size.w / 2) / v.scale
      const wy = v.cy + (m.y - size.h / 2) / v.scale
      const cur = hoverRef.current ? sysById.get(hoverRef.current) : undefined
      const near = (t: System, reach: number) => Math.hypot(t.x - wx, -t.y - wy) * v.scale <= reach
      if (cur && near(cur, PLANET_RING * v.scale + 30)) next = cur.id
      else {
        let best = HOVER_PX
        for (const t of universe.systems) {
          const d = Math.hypot(t.x - wx, -t.y - wy) * v.scale
          if (d < best) { best = d; next = t.id }
        }
      }
    }
    if (next !== hoverRef.current) { hoverRef.current = next; setHoverId(next) }
  }
  const minScaleRef = useRef(minScale)
  minScaleRef.current = minScale

  if (!view || !size.w) return <div className="map" ref={box} />

  const sx = (x: number) => size.w / 2 + (x - view.cx) * view.scale
  const sy = (y: number) => size.h / 2 + (y - view.cy) * view.scale
  const visible = (x: number, y: number, m = 160) => x > -m && y > -m && x < size.w + m && y < size.h + m

  // Planet view shows for the system the cursor is close to once zoomed in.
  const expandedId = view.scale >= HOVER_SCALE ? hoverId : undefined

  const planetPos = (s: System, planetId: string): [number, number] | null => {
    const i = s.planets.findIndex((p) => p.id === planetId)
    if (i < 0) return null
    const a = (2 * Math.PI * i) / s.planets.length - Math.PI / 2
    return [s.x + Math.cos(a) * PLANET_RING, -s.y + Math.sin(a) * PLANET_RING]
  }
  // Screen point for a system or planet id; planets only get their own point when their system is in planet view.
  const point = (loc: string): [number, number] | null => {
    const s = sysById.get(systemOfLoc(loc))
    if (!s) return null
    const pp = expandedId === s.id && loc !== s.id ? planetPos(s, loc) : null
    const [wx, wy] = pp ?? [s.x, -s.y]
    return [sx(wx), sy(wy)]
  }

  const greenArrows: { key: string; a: [number, number]; b: [number, number]; dim: boolean }[] = []
  for (const a of bases) {
    for (const b of bases) {
      const shared = a.outputs.filter((t) => b.inputs.includes(t))
      if (a === b || shared.length === 0) continue
      const pa = point(a.planetId)
      const pb = point(b.planetId)
      if (pa && pb) greenArrows.push({ key: `${a.planetId}>${b.planetId}`, a: pa, b: pb, dim: !!focus && !shared.some((t) => focus.has(t)) })
    }
  }
  const blueArrows = contracts.flatMap((c) => {
    const pa = c.from && point(c.from)
    const pb = c.to && point(c.to)
    return pa && pb ? [{ key: c.id, a: pa, b: pb, dim: !!focus && !focus.has(c.ticker) }] : []
  })

  const lanes: string[] = []
  for (const s of universe.systems) {
    for (const cid of s.connections) {
      const t = sysById.get(cid)
      if (!t || t.id < s.id) continue
      const [x1, y1, x2, y2] = [sx(s.x), sy(-s.y), sx(t.x), sy(-t.y)]
      if (visible(x1, y1, 0) || visible(x2, y2, 0)) lanes.push(`M${x1},${y1}L${x2},${y2}`)
    }
  }

  return (
    <div
      className="map"
      ref={box}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        drag.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onLostPointerCapture={() => (drag.current = null)}
      onPointerLeave={() => { mouse.current = null; updateHover() }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        mouse.current = { x: e.clientX - r.left, y: e.clientY - r.top }
        // A drag whose button release was missed must not keep following the mouse.
        if (e.buttons === 0) drag.current = null
        if (!drag.current) { updateHover(); return }
        interacted.current = true
        const dx = e.clientX - drag.current.x
        const dy = e.clientY - drag.current.y
        drag.current = { x: e.clientX, y: e.clientY }
        const v = viewRef.current!
        commitRef.current(clamp({ ...v, cx: v.cx - dx / v.scale, cy: v.cy - dy / v.scale }))
      }}
    >
      <svg width={size.w} height={size.h}>
        <defs>
          {[['arrow-green', GREEN], ['arrow-blue', BLUE]].map(([id, color]) => (
            <marker key={id} id={id} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={9} markerHeight={9} orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0,0L10,5L0,10z" fill={color} />
            </marker>
          ))}
        </defs>
        <path d={lanes.join('')} stroke="#17181c" strokeWidth={1} fill="none" />

        {universe.systems.map((s) => {
          const x = sx(s.x)
          const y = sy(-s.y)
          if (!visible(x, y)) return null
          const owned = basesBySystem.get(s.id)
          const dest = !owned && destSystems.has(s.id)
          const isExpanded = expandedId === s.id
          const color = owned ? '#f2f4f8' : dest ? BLUE : '#6b7280'
          const opacity = owned || dest ? 1 : 0.35
          const r = owned || dest ? 5 : s.cx ? 3.5 : 2.5
          const outputs = [...new Set((owned ?? []).flatMap((b) => b.outputs))]
          return (
            <g key={s.id}>
              {s.cx ? (
                <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={r * 0.35} fill={color} opacity={opacity} />
              ) : (
                <circle cx={x} cy={y} r={r} fill={color} opacity={opacity} />
              )}
              {(owned || dest || view.scale > 6) && (
                <text x={x + 9} y={y + 5} fontSize={13} fill={color} opacity={owned || dest ? 1 : 0.5} fontFamily="monospace">{s.name}</text>
              )}
              {owned && !isExpanded && (
                <Chips x={x + 9 + s.name.length * CHAR_W + 8} y={y} tickers={outputs} materials={materials} focus={focus} />
              )}
              {isExpanded && (
                <g>
                  <circle cx={x} cy={y} r={PLANET_RING * view.scale} fill="none" stroke="#1e2025" strokeDasharray="3 4" />
                  {s.planets.map((p) => {
                    const pp = planetPos(s, p.id)!
                    const px = sx(pp[0])
                    const py = sy(pp[1])
                    const base = owned?.find((b) => b.planetId === p.id)
                    const isDest = contracts.some((c) => c.to === p.id)
                    const pc = base ? '#f2f4f8' : isDest ? BLUE : '#6b7280'
                    const lit = !!base || isDest
                    return (
                      <g key={p.id}>
                        <circle cx={px} cy={py} r={lit ? 5 : 3} fill={pc} opacity={lit ? 1 : 0.5} />
                        <text x={px + 9} y={py + 5} fontSize={12} fill={pc} opacity={lit ? 1 : 0.55} fontFamily="monospace">
                          {p.name}
                        </text>
                        {base && <Chips x={px + 9 + p.name.length * 7.3 + 8} y={py} tickers={base.outputs} materials={materials} focus={focus} />}
                      </g>
                    )
                  })}
                </g>
              )}
            </g>
          )
        })}

        {greenArrows.map((a) => <Arrow key={a.key} a={a.a} b={a.b} color={GREEN} id="arrow-green" dim={a.dim} />)}
        {blueArrows.map((a) => <Arrow key={a.key} a={a.a} b={a.b} color={BLUE} id="arrow-blue" dim={a.dim} />)}
      </svg>
    </div>
  )
}
