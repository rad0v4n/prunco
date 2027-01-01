import { useEffect, useState } from 'react'
import { getPrices } from '../api'
import { isLease, type Flags } from '../bases'
import { SUPPLY_EXCHANGES, baseSupplies, nextSupplyCurrency, supplyCurrency, formatSupplies, supplyKey, totalCost, type Part, type SupplyRow, type SupplySettings } from '../supplies'
import type { Base, Materials, Price } from '../types'
import { Icon, type IconName } from './Icon'
import { NumberInput } from './Inputs'
import { MaterialTag } from './MaterialTag'

interface Props {
  bases: Base[]
  leaseFlags: Flags
  materials: Materials
  settings: SupplySettings
  setSettings: (s: SupplySettings) => void
  tick: number
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const price = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

function PartTable({ icon, title, rows, materials, onToggle }: { icon: IconName; title: string; rows: SupplyRow[]; materials: Materials; onToggle: (ticker: string) => void }) {
  return (
    <>
      <div className="supply-part" title={title}>
        <span><Icon name={icon} size={14} /> {title}</span>
        <b>{fmt(totalCost(rows))}</b>
      </div>
      {rows.length === 0 ? (
        <p className="muted supply-none">Nothing consumed.</p>
      ) : (
        <table className="bases-table supply-table">
          <tbody>
            {rows.map((r) => (
              <tr key={r.ticker} className={r.off ? 'off' : ''} onClick={() => onToggle(r.ticker)} title={r.off ? 'Click to count again' : 'Click to leave out'}>
                <td><MaterialTag ticker={r.ticker} materials={materials} /></td>
                <td className="cnum">{fmt(r.amount)}</td>
                <td className="cnum muted" title={r.estimated ? 'Nobody is selling; market average' : undefined}>
                  {r.unitPrice === undefined ? '–' : `${r.estimated ? '~' : ''}${price(r.unitPrice)}`}
                </td>
                <td className="cnum">{r.cost === undefined ? '–' : fmt(r.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // clipboard API needs a secure context; fall back for access over a LAN address
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

function BaseTable({ base, settings, setSettings, prices, materials }: { base: Base; settings: SupplySettings; setSettings: (s: SupplySettings) => void; prices: Record<string, Price>; materials: Materials }) {
  const [copied, setCopied] = useState(false)
  const sup = baseSupplies(base, settings, prices)
  const toggle = (part: Part) => (ticker: string) => {
    const key = supplyKey(base.planetId, part, ticker)
    const off = settings.off ?? []
    setSettings({ ...settings, off: off.includes(key) ? off.filter((k) => k !== key) : [...off, key] })
  }
  return (
    <section className="supply">
      <div className="supply-head">
        <h3>{base.planetName}</h3>
        <span className="supply-total" title={sup.unpriced ? `${sup.unpriced} material(s) have no price on this CX` : undefined}>
          {fmt(sup.total)} {supplyCurrency(settings)}{sup.unpriced > 0 && ' +'}
        </span>
      </div>
      {!settings.hideWorkforce && <PartTable icon="profile" title={`Workforce, ${settings.workforceDays} d`} rows={sup.workforce} materials={materials} onToggle={toggle('workforce')} />}
      {!settings.hideProduction && <PartTable icon="factory" title={`Production, ${settings.productionDays} d`} rows={sup.production} materials={materials} onToggle={toggle('production')} />}
      <button
        className="supply-copy"
        title="Copy this table to the clipboard"
        onClick={async () => {
          await copyText(formatSupplies(base.planetName, settings, sup))
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        <Icon name={copied ? 'check' : 'copy'} /> {copied ? 'Copied' : 'Copy'}
      </button>
    </section>
  )
}

export function SuppliesView({ bases, leaseFlags, materials, settings, setSettings, tick }: Props) {
  const [prices, setPrices] = useState<Record<string, Price>>({})
  const [error, setError] = useState('')
  const currency = supplyCurrency(settings)
  const { cx, station } = SUPPLY_EXCHANGES[currency]
  useEffect(() => {
    let current = true
    getPrices(cx)
      .then((p) => { if (current) { setPrices(p); setError('') } })
      .catch((e) => current && setError(`Prices unavailable: ${e.message}`))
    return () => { current = false }
  }, [cx, tick])

  const sorted = [...bases].sort((a, b) => a.planetName.localeCompare(b.planetName))
  const own = sorted.filter((b) => !isLease(leaseFlags, b.planetId))
  const leased = sorted.filter((b) => isLease(leaseFlags, b.planetId))
  const section = (title: string, list: Base[]) => {
    const sums = list.map((b) => baseSupplies(b, settings, prices))
    const total = sums.reduce((n, x) => n + x.total, 0)
    const unpriced = sums.some((x) => x.unpriced > 0)
    return (
    <>
      <h2 className="section">
        <span>{title}</span>
        <b title={unpriced ? 'Some materials have no price on this CX' : undefined}>{fmt(total)} {currency}{unpriced && ' +'}</b>
      </h2>
      {list.length === 0 ? <p className="muted">None.</p> : (
        <div className="supply-grid">
          {list.map((b) => <BaseTable key={b.planetId} base={b} settings={settings} setSettings={setSettings} prices={prices} materials={materials} />)}
        </div>
      )}
    </>
    )
  }

  return (
    <div className="supplies">
      <div className="supply-settings">
        <div className="field">
          <button
            className={`part-toggle ${settings.hideWorkforce ? '' : 'on'}`}
            title={settings.hideWorkforce ? 'Show workforce supplies' : 'Hide workforce supplies'}
            onClick={() => setSettings({ ...settings, hideWorkforce: !settings.hideWorkforce })}
          ><Icon name="profile" size={16} /></button>
          <NumberInput value={settings.workforceDays} min={0} onChange={(v) => setSettings({ ...settings, workforceDays: v })} />
        </div>
        <div className="field">
          <button
            className={`part-toggle ${settings.hideProduction ? '' : 'on'}`}
            title={settings.hideProduction ? 'Show production supplies' : 'Hide production supplies'}
            onClick={() => setSettings({ ...settings, hideProduction: !settings.hideProduction })}
          ><Icon name="factory" size={16} /></button>
          <NumberInput value={settings.productionDays} min={0} onChange={(v) => setSettings({ ...settings, productionDays: v })} />
        </div>
        <label className={`lease-toggle ${settings.leases ? 'on' : ''}`} title="Show leases">
          <input type="checkbox" checked={settings.leases} onChange={(e) => setSettings({ ...settings, leases: e.target.checked })} />
          Leases
        </label>
        <button
          className="currency-switch" title={`Cheapest ask on the ${station} CX (${cx}). Click to switch currency`}
          onClick={() => setSettings({ ...settings, currency: nextSupplyCurrency(currency) })}
        ><Icon name="coin" size={14} /> {currency}</button>
      </div>
      {error && <p className="low">{error}</p>}
      {bases.length === 0 && <p className="muted">No bases loaded. Add your FIO key in Profile.</p>}
      {section('Own bases', own)}
      {settings.leases && <><hr className="supply-divider" />{section('Leases', leased)}</>}
    </div>
  )
}
