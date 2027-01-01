import { useState, type ReactNode } from 'react'

// Item with a hover menu that opens just below the header, however tall the header has grown.
export function HoverTip({ className = '', tip, children, onHover, onClick }: { className?: string; tip: ReactNode; children: ReactNode; onHover?: (on: boolean) => void; onClick?: () => void }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  return (
    <span
      className={`total-item ${className}`}
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        const h = e.currentTarget.closest('header')?.getBoundingClientRect()
        setPos({ x: r.left + r.width / 2, y: h?.bottom ?? r.bottom })
        onHover?.(true)
      }}
      onClick={onClick}
      onMouseLeave={() => { setPos(null); onHover?.(false) }}
    >
      {children}
      {pos && <span className="tip" style={{ left: pos.x, top: pos.y }}>{tip}</span>}
    </span>
  )
}
