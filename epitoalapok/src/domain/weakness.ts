import type { Attempt, Competency, Dimension, ItemState, LearningItem, StoredAttempt } from './schema'
import { competencies, dimensions } from './schema'

export interface WeaknessCell {
  competency: Competency
  dimension: Dimension
  attempts: StoredAttempt[]
  rate: number | undefined
}

export interface WeaknessRank {
  competency: Competency
  rate: number
  weight: number
  lapsedCount: number
  score: number
  itemIds: string[]
}

export interface WrongChoicePattern {
  competency: Competency
  label: string
  count: number
}

const competencyLabels: Record<Competency, string> = {
  ppe_head: 'Védősisak',
  ppe_respiratory: 'Védőálarc',
  ppe_eye: 'Védőszemüveg',
  ppe_hand: 'Kesztyűk',
  ppe_foot_knee: 'Munkalábbeli és térdvédő',
  len_short: 'Rövid hosszmérés',
  len_medium: 'Közepes hosszmérés',
  len_long: 'Nagy távolság mérése',
  angle_check: 'Szög ellenőrzése',
  angle_digital: 'Digitális szögmérés',
  angle_copy: 'Szög átvitele',
}

const dimensionLabels: Record<Dimension, string> = {
  select: 'Kiválasztás',
  diagnose: 'Hibadiagnosztika',
}

export function getCompetencyLabel(competency: Competency): string {
  return competencyLabels[competency]
}

export function getDimensionLabel(dimension: Dimension): string {
  return dimensionLabels[dimension]
}

export function createWeaknessMatrix(
  items: LearningItem[],
  attempts: StoredAttempt[],
): WeaknessCell[] {
  return competencies.flatMap((competency) =>
    dimensions.map((dimension) => {
      const itemIds = new Set(
        items
          .filter((item) => item.competencies.includes(competency) && item.dimension === dimension)
          .map((item) => item.id),
      )
      const recent = attempts
        .filter((attempt) => itemIds.has(attempt.itemId))
        .sort((a, b) => b.at - a.at)
        .slice(0, 10)
      return {
        competency,
        dimension,
        attempts: recent,
        rate:
          recent.length < 2
            ? undefined
            : recent.filter((attempt) => attempt.score >= 0.8).length / recent.length,
      }
    }),
  )
}

export function rankWeaknesses(
  items: LearningItem[],
  states: Record<string, ItemState>,
  attempts: StoredAttempt[],
): WeaknessRank[] {
  return competencies
    .map((competency) => {
      const related = items.filter((item) => item.competencies.includes(competency))
      const itemIds = new Set(related.map((item) => item.id))
      const recent = attempts
        .filter((attempt) => itemIds.has(attempt.itemId))
        .sort((a, b) => b.at - a.at)
        .slice(0, 10)
      const lapsedCount = related.filter((item) => states[item.id]?.status === 'lapsed').length
      if (recent.length < 2 && lapsedCount === 0) return undefined
      const rate = recent.length
        ? recent.filter((attempt) => attempt.score >= 0.8).length / recent.length
        : 0
      const weight =
        related.reduce((sum, item) => sum + item.difficulty, 0) / Math.max(related.length, 1)
      return {
        competency,
        rate,
        weight,
        lapsedCount,
        score: (1 - rate) * weight + lapsedCount * 0.25,
        itemIds: related.map((item) => item.id),
      }
    })
    .filter((entry): entry is WeaknessRank => entry !== undefined)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

function findChoiceLabel(item: LearningItem, choiceId: string): string | undefined {
  for (const variant of item.variants) {
    if ('equipment' in variant) {
      const option = variant.equipment.find((entry) => entry.id === choiceId)
      if (option) return option.label
    }
    if ('options' in variant) {
      const option = variant.options.find((entry) => entry.id === choiceId)
      if (option) return option.label
    }
  }
  return undefined
}

export function repeatedWrongChoices(
  items: LearningItem[],
  attempts: StoredAttempt[],
): WrongChoicePattern[] {
  const itemById = new Map(items.map((item) => [item.id, item]))
  const counts = new Map<string, { competency: Competency; label: string; count: number }>()

  for (const attempt of attempts) {
    const item = itemById.get(attempt.itemId)
    if (!item) continue
    for (const wrongChoice of attempt.wrongChoices ?? []) {
      const label =
        findChoiceLabel(item, wrongChoice) ??
        (wrongChoice.trim() ? `Válasz: ${wrongChoice}` : undefined)
      if (!label) continue
      for (const competency of item.competencies) {
        const key = `${competency}:${label}`
        const current = counts.get(key)
        counts.set(key, {
          competency,
          label,
          count: (current?.count ?? 0) + 1,
        })
      }
    }
  }

  return [...counts.values()]
    .filter((entry) => entry.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
}

export function isSuccess(attempt: Attempt, passThreshold = 0.8): boolean {
  return attempt.score >= passThreshold
}
