import type { LearningItem } from '../../domain/schema'
import type { LearningVariant } from '../../domain/variants'

export interface TaskProps<TItem extends LearningItem, TVariant extends LearningVariant> {
  item: TItem
  variant: TVariant
  answer: unknown
  onChange: (answer: unknown) => void
  revealed?: boolean
}
