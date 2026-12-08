import { lazy, Suspense } from 'react'
import type { LearningItem } from '../../domain/schema'
import type { LearningVariant } from '../../domain/variants'

const DressTask = lazy(() => import('./DressTask').then((module) => ({ default: module.DressTask })))
const FaultDiagnosisTask = lazy(() =>
  import('./FaultDiagnosisTask').then((module) => ({ default: module.FaultDiagnosisTask })),
)
const ToolbagTask = lazy(() => import('./ToolbagTask').then((module) => ({ default: module.ToolbagTask })))

interface TaskViewProps {
  item: LearningItem
  variant: LearningVariant
  answer: unknown
  onChange: (answer: unknown) => void
  revealed?: boolean
}

export function TaskView({ item, variant, answer, onChange, revealed = false }: TaskViewProps) {
  const fallback = <div className="empty-state" aria-busy="true">A feladat betöltése…</div>
  switch (item.type) {
    case 'dress_worker':
      if (!('equipment' in variant)) throw new Error('Az öltöztetős feladathoz hibás variáns érkezett.')
      return <Suspense fallback={fallback}><DressTask item={item} variant={variant} answer={answer} onChange={onChange} revealed={revealed} /></Suspense>
    case 'fault_diagnosis':
      if (!('situation' in variant)) throw new Error('A hibanyomozó feladathoz hibás variáns érkezett.')
      return <Suspense fallback={fallback}><FaultDiagnosisTask item={item} variant={variant} answer={answer} onChange={onChange} revealed={revealed} /></Suspense>
    case 'toolbag':
      if (!('capacity' in variant)) throw new Error('Az eszköztáska-feladathoz hibás variáns érkezett.')
      return <Suspense fallback={fallback}><ToolbagTask item={item} variant={variant} answer={answer} onChange={onChange} revealed={revealed} /></Suspense>
  }
}
