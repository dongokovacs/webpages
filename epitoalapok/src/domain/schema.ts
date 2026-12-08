import { z } from 'zod'

export const competencies = [
  'ppe_head',
  'ppe_respiratory',
  'ppe_eye',
  'ppe_hand',
  'ppe_foot_knee',
  'len_short',
  'len_medium',
  'len_long',
  'angle_check',
  'angle_digital',
  'angle_copy',
] as const

export const dimensions = ['select', 'diagnose'] as const
export const itemTypes = ['dress_worker', 'fault_diagnosis', 'toolbag'] as const
export const toolCategories = ['ppe', 'length', 'angle'] as const
export const toolIllustrationTypes = [
  'helmet',
  'respirator',
  'safety-glasses',
  'work-gloves',
  'rubber-gloves',
  'safety-boots',
  'knee-pads',
  'folding-rule',
  'tape-measure',
  'long-tape',
  'caliper',
  'laser-distance-meter',
  'steel-square',
  'protractor',
  'digital-angle-gauge',
  'angle-copy',
] as const

export type ToolCategory = (typeof toolCategories)[number]
export type ToolIllustrationType = (typeof toolIllustrationTypes)[number]

const commonShape = {
  id: z.string().min(1),
  competencies: z.array(z.enum(competencies)).min(1),
  dimension: z.enum(dimensions),
  difficulty: z.number().int().min(1).max(3),
  passThreshold: z.number().min(0).max(1).default(0.8),
  prompt: z.string().min(1),
  explanation: z.string().min(1),
  sourceRef: z.object({
    chapter: z.string().min(1),
    section: z.string().min(1),
  }),
}

const dressVariantSchema = z.object({
  id: z.string().min(1),
  scenario: z.string().min(1),
  equipment: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(2),
  required: z.array(z.string().min(1)).min(1),
  distractors: z.array(z.string().min(1)).min(1),
})

const diagnosisVariantSchema = z.object({
  id: z.string().min(1),
  situation: z.string().min(1),
  options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(4).max(5),
  correctIds: z.array(z.string().min(1)).min(1),
})

const toolbagVariantSchema = z.object({
  id: z.string().min(1),
  capacity: z.number().int().positive(),
  jobs: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        requiredTools: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(2)
    .max(4),
  tools: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(3),
})

const baseLearningItemSchema = z.discriminatedUnion('type', [
  z.object({ ...commonShape, type: z.literal('dress_worker'), variants: z.array(dressVariantSchema).min(2) }),
  z.object({ ...commonShape, type: z.literal('fault_diagnosis'), variants: z.array(diagnosisVariantSchema).min(2) }),
  z.object({ ...commonShape, type: z.literal('toolbag'), variants: z.array(toolbagVariantSchema).min(2) }),
])

export const learningItemSchema = baseLearningItemSchema.superRefine((item, context) => {
  switch (item.type) {
    case 'dress_worker':
      item.variants.forEach((variant, index) => {
        const path = ['variants', index]
        const ids = new Set(variant.equipment.map((entry) => entry.id))
        const selected = [...variant.required, ...variant.distractors]
        if (selected.some((id) => !ids.has(id))) {
          context.addIssue({ code: 'custom', path, message: 'Equipment references an unknown option.' })
        }
        if (new Set(selected).size !== selected.length) {
          context.addIssue({ code: 'custom', path, message: 'Required and distractor options must be distinct.' })
        }
      })
      break
    case 'fault_diagnosis':
      item.variants.forEach((variant, index) => {
        const path = ['variants', index]
        const ids = new Set(variant.options.map((entry) => entry.id))
        if (variant.correctIds.some((id) => !ids.has(id))) {
          context.addIssue({ code: 'custom', path, message: 'A correct answer is not listed as an option.' })
        }
      })
      break
    case 'toolbag':
      item.variants.forEach((variant, index) => {
        const path = ['variants', index]
        const ids = new Set(variant.tools.map((entry) => entry.id))
        if (
          variant.jobs.some((job) => job.requiredTools.some((toolId) => !ids.has(toolId))) ||
          variant.capacity > variant.tools.length
        ) {
          context.addIssue({ code: 'custom', path, message: 'Jobs reference unavailable tools or capacity.' })
        }
      })
      break
  }
})

export type LearningItem = z.infer<typeof learningItemSchema>
export type LearningVariant = LearningItem['variants'][number]
export type ItemType = (typeof itemTypes)[number]
export type Competency = (typeof competencies)[number]
export type Dimension = (typeof dimensions)[number]
export type Status = 'new' | 'provisional' | 'consolidated' | 'lapsed'
export type AttemptMode = 'practice' | 'exam' | 'retest'

export const attemptSchema = z.object({
  at: z.number().int().nonnegative(),
  mode: z.enum(['practice', 'exam', 'retest']),
  variantId: z.string().min(1),
  score: z.number().min(0).max(1),
  durationMs: z.number().int().nonnegative(),
  wrongChoices: z.array(z.string()).optional(),
})

export type Attempt = z.infer<typeof attemptSchema>
export const storedAttemptSchema = attemptSchema.extend({ itemId: z.string().min(1) })
export type StoredAttempt = z.infer<typeof storedAttemptSchema>

export const itemStateSchema = z.object({
  itemId: z.string().min(1),
  status: z.enum(['new', 'provisional', 'consolidated', 'lapsed']),
  level: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  solvedAt: z.number().int().nonnegative().optional(),
  dueAt: z.number().int().nonnegative().optional(),
  lastSeenAt: z.number().int().nonnegative(),
  seenVariantIds: z.array(z.string()),
  history: z.array(attemptSchema).max(20),
})

export type ItemState = z.infer<typeof itemStateSchema>

export const examResultSchema = z.object({
  totalScore: z.number().min(0).max(1),
  passedCount: z.number().int().nonnegative(),
  durationMs: z.number().int().nonnegative(),
  scores: z.record(z.string(), z.number().min(0).max(1)),
})

export type ExamResult = z.infer<typeof examResultSchema>

export const examSessionSchema = z.object({
  id: z.string().min(1),
  startedAt: z.number().int().nonnegative(),
  deadlineAt: z.number().int().nonnegative(),
  itemIds: z.array(z.string()).min(1),
  answers: z.record(z.string(), z.unknown()),
  flagged: z.array(z.string()),
  submittedAt: z.number().int().nonnegative().optional(),
  result: examResultSchema.optional(),
})

export type ExamSession = z.infer<typeof examSessionSchema>

export const progressExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.number().int().nonnegative(),
  itemStates: z.array(itemStateSchema),
  attempts: z.array(storedAttemptSchema),
  examSessions: z.array(examSessionSchema),
  lastSeenAt: z.number().int().nonnegative(),
})

export type ProgressExport = z.infer<typeof progressExportSchema>

export const chapterSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  source: z.string().min(1),
  competencies: z.array(z.enum(competencies)).min(1),
  itemIds: z.array(z.string().min(1)).min(1),
})

export const explainerSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  competencies: z.array(z.enum(competencies)).min(1),
  whatFor: z.string().min(1),
  whenToUse: z.string().min(1),
  misuseCase: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  sourceRef: z.object({ chapter: z.string().min(1), section: z.string().min(1) }),
})

export const toolSchema = z.object({
  id: z.string().min(1),
  illustration: z.enum(toolIllustrationTypes),
  category: z.enum(toolCategories),
  name: z.string().min(1),
  purpose: z.string().min(1),
  usage: z.string().min(1),
  caution: z.string().min(1),
  sourceRef: z.object({ chapter: z.string().min(1), section: z.string().min(1) }),
})
