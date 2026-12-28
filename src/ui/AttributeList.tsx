import { ATTRIBUTE_IDS, ATTRIBUTES } from '../domain/attributes'
import { levelFromXp } from '../domain/leveling'
import type { Totals } from '../domain/progress'
import { ATTRIBUTE_ICONS } from './attributeIcons'
import { ProgressBar } from './ProgressBar'

export function AttributeList({ attributes }: { attributes: Totals['attributes'] }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-4">
      {ATTRIBUTE_IDS.map((id) => {
        const Icon = ATTRIBUTE_ICONS[id]
        const info = levelFromXp(attributes[id], 'attribute')
        return (
          <div key={id}>
            <div className="mb-1.5 flex items-center gap-1.5 font-bold">
              <Icon size={22} strokeWidth={1.8} color={`var(--color-${id})`} aria-hidden="true" />
              {ATTRIBUTES[id]}
              <b className="ml-auto text-xl font-extrabold" aria-label={`nível ${info.level}`}>{info.level}</b>
            </div>
            <ProgressBar thin value={info.progress} label={`XP de ${ATTRIBUTES[id]}`} color={`var(--color-${id})`} />
          </div>
        )
      })}
    </div>
  )
}
