import { OP_LABEL, currentAmount } from '../alerts'
import type { Alert, Base, Materials } from '../types'
import { Icon } from './Icon'
import { MaterialTag } from './MaterialTag'

interface Props {
  hits: Alert[]
  bases: Base[]
  materials: Materials
  onDismiss: (id: string) => void
}

export function Toasts({ hits, bases, materials, onDismiss }: Props) {
  return (
    <div className="toasts">
      {hits.map((a) => (
        <div key={a.id} className="toast">
          <span>
            <MaterialTag ticker={a.ticker} materials={materials} /> on {bases.find((b) => b.planetId === a.base)?.planetName ?? a.base}:{' '}
            <strong>{currentAmount(a, bases)}</strong> ({OP_LABEL[a.op]} {a.amount})
          </span>
          <button title="Close" onClick={() => onDismiss(a.id)}><Icon name="close" /></button>
        </div>
      ))}
    </div>
  )
}
