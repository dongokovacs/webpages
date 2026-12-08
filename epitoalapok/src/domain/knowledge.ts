import type { ItemState, LearningItem } from './schema'

export interface KnowledgeIndex {
  finalPercent: number
  provisionalPercent: number
  totalWeight: number
}

export function calculateKnowledgeIndex(
  items: LearningItem[],
  states: Map<string, ItemState>,
): KnowledgeIndex {
  const totalWeight = items.reduce((sum, item) => sum + item.difficulty, 0)
  if (totalWeight === 0) return { finalPercent: 0, provisionalPercent: 0, totalWeight: 0 }

  const finalWeight = items.reduce(
    (sum, item) => sum + (states.get(item.id)?.status === 'consolidated' ? item.difficulty : 0),
    0,
  )
  const provisionalWeight = items.reduce(
    (sum, item) => sum + (states.get(item.id)?.status === 'provisional' ? item.difficulty : 0),
    0,
  )

  return {
    finalPercent: (finalWeight / totalWeight) * 100,
    provisionalPercent: (provisionalWeight / totalWeight) * 100,
    totalWeight,
  }
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`
}
