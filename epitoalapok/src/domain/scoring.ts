import type { LearningItem } from './schema'
import type { LearningVariant } from './schema'

export type AnswerValue = unknown

export interface ScoreResult {
  score: number
  wrongChoices: string[]
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const asStringArray = (answer: AnswerValue) =>
  Array.isArray(answer) ? answer.filter((entry): entry is string => typeof entry === 'string') : []

export function scoreAnswer(
  item: LearningItem,
  variant: LearningVariant,
  answer: AnswerValue,
): ScoreResult {
  if (
    !item.variants.some((candidate) => candidate.id === variant.id) &&
    !variant.id.startsWith('generated-')
  ) {
    throw new Error(`Unknown variant "${variant.id}" for item "${item.id}".`)
  }

  switch (item.type) {
    case 'dress_worker': {
      if (!('required' in variant)) throw new Error(`Variant "${variant.id}" does not match "${item.id}".`)
      const selected = new Set(asStringArray(answer))
      const correct = variant.required.filter((id) => selected.has(id))
      const wrong = variant.distractors.filter((id) => selected.has(id))
      return {
        score: clamp((correct.length - wrong.length) / variant.required.length),
        wrongChoices: wrong,
      }
    }
    case 'fault_diagnosis': {
      if (!('correctIds' in variant)) throw new Error(`Variant "${variant.id}" does not match "${item.id}".`)
      const selected = new Set(asStringArray(answer))
      const correct = variant.correctIds.filter((id) => selected.has(id))
      const wrong = variant.options.filter(
        (option) => !variant.correctIds.includes(option.id) && selected.has(option.id),
      )
      return {
        score: clamp((correct.length - wrong.length) / variant.correctIds.length),
        wrongChoices: wrong.map((option) => option.id),
      }
    }
    case 'toolbag': {
      if (!('jobs' in variant)) throw new Error(`Variant "${variant.id}" does not match "${item.id}".`)
      const selected = new Set(asStringArray(answer))
      const completedJobs = variant.jobs.filter((job) =>
        job.requiredTools.every((toolId) => selected.has(toolId)),
      )
      const usedTools = new Set(variant.jobs.flatMap((job) => job.requiredTools))
      const extras = [...selected].filter((toolId) => !usedTools.has(toolId))
      return {
        score: clamp(completedJobs.length / variant.jobs.length - extras.length / variant.capacity),
        wrongChoices: extras,
      }
    }
  }
}
