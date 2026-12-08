import type { ItemState, LearningItem, LearningVariant } from './schema'

export type { LearningVariant } from './schema'

export function chooseVariant(
  item: LearningItem,
  state: ItemState | undefined,
): LearningVariant | undefined {
  const seen = new Set(state?.seenVariantIds ?? [])
  const unseenVariant = item.variants.find((variant) => !seen.has(variant.id))
  if (unseenVariant) return unseenVariant

  return undefined
}
