import { categoryColor } from '../colors'
import { displayName } from '../materials'
import type { Materials } from '../types'

export function MaterialTag({ ticker, materials }: { ticker: string; materials: Materials }) {
  const m = materials[ticker]
  const { bg, fg } = categoryColor(m?.category)
  return (
    <span className="tag" style={{ color: fg, background: bg, borderColor: fg }} title={m ? displayName(m) : ticker}>
      {ticker}
    </span>
  )
}
