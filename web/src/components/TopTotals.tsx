import { Fragment } from 'react'
import { MAIN_CURRENCY, balanceOf, currencyList, nextCurrency } from '../currency'
import type { outputTotals } from '../alerts'
import type { Materials, Snapshot } from '../types'
import { HoverTip } from './HoverTip'
import { Icon } from './Icon'
import { MaterialTag } from './MaterialTag'

interface Props {
  snapshot: Snapshot | null
  currency: string
  setCurrency: (c: string) => void
  totals: ReturnType<typeof outputTotals> | null // null hides the materials (tools mode)
  materials: Materials
  picked: ReadonlySet<string>
  onPick: (ticker: string) => void
  onHover: (ticker: string | null) => void
}

// Centre of the header: the balance (click to switch currency), a splitter and the stock of what the bases make.
export function TopTotals({ snapshot, currency, setCurrency, totals, materials, picked, onPick, onHover }: Props) {
  const currencies = currencyList(snapshot)
  const shown = currencies.includes(currency) ? currency : MAIN_CURRENCY
  const balance = snapshot ? balanceOf(snapshot, shown) : undefined
  const showTotals = totals !== null && totals.length > 0
  return (
    <div className="totals">
      {balance !== undefined && (
        <HoverTip
          className="ica"
          tip={Object.entries(snapshot?.currencies ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([c, v]) => (
            <Fragment key={c}><span>{c}</span><b>{Math.round(v).toLocaleString()}</b></Fragment>
          ))}
        >
          <button className="currency" title={currencies.length > 1 ? 'Switch currency' : undefined} onClick={() => setCurrency(nextCurrency(currencies, shown))}>
            <Icon name="coin" size={16} /> {balance.toLocaleString(undefined, { maximumFractionDigits: 0 })} {shown}
          </button>
        </HoverTip>
      )}
      {balance !== undefined && showTotals && <span className="splitter" />}
      {showTotals && totals.map((t) => (
        <HoverTip
          key={t.ticker}
          className={`pick ${picked.size > 0 && !picked.has(t.ticker) ? 'off' : ''}`}
          onHover={(on) => onHover(on ? t.ticker : null)}
          onClick={() => onPick(t.ticker)}
          tip={<>
            <span>Now</span><b>{t.amount.toLocaleString()}</b>
            <span>Incoming</span><b className="plus">+{Math.round(t.incoming).toLocaleString()}</b>
            <span>After orders</span><b>{Math.round(t.amount + t.incoming).toLocaleString()}</b>
          </>}
        >
          <MaterialTag ticker={t.ticker} materials={materials} /> {t.amount.toLocaleString()}
        </HoverTip>
      ))}
    </div>
  )
}
