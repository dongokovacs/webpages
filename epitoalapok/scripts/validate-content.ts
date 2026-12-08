import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import {
  chapterSchema,
  competencies,
  explainerSchema,
  itemTypes,
  learningItemSchema,
  toolSchema,
} from '../src/domain/schema.ts'

const chapterDirectory = fileURLToPath(new URL('../content/ch01-eszkozok/', import.meta.url))
const chapterData = JSON.parse(
  await readFile(resolve(chapterDirectory, 'chapter.json'), 'utf8'),
) as unknown
const chapter = chapterSchema.parse(chapterData)
const toolData = JSON.parse(
  await readFile(resolve(chapterDirectory, 'tools.json'), 'utf8'),
) as unknown
const tools = toolSchema.array().parse(toolData)
const toolIds = tools.map((tool) => tool.id)
if (new Set(toolIds).size !== toolIds.length) throw new Error('Az eszközazonosítók nem egyediek.')
for (const category of ['ppe', 'length', 'angle'] as const) {
  if (!tools.some((tool) => tool.category === category)) {
    throw new Error(`Nincs eszköz a(z) ${category} csoportban.`)
  }
}
const itemDirectory = resolve(chapterDirectory, 'items')
const explainerDirectory = resolve(chapterDirectory, 'explainers')
const itemFiles = (await readdir(itemDirectory)).filter((file) => file.endsWith('.json')).sort()
const explainerFiles = (await readdir(explainerDirectory)).filter((file) => file.endsWith('.json'))
const items = (
  await Promise.all(
    itemFiles.map(async (file) => {
      const raw = JSON.parse(await readFile(resolve(itemDirectory, file), 'utf8')) as unknown
      return learningItemSchema.array().parse(raw)
    }),
  )
).flat()

const ids = items.map((item) => item.id)
if (new Set(ids).size !== ids.length) throw new Error('A feladatazonosítók nem egyediek.')
if (chapter.itemIds.length !== ids.length || chapter.itemIds.some((id) => !ids.includes(id))) {
  throw new Error('A fejezet feladatlistája nem egyezik az item JSON-okkal.')
}

for (const type of itemTypes) {
  const count = items.filter((item) => item.type === type).length
  if (count < 3) throw new Error(`${type}: legalább 3 feladat szükséges, jelenleg ${count} van.`)
}

for (const competency of competencies) {
  if (!items.some((item) => item.competencies.includes(competency))) {
    throw new Error(`Nincs feladat a(z) ${competency} kompetenciához.`)
  }
}

for (const file of explainerFiles) {
  const raw = JSON.parse(await readFile(resolve(explainerDirectory, file), 'utf8')) as unknown
  explainerSchema.array().parse(raw)
}

if (items.length < 20) throw new Error(`A fejezetben legalább 20 feladat szükséges, jelenleg ${items.length} van.`)

console.log(`Tartalom rendben: ${items.length} feladat, ${tools.length} eszköz, ${explainerFiles.length} magyarázó fájl.`)
