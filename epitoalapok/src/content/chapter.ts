import chapterData from '../../content/ch01-eszkozok/chapter.json' with { type: 'json' }
import dressItems from '../../content/ch01-eszkozok/items/dress_worker.json' with { type: 'json' }
import additionalDressItems from '../../content/ch01-eszkozok/items/dress_worker_additional.json' with { type: 'json' }
import diagnosisItems from '../../content/ch01-eszkozok/items/fault_diagnosis.json' with { type: 'json' }
import additionalDiagnosisItems from '../../content/ch01-eszkozok/items/fault_diagnosis_additional.json' with { type: 'json' }
import toolbagItems from '../../content/ch01-eszkozok/items/toolbag.json' with { type: 'json' }
import additionalToolbagItems from '../../content/ch01-eszkozok/items/toolbag_additional.json' with { type: 'json' }
import explainerData from '../../content/ch01-eszkozok/explainers/cards.json' with { type: 'json' }
import toolData from '../../content/ch01-eszkozok/tools.json' with { type: 'json' }
import {
  chapterSchema,
  explainerSchema,
  learningItemSchema,
  toolSchema,
  type LearningItem,
} from '../domain/schema'

export const chapter = chapterSchema.parse(chapterData)
export const learningItems: LearningItem[] = [
  ...learningItemSchema.array().parse(dressItems),
  ...learningItemSchema.array().parse(additionalDressItems),
  ...learningItemSchema.array().parse(diagnosisItems),
  ...learningItemSchema.array().parse(additionalDiagnosisItems),
  ...learningItemSchema.array().parse(toolbagItems),
  ...learningItemSchema.array().parse(additionalToolbagItems),
]
export const explainers = explainerSchema.array().parse(explainerData)
export const tools = toolSchema.array().parse(toolData)

const itemIds = new Set(learningItems.map((item) => item.id))
if (itemIds.size !== learningItems.length || chapter.itemIds.some((id) => !itemIds.has(id))) {
  throw new Error('A fejezet feladatlistája hiányos vagy ismétlődő azonosítót tartalmaz.')
}
