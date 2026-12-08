import type { LearningItem } from '../../domain/schema'
import type { TaskProps } from './types'
import { ChoiceList } from './ChoiceList'

type DiagnosisItem = Extract<LearningItem, { type: 'fault_diagnosis' }>
type DiagnosisVariant = DiagnosisItem['variants'][number]

function selectedIds(answer: unknown): string[] {
  return Array.isArray(answer) ? answer.filter((entry): entry is string => typeof entry === 'string') : []
}

export function FaultDiagnosisTask({
  variant,
  answer,
  onChange,
  revealed = false,
}: TaskProps<DiagnosisItem, DiagnosisVariant>) {
  return (
    <div className="task-illustration-stack">
      <div className="scenario-panel">
        <span className="scenario-label">Megfigyelt hiba</span>
        <p>{variant.situation}</p>
      </div>
      <ChoiceList
        legend="Lehetséges okok"
        options={variant.options}
        selected={selectedIds(answer)}
        onChange={onChange}
        revealedIds={revealed ? variant.correctIds : []}
        disabled={revealed}
      />
    </div>
  )
}
