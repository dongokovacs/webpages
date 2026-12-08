import type { LearningItem } from '../../domain/schema'
import type { TaskProps } from './types'
import { ChoiceList } from './ChoiceList'

type DressItem = Extract<LearningItem, { type: 'dress_worker' }>
type DressVariant = DressItem['variants'][number]

function selectedIds(answer: unknown): string[] {
  return Array.isArray(answer) ? answer.filter((entry): entry is string => typeof entry === 'string') : []
}

export function DressTask({
  variant,
  answer,
  onChange,
  revealed = false,
}: TaskProps<DressItem, DressVariant>) {
  return (
    <div className="task-illustration-stack">
      <div className="scenario-panel">
        <span className="scenario-label">Munkaszituáció</span>
        <p>{variant.scenario}</p>
      </div>
      <ChoiceList
        legend="Védőfelszerelés"
        options={variant.equipment}
        selected={selectedIds(answer)}
        onChange={onChange}
        revealedIds={revealed ? variant.required : []}
        disabled={revealed}
      />
    </div>
  )
}
