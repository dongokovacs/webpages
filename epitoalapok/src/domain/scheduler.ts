import type { Attempt, ItemState, LearningItem } from './schema'

export const MIN_RETEST_DELAY_MS = 48 * 60 * 60 * 1000
export const PROVISIONAL_DELAY_MS = 72 * 60 * 60 * 1000
export const RETEST_INTERVALS_MS = [7, 21].map((days) => days * 24 * 60 * 60 * 1000)
export const MAX_RETEST_HISTORY = 20

export interface AttemptTransition {
  state: ItemState
  attempt: Attempt
  countedAsRetest: boolean
}

export function createInitialItemState(itemId: string, at: number): ItemState {
  return {
    itemId,
    status: 'new',
    level: 0,
    lastSeenAt: at,
    seenVariantIds: [],
    history: [],
  }
}

export function isRetestDue(state: ItemState, now: number): boolean {
  return (
    (state.status === 'provisional' || state.status === 'consolidated') &&
    state.dueAt !== undefined &&
    now >= state.dueAt
  )
}

export function transitionAttempt(
  item: LearningItem,
  current: ItemState | undefined,
  incomingAttempt: Attempt,
): AttemptTransition {
  const previous = current ?? createInitialItemState(item.id, incomingAttempt.at)
  const now = Math.max(incomingAttempt.at, previous.lastSeenAt)
  let attempt: Attempt = { ...incomingAttempt, at: now }
  let countedAsRetest = false

  if (!item.variants.some((variant) => variant.id === attempt.variantId)) {
    throw new Error(`Variant "${attempt.variantId}" does not belong to item "${item.id}".`)
  }

  if (attempt.mode === 'retest') {
    if (previous.status !== 'provisional' && previous.status !== 'consolidated') {
      throw new Error(`Item "${item.id}" is not eligible for a retest.`)
    }
    if (previous.seenVariantIds.includes(attempt.variantId)) {
      throw new Error(`Retest variant "${attempt.variantId}" has already been seen.`)
    }
    const lastRetest = previous.history.findLast((entry) => entry.mode === 'retest')
    if (lastRetest && now - lastRetest.at < 24 * 60 * 60 * 1000) {
      throw new Error('A retest for this item has already counted within the last 24 hours.')
    }

    const provisionalReady =
      previous.status === 'provisional' &&
      previous.solvedAt !== undefined &&
      now >= previous.solvedAt + MIN_RETEST_DELAY_MS
    const consolidatedReady =
      previous.status === 'consolidated' && isRetestDue(previous, now)
    if (!provisionalReady && !consolidatedReady) {
      attempt = { ...attempt, mode: 'practice' }
    } else {
      countedAsRetest = true
    }
  }

  const passed = attempt.score >= (item.passThreshold ?? 0.8)
  let status = previous.status
  let level = previous.level
  let solvedAt = previous.solvedAt
  let dueAt = previous.dueAt

  if (countedAsRetest) {
    if (!passed) {
      status = 'lapsed'
      level = 0
      dueAt = undefined
    } else if (previous.status === 'provisional') {
      status = 'consolidated'
      level = 1
      dueAt = now + RETEST_INTERVALS_MS[0]!
    } else {
      level = Math.min(3, previous.level + 1) as 1 | 2 | 3
      dueAt = level < 3 ? now + RETEST_INTERVALS_MS[level - 1]! : undefined
    }
  } else if ((attempt.mode === 'practice' || attempt.mode === 'exam') && passed) {
    if (previous.status === 'new' || previous.status === 'lapsed') {
      status = 'provisional'
      level = 0
      solvedAt = now
      dueAt = now + PROVISIONAL_DELAY_MS
    }
  }

  const history = [...previous.history, attempt].slice(-MAX_RETEST_HISTORY)
  const state: ItemState = {
    itemId: item.id,
    status,
    level,
    lastSeenAt: now,
    seenVariantIds: [...new Set([...previous.seenVariantIds, attempt.variantId])],
    history,
    ...(solvedAt === undefined ? {} : { solvedAt }),
    ...(dueAt === undefined ? {} : { dueAt }),
  }

  return { state, attempt, countedAsRetest }
}
