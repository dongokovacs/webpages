import { describe, expect, it } from 'vitest'
import { learningItems } from '../../src/content/chapter'
import { calculateKnowledgeIndex } from '../../src/domain/knowledge'
import { selectExamItems, remainingExamMs, MAX_EXAM_ITEMS_PER_TYPE } from '../../src/domain/exam'
import { createInitialItemState, isRetestDue, transitionAttempt } from '../../src/domain/scheduler'
import { scoreAnswer } from '../../src/domain/scoring'
import {
  learningItemSchema,
  type Attempt,
  type ExamSession,
  type ItemState,
  type LearningItem,
} from '../../src/domain/schema'

function findItem<Type extends LearningItem['type']>(type: Type): Extract<LearningItem, { type: Type }> {
  const item = learningItems.find((candidate) => candidate.type === type)
  if (!item || item.type !== type) throw new Error(`Missing ${type} test content.`)
  return item as Extract<LearningItem, { type: Type }>
}

function createAttempt(at: number, variantId: string, score: number, mode: Attempt['mode'] = 'retest'): Attempt {
  return { at, mode, variantId, score, durationMs: 1200 }
}

describe('scheduler', () => {
  it('keeps early attempts as practice, accepts a distinct success after 48 hours, then lapses on a failed retest', () => {
    const item = findItem('dress_worker')
    const [first, early, eligible, final] = item.variants
    if (!first || !early || !eligible || !final) throw new Error('Expected four test variants.')

    const solvedAt = 1_000
    const initial = transitionAttempt(
      item,
      undefined,
      createAttempt(solvedAt, first.id, 1, 'practice'),
    ).state
    expect(initial.status).toBe('provisional')
    expect(initial.dueAt).toBe(solvedAt + 72 * 60 * 60 * 1000)
    expect(isRetestDue(initial, solvedAt + 48 * 60 * 60 * 1000)).toBe(false)

    const earlyResult = transitionAttempt(
      item,
      initial,
      createAttempt(solvedAt + 47 * 60 * 60 * 1000, early.id, 1),
    )
    expect(earlyResult.countedAsRetest).toBe(false)
    expect(earlyResult.attempt.mode).toBe('practice')
    expect(earlyResult.state.status).toBe('provisional')

    const eligibleResult = transitionAttempt(
      item,
      earlyResult.state,
      createAttempt(solvedAt + 48 * 60 * 60 * 1000, eligible.id, 1),
    )
    expect(eligibleResult.countedAsRetest).toBe(true)
    expect(eligibleResult.state.status).toBe('consolidated')
    expect(eligibleResult.state.level).toBe(1)
    expect(eligibleResult.state.dueAt).toBe(
      solvedAt + 48 * 60 * 60 * 1000 + 7 * 24 * 60 * 60 * 1000,
    )

    const failedResult = transitionAttempt(
      item,
      eligibleResult.state,
      createAttempt(eligibleResult.state.dueAt!, final.id, 0),
    )
    expect(failedResult.state.status).toBe('lapsed')
    expect(failedResult.state.level).toBe(0)
    expect(failedResult.state.dueAt).toBeUndefined()
  })
})

describe('scoring and content validation', () => {
  it('scores equipment selection and diagnosis with deductions for wrong choices', () => {
    const equipmentItem = findItem('dress_worker')
    const equipmentVariant = equipmentItem.variants[0]
    if (!equipmentVariant || !('required' in equipmentVariant)) throw new Error('Expected equipment content.')
    const wrongEquipment = equipmentVariant.distractors[0]
    if (!wrongEquipment) throw new Error('Expected a distractor.')
    expect(scoreAnswer(equipmentItem, equipmentVariant, equipmentVariant.required).score).toBe(1)
    expect(scoreAnswer(equipmentItem, equipmentVariant, [...equipmentVariant.required, wrongEquipment]).score)
      .toBe((equipmentVariant.required.length - 1) / equipmentVariant.required.length)

    const diagnosisItem = findItem('fault_diagnosis')
    const diagnosisVariant = diagnosisItem.variants[0]
    if (!diagnosisVariant || !('correctIds' in diagnosisVariant)) throw new Error('Expected diagnosis content.')
    const wrongOption = diagnosisVariant.options.find(
      (option) => !diagnosisVariant.correctIds.includes(option.id),
    )
    if (!wrongOption) throw new Error('Expected an incorrect diagnosis option.')
    expect(scoreAnswer(diagnosisItem, diagnosisVariant, diagnosisVariant.correctIds).score).toBe(1)
    expect(scoreAnswer(diagnosisItem, diagnosisVariant, [...diagnosisVariant.correctIds, wrongOption.id]).score)
      .toBe((diagnosisVariant.correctIds.length - 1) / diagnosisVariant.correctIds.length)
  })

  it('rejects malformed learning content through the Zod schema', () => {
    const item = learningItems[0]
    if (!item) throw new Error('Expected chapter content.')
    expect(learningItemSchema.safeParse({ ...item, difficulty: 4 }).success).toBe(false)
  })
})

describe('knowledge index', () => {
  it('weights consolidated and provisional items by difficulty and handles an empty chapter', () => {
    const [consolidatedItem, provisionalItem] = learningItems
    if (!consolidatedItem || !provisionalItem) throw new Error('Expected chapter content.')

    const consolidated = createInitialItemState(consolidatedItem.id, 1)
    consolidated.status = 'consolidated'
    consolidated.level = 1
    const provisional = createInitialItemState(provisionalItem.id, 1)
    provisional.status = 'provisional'
    provisional.solvedAt = 1
    provisional.dueAt = 2
    const totalWeight = consolidatedItem.difficulty + provisionalItem.difficulty
    const index = calculateKnowledgeIndex(
      [consolidatedItem, provisionalItem],
      new Map<string, ItemState>([
        [consolidatedItem.id, consolidated],
        [provisionalItem.id, provisional],
      ]),
    )

    expect(index.totalWeight).toBe(totalWeight)
    expect(index.finalPercent).toBe((consolidatedItem.difficulty / totalWeight) * 100)
    expect(index.provisionalPercent).toBe((provisionalItem.difficulty / totalWeight) * 100)
    expect(calculateKnowledgeIndex([], new Map())).toEqual({
      finalPercent: 0,
      provisionalPercent: 0,
      totalWeight: 0,
    })
  })
})

describe('exam assembly', () => {
  it('covers competencies, respects type limits, and requires at least 40% unseen items', () => {
    const items = selectExamItems(learningItems, new Map(), {
      itemCount: 20,
      random: () => 0.5,
    })
    expect(items).toHaveLength(20)
    for (const competency of new Set(learningItems.flatMap((item) => item.competencies))) {
      expect(items.some((item) => item.competencies.includes(competency))).toBe(true)
    }
    for (const type of new Set(items.map((item) => item.type))) {
      expect(items.filter((item) => item.type === type).length).toBeLessThanOrEqual(MAX_EXAM_ITEMS_PER_TYPE)
    }

    const seenStates = new Map<string, ItemState>()
    for (const item of learningItems) {
      const state = createInitialItemState(item.id, 1)
      state.history = [{ at: 1, mode: 'practice', variantId: item.variants[0]!.id, score: 0, durationMs: 0 }]
      seenStates.set(item.id, state)
    }
    expect(() =>
      selectExamItems(learningItems, seenStates, { itemCount: 20, random: () => 0.5 }),
    ).toThrow(/korábban nem látott/)
  })

  it('keeps enough unseen items for a second 20-question exam', () => {
    const firstExam = selectExamItems(learningItems, new Map(), {
      itemCount: 20,
      random: () => 0.5,
    })
    const firstExamIds = new Set(firstExam.map((item) => item.id))
    const states = new Map<string, ItemState>()
    for (const item of learningItems) {
      const state = createInitialItemState(item.id, 1)
      if (firstExamIds.has(item.id)) {
        state.history = [{ at: 1, mode: 'exam', variantId: item.variants[0]!.id, score: 1, durationMs: 0 }]
      }
      states.set(item.id, state)
    }

    const secondExam = selectExamItems(learningItems, states, {
      itemCount: 20,
      random: () => 0.5,
    })
    expect(secondExam).toHaveLength(20)
    expect(secondExam.filter((item) => !firstExamIds.has(item.id))).toHaveLength(8)
  })

  it('calculates remaining time from the absolute deadline', () => {
    const session: ExamSession = {
      id: 'test',
      startedAt: 1_000,
      deadlineAt: 50_000,
      itemIds: [],
      answers: {},
      flagged: [],
    }
    expect(remainingExamMs(session, 20_000)).toBe(30_000)
    expect(remainingExamMs(session, 60_000)).toBe(0)
  })
})
