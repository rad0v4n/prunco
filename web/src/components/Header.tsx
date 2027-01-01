import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useDismiss } from '../hooks/useDismiss'
import { Icon } from './Icon'

export type MenuName = 'contracts' | 'bases' | 'view' | 'alerts' | 'profile'

interface Props {
  overview: boolean
  open: MenuName | null
  setOpen: (m: MenuName | null) => void
  onToggleMode: () => void
  tool: string
  onTool: () => void
  alertCount: number
  profileName: string
  pulled: string
  onSync: () => void
  totals: ReactNode
  menu: ReactNode
}

export function Header({ overview, open, setOpen, onToggleMode, tool, onTool, alertCount, profileName, pulled, onSync, totals, menu }: Props) {
  const ref = useRef<HTMLElement>(null)
  useDismiss(ref, open !== null, () => setOpen(null))
  const menuRef = useRef<HTMLDivElement>(null)
  // Centre the menu under its button, shifted only as far as needed to stay inside the window.
  useLayoutEffect(() => {
    const header = ref.current
    const menuEl = menuRef.current
    const button = open && header?.querySelector<HTMLElement>(`.btn-${open}`)
    if (!header || !menuEl || !button) return
    const h = header.getBoundingClientRect()
    const b = button.getBoundingClientRect()
    const left = b.left + b.width / 2 - h.left - menuEl.offsetWidth / 2
    menuEl.style.left = `${Math.max(0, Math.min(left, h.width - menuEl.offsetWidth))}px`
  }, [open, overview])
  const btn = (m: MenuName, label: string, extra = '') => (
    <button className={`btn-${m} ${open === m ? 'active' : ''} ${extra}`} onClick={() => setOpen(open === m ? null : m)}>
      <Icon name={m} /> {label}
    </button>
  )
  return (
    <header ref={ref}>
      <div className="left">
        <button
          className="btn-mode"
          title={overview ? 'Overview (click for tools)' : 'Tools (click for overview)'}
          onClick={onToggleMode}
        >
          <Icon name={overview ? 'eye' : 'hammer'} size={18} />
        </button>
        {overview ? (
          <>
            {btn('contracts', 'Contracts')}
            {btn('bases', 'Bases')}
            {btn('view', 'View')}
            {btn('alerts', `Alerts (${alertCount})`, alertCount > 0 ? 'alert-on' : '')}
          </>
        ) : (
          <button className={`btn-tool ${tool === 'supplies' ? 'active' : ''}`} onClick={onTool}>
            <Icon name="supplies" /> Supplies
          </button>
        )}
      </div>
      {totals}
      <div className="right">
        <button className="btn-pulse" title="Pull from FIO now" onClick={onSync}>
          <Icon name="refresh" /> FIO: {pulled}
        </button>
        {btn('profile', profileName || 'Profile')}
      </div>
      {open && (overview || open === 'profile') && <div ref={menuRef} className={`menu menu-${open}`}>{menu}</div>}
    </header>
  )
}
