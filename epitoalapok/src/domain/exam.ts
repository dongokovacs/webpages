import type { ExamSession, ItemState, LearningItem } from './schema'

export const DEFAULT_EXAM_ITEM_COUNT = 20
export const DEFAULT_EXAM_DURATION_MS = 25 * 60 * 1000
export const MAX_EXAM_ITEMS_PER_TYPE = 7

export interface ExamSelectionOptions {
  itemCount?: number
  random?: () => number
  now?: number
}

function unseen(state: ItemState | undefined): boolean {
  return !state || (state.status === 'new' && state.history.length === 0)
}

export function selectExamItems(
  items: LearningItem[],
  states: Map<string, ItemState>,
  options: ExamSelectionOptions = {},
): LearningItem[] {
  const itemCount = options.itemCount ?? DEFAULT_EXAM_ITEM_COUNT
  const random = options.random ?? Math.random
  const now = options.now ?? 0
  if (items.length < itemCount) {
    throw new Error(`A vizsgához ${itemCount} különböző feladat szükséges, csak ${items.length} érhető el.`)
  }

  const shuffledItems = [...items]
  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(index, Math.floor(random() * (index + 1)))
    const currentItem = shuffledItems[index]!
    shuffledItems[index] = shuffledItems[swapIndex]!
    shuffledItems[swapIndex] = currentItem
  }
  const byPriority = shuffledItems.sort((a, b) => {
    const priority = (item: LearningItem) => {
      const state = states.get(item.id)
      if (state?.status === 'lapsed') return 3
      if (state?.dueAt !== undefined && state.dueAt <= now) return 2
      return unseen(state) ? 1 : 0
    }
    return priority(b) - priority(a)
  })
  const selected: LearningItem[] = []
  const typeCounts = new Map<string, number>()

  const add = (item: LearningItem) => {
    if (
      selected.length < itemCount &&
      !selected.some((entry) => entry.id === item.id) &&
      (typeCounts.get(item.type) ?? 0) < MAX_EXAM_ITEMS_PER_TYPE
    ) {
      selected.push(item)
      typeCounts.set(item.type, (typeCounts.get(item.type) ?? 0) + 1)
      return true
    }
    return false
  }

  const allCompetencies = [...new Set(items.flatMap((item) => item.competencies))]
  for (const competency of allCompetencies) {
    const choices = byPriority.filter((item) => item.competencies.includes(competency))
    if (!choices.some((item) => selected.some((entry) => entry.id === item.id))) {
      const candidate = choices.find((item) => (typeCounts.get(item.type) ?? 0) < MAX_EXAM_ITEMS_PER_TYPE)
      if (candidate) add(candidate)
    }
  }

  const unseenItems = byPriority.filter((item) => unseen(states.get(item.id)))
  const unseenTarget = Math.ceil(itemCount * 0.4)
  let unseenCount = selected.filter((item) => unseen(states.get(item.id))).length
  for (const item of unseenItems) {
    if (unseenCount >= unseenTarget) break
    if (add(item)) unseenCount += 1
  }
  if (unseenCount < unseenTarget) {
    throw new Error(
      `A vizsgához legalább ${unseenTarget} korábban nem látott feladat szükséges, csak ${unseenCount} érhető el.`,
    )
  }

  for (const item of byPriority) add(item)
  if (selected.length !== itemCount) {
    throw new Error(`Nem állítható össze ${itemCount} feladat a feladattípus-korlátok mellett.`)
  }
  return selected
}

export function createExamSession(
  items: LearningItem[],
  states: Map<string, ItemState>,
  now: number,
  random?: () => number,
): ExamSession {
  const selected = selectExamItems(items, states, {
    now,
    ...(random === undefined ? {} : { random }),
  })
  return {
    id: crypto.randomUUID(),
    startedAt: now,
    deadlineAt: now + DEFAULT_EXAM_DURATION_MS,
    itemIds: selected.map((item) => item.id),
    answers: {},
    flagged: [],
  }
}

export function remainingExamMs(session: ExamSession, now: number): number {
  return Math.max(0, session.deadlineAt - now)
}
