import { create } from 'zustand'
import { calculateKnowledgeIndex } from '../domain/knowledge'
import {
  createExamSession,
  DEFAULT_EXAM_ITEM_COUNT,
} from '../domain/exam'
import { scoreAnswer } from '../domain/scoring'
import { transitionAttempt } from '../domain/scheduler'
import { chooseVariant, type LearningVariant } from '../domain/variants'
import type {
  Attempt,
  AttemptMode,
  ExamResult,
  ExamSession,
  ItemState,
  ProgressExport,
  StoredAttempt,
} from '../domain/schema'
import { chapter, learningItems } from '../content/chapter'
import { systemClock } from '../lib/clock'
import { progressRepository } from '../db/database'
import type { ProgressRepository } from '../db/ProgressRepository'

interface ProgressStore {
  ready: boolean
  error: string | null
  states: Record<string, ItemState>
  attempts: StoredAttempt[]
  activeExam: ExamSession | undefined
  lastSeenAt: number
  hydrate: () => Promise<void>
  recordAttempt: (
    itemId: string,
    variant: LearningVariant,
    answer: unknown,
    mode: AttemptMode,
    durationMs: number,
  ) => Promise<{ score: number; wrongChoices: string[]; countedAsRetest: boolean }>
  startExam: () => Promise<ExamSession>
  updateExamAnswer: (itemId: string, variantId: string, answer: unknown) => Promise<void>
  toggleExamFlag: (itemId: string) => Promise<void>
  finishExam: () => Promise<ExamResult>
  exportProgress: () => Promise<ProgressExport>
  importProgress: (input: unknown) => Promise<void>
  clearProgress: () => Promise<void>
  getVariant: (itemId: string, mode: AttemptMode) => LearningVariant | undefined
  dismissError: () => void
}

function statesToMap(states: Record<string, ItemState>): Map<string, ItemState> {
  return new Map(Object.entries(states))
}

function answerRecord(value: unknown): { variantId?: string; answer?: unknown } {
  if (typeof value !== 'object' || value === null) return {}
  const record = value as Record<string, unknown>
  return {
    ...(typeof record.variantId === 'string' ? { variantId: record.variantId } : {}),
    ...(Object.hasOwn(record, 'answer') ? { answer: record.answer } : {}),
  }
}

export function createProgressStore(repository: ProgressRepository = progressRepository) {
  return create<ProgressStore>((set, get) => ({
    ready: false,
    error: null,
    states: {},
    attempts: [],
    activeExam: undefined,
    lastSeenAt: 0,

    hydrate: async () => {
      try {
        const [snapshot, lastSeenAt, activeExam] = await Promise.all([
          repository.load(),
          repository.touch(systemClock.now()),
          repository.getActiveExam(),
        ])
        set({
          ready: true,
          error: null,
          states: Object.fromEntries(snapshot.itemStates.map((state) => [state.itemId, state])),
          attempts: snapshot.attempts,
          activeExam,
          lastSeenAt: Math.max(snapshot.lastSeenAt, lastSeenAt),
        })
      } catch (error) {
        set({ ready: true, error: errorMessage(error) })
      }
    },

    recordAttempt: async (itemId, variant, answer, mode, durationMs) => {
      const item = learningItems.find((entry) => entry.id === itemId)
      if (!item) throw new Error(`Unknown learning item "${itemId}".`)
      const score = scoreAnswer(item, variant, answer)
      const now = Math.max(systemClock.now(), get().lastSeenAt)
      const incoming: Attempt = {
        at: now,
        mode,
        variantId: variant.id,
        score: score.score,
        durationMs: Math.max(0, Math.round(durationMs)),
        ...(score.wrongChoices.length ? { wrongChoices: score.wrongChoices } : {}),
      }
      const result = transitionAttempt(item, get().states[itemId], incoming)
      await repository.saveAttempt(itemId, result.attempt, result.state)
      set((state) => ({
        states: { ...state.states, [itemId]: result.state },
        attempts: [...state.attempts, { ...result.attempt, itemId }],
        lastSeenAt: Math.max(state.lastSeenAt, result.attempt.at),
      }))
      return {
        ...score,
        countedAsRetest: result.countedAsRetest,
      }
    },

    startExam: async () => {
      const activeExam = get().activeExam
      if (activeExam && activeExam.submittedAt === undefined) return activeExam
      const session = createExamSession(
        learningItems,
        statesToMap(get().states),
        Math.max(systemClock.now(), get().lastSeenAt),
      )
      if (session.itemIds.length !== DEFAULT_EXAM_ITEM_COUNT) {
        throw new Error('A vizsga nem állítható össze a szükséges feladatszámmal.')
      }
      await repository.saveExam(session)
      set({ activeExam: session, error: null })
      return session
    },

    updateExamAnswer: async (itemId, variantId, answer) => {
      const session = get().activeExam
      if (!session || session.submittedAt !== undefined || !session.itemIds.includes(itemId)) {
        throw new Error('Nincs aktív vizsga ehhez a válaszhoz.')
      }
      const next = {
        ...session,
        answers: { ...session.answers, [itemId]: { variantId, answer } },
      }
      set({ activeExam: next })
      await repository.saveExam(next)
    },

    toggleExamFlag: async (itemId) => {
      const session = get().activeExam
      if (!session || session.submittedAt !== undefined || !session.itemIds.includes(itemId)) {
        throw new Error('Nincs aktív vizsga ehhez a feladathoz.')
      }
      const flagged = session.flagged.includes(itemId)
        ? session.flagged.filter((id) => id !== itemId)
        : [...session.flagged, itemId]
      const next = { ...session, flagged }
      await repository.saveExam(next)
      set({ activeExam: next })
    },

    finishExam: async () => {
      const session = get().activeExam
      if (!session) throw new Error('Nincs aktív vizsga.')
      if (session.result) return session.result

      const now = Math.max(systemClock.now(), get().lastSeenAt)
      const states = { ...get().states }
      const results: Array<{ itemId: string; attempt: Attempt; state: ItemState }> = []
      const scores: Record<string, number> = {}
      let passedCount = 0

      for (const itemId of session.itemIds) {
        const item = learningItems.find((entry) => entry.id === itemId)
        if (!item) {
          scores[itemId] = 0
          continue
        }
        const savedAnswer = answerRecord(session.answers[itemId])
        const state = states[itemId]
        const variant =
          item.variants.find((candidate) => candidate.id === savedAnswer.variantId) ??
          chooseVariant(item, state) ??
          item.variants[0]
        if (!variant) throw new Error(`Nincs elérhető változat ehhez a feladathoz: ${itemId}.`)
        const scoreResult = Object.hasOwn(session.answers, itemId)
          ? scoreAnswer(item, variant, savedAnswer.answer)
          : { score: 0, wrongChoices: [] }
        const score = scoreResult.score
        scores[itemId] = score
        if (score >= (item.passThreshold ?? 0.8)) passedCount += 1
        const attempt: Attempt = {
          at: now,
          mode: 'exam',
          variantId: variant.id,
          score,
          durationMs: Math.max(0, Math.min(now, session.deadlineAt) - session.startedAt),
          ...(scoreResult.wrongChoices.length ? { wrongChoices: scoreResult.wrongChoices } : {}),
        }
        const transitioned = transitionAttempt(item, state, attempt)
        states[itemId] = transitioned.state
        results.push({
          itemId,
          attempt: transitioned.attempt,
          state: transitioned.state,
        })
      }

      const result: ExamResult = {
        totalScore: passedCount / session.itemIds.length,
        passedCount,
        durationMs: Math.max(0, Math.min(now, session.deadlineAt) - session.startedAt),
        scores,
      }
      const completed: ExamSession = { ...session, submittedAt: now, result }
      await repository.finishExam(completed, results)
      set({
        activeExam: completed,
        states,
        attempts: [
          ...get().attempts,
          ...results.map(({ itemId, attempt }) => ({ ...attempt, itemId })),
        ],
        lastSeenAt: Math.max(get().lastSeenAt, now),
      })
      return result
    },

    exportProgress: async () =>
      repository.exportData(Math.max(systemClock.now(), get().lastSeenAt)),

    importProgress: async (input) => {
      const snapshot = await repository.importData(input)
      set({
        states: Object.fromEntries(snapshot.itemStates.map((state) => [state.itemId, state])),
        attempts: snapshot.attempts,
        activeExam: snapshot.examSessions.find((session) => session.submittedAt === undefined),
        lastSeenAt: snapshot.lastSeenAt,
        error: null,
      })
    },

    clearProgress: async () => {
      await repository.clear()
      set({ states: {}, attempts: [], activeExam: undefined, lastSeenAt: 0, error: null })
      await get().hydrate()
    },

    getVariant: (itemId, mode) => {
      const item = learningItems.find((entry) => entry.id === itemId)
      if (!item) return undefined
      const state = get().states[itemId]
      if (mode === 'retest' && state?.seenVariantIds.length === item.variants.length) {
        return chooseVariant(item, state)
      }
      return chooseVariant(item, state)
    },

    dismissError: () => set({ error: null }),
  }))
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'A haladás betöltése nem sikerült.'
}

export const useProgressStore = createProgressStore()

export function knowledgeIndex(states: Record<string, ItemState>) {
  return calculateKnowledgeIndex(learningItems, statesToMap(states))
}

export function errorText(error: unknown): string {
  return errorMessage(error)
}

export { chapter, learningItems }
