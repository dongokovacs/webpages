import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { TaskInteraction } from '../components/tasks/TaskInteraction'
import { competencies, itemTypes, type Competency, type ItemType, type LearningItem, type LearningVariant } from '../domain/schema'
import { getCompetencyLabel } from '../domain/weakness'
import { learningItems, useProgressStore } from '../store/progressStore'

const typeLabels: Record<ItemType, string> = {
  dress_worker: 'Védőfelszerelés',
  fault_diagnosis: 'Hibanyomozás',
  toolbag: 'Eszköztáska',
}

const TARGETED_ROUND_LENGTH = 8

interface TargetedTask {
  item: LearningItem
  variant: LearningVariant
}

function isCompetency(value: string | null): value is Competency {
  return value !== null && competencies.includes(value as Competency)
}

function createTargetedRound(
  competency: Competency,
  states: ReturnType<typeof useProgressStore.getState>['states'],
): TargetedTask[] {
  const items = learningItems.filter((item) => item.competencies.includes(competency))
  const unseenTasks = items.flatMap((item) =>
    item.variants
      .filter((variant) => !states[item.id]?.seenVariantIds.includes(variant.id))
      .map((variant) => ({ item, variant })),
  )
  const seenTasks = items.flatMap((item) =>
    item.variants
      .filter((variant) => states[item.id]?.seenVariantIds.includes(variant.id))
      .map((variant) => ({ item, variant })),
  )
  const pool = [...unseenTasks, ...seenTasks]
  if (!pool.length) return []
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const currentTask = pool[index]!
    pool[index] = pool[swapIndex]!
    pool[swapIndex] = currentTask
  }
  return Array.from({ length: TARGETED_ROUND_LENGTH }, (_, index) => pool[index % pool.length]!)
}

function prioritise(items: LearningItem[], states: ReturnType<typeof useProgressStore.getState>['states']) {
  return [...items].sort((a, b) => {
    const rank = (id: string) => {
      const status = states[id]?.status
      return status === 'lapsed' ? 0 : status === 'new' || !status ? 1 : 2
    }
    return rank(a.id) - rank(b.id)
  })
}

export function PracticePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedItem = searchParams.get('item')
  const competencyParam = searchParams.get('competency')
  const competency = isCompetency(competencyParam) ? competencyParam : null
  const [typeFilter, setTypeFilter] = useState<ItemType | 'all'>('all')
  const [manualItemId, setManualItemId] = useState<string | null>(null)
  const [roundProgress, setRoundProgress] = useState({ competency, index: 0 })
  const [submittedRound, setSubmittedRound] = useState<{ competency: Competency; index: number } | null>(null)
  const [variantSelection, setVariantSelection] = useState<{ itemId: string; variant: LearningVariant } | null>(null)
  const states = useProgressStore((state) => state.states)
  const getVariant = useProgressStore((state) => state.getVariant)
  const recordAttempt = useProgressStore((state) => state.recordAttempt)

  const candidateItems = useMemo(() => {
    const matching = learningItems.filter(
      (item) =>
        (!competency || item.competencies.includes(competency)) &&
        (typeFilter === 'all' || item.type === typeFilter),
    )
    return prioritise(matching, states)
  }, [competency, states, typeFilter])
  const targetedTasks = useMemo(
    () => competency ? createTargetedRound(competency, useProgressStore.getState().states) : [],
    [competency],
  )
  const roundIndex = roundProgress.competency === competency ? roundProgress.index : 0
  const currentTargetedTask = competency ? targetedTasks[roundIndex] : undefined
  const activeItemId =
    currentTargetedTask?.item.id ??
    (competency ? '' : requestedItem ?? manualItemId ?? candidateItems[0]?.id ?? '')

  const currentItem =
    candidateItems.find((item) => item.id === activeItemId) ??
    learningItems.find((item) => item.id === activeItemId)
  const selectedVariant =
    currentTargetedTask?.variant ??
    (currentItem && variantSelection?.itemId === currentItem.id
      ? variantSelection.variant
      : currentItem
        ? getVariant(currentItem.id, 'practice') ?? currentItem.variants[0]
        : undefined)

  const moveTo = (item: LearningItem) => {
    const variant = getVariant(item.id, 'practice') ?? item.variants[0]
    setManualItemId(item.id)
    if (variant) setVariantSelection({ itemId: item.id, variant })
    const next = new URLSearchParams(searchParams)
    next.set('item', item.id)
    setSearchParams(next, { replace: true })
  }

  if (!candidateItems.length) {
    return (
      <div className="page-stack">
        <header className="page-heading"><h1>Gyakorlás</h1></header>
        <p className="empty-state">Ehhez a szűréshez nincs feladat.</p>
        <Link className="button button-outline" to="/gyakorlas">Minden feladat megjelenítése</Link>
      </div>
    )
  }

  if (!currentItem || !selectedVariant) {
    return <p className="empty-state">Ehhez a feladathoz nem érhető el új változat.</p>
  }

  const currentIndex = candidateItems.findIndex((item) => item.id === currentItem.id)
  const nextItem = candidateItems[(currentIndex + 1) % candidateItems.length]
  const status = states[currentItem.id]?.status ?? 'new'
  const statusLabels = {
    new: 'Új feladat',
    provisional: 'Ideiglenes pont',
    consolidated: 'Végleges pont',
    lapsed: 'Újragyakorlás szükséges',
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">{competency ? 'Célzott gyakorlás' : 'Gyakorlás'}</p>
        <h1>{competency ? getCompetencyLabel(competency) : 'Feladatmegoldás'}</h1>
        <p>
          {competency
            ? 'A célzott kör 8 feladatból áll. Minden válasz után megjelenik a megoldás és a magyarázat. A gyakorlás nem módosítja a végleges pontot.'
            : 'Az ellenőrzés után megjelenik a megoldás és a magyarázat. A gyakorlás nem módosítja a végleges pontot.'}
        </p>
      </header>

      <section className="practice-toolbar" aria-label="Gyakorlás beállításai">
        {!competency && (
          <label className="select-field">
            <span>Feladattípus</span>
            <select
              value={typeFilter}
              onChange={(event) => {
                const nextType = event.target.value as ItemType | 'all'
                setTypeFilter(nextType)
                const nextItem = prioritise(
                  learningItems.filter(
                    (item) =>
                      (!competency || item.competencies.includes(competency)) &&
                      (nextType === 'all' || item.type === nextType),
                  ),
                  states,
                )[0]
                setManualItemId(nextItem?.id ?? null)
                setVariantSelection(null)
                const query = new URLSearchParams(searchParams)
                query.delete('item')
                setSearchParams(query, { replace: true })
              }}
            >
              <option value="all">Minden feladattípus</option>
              {itemTypes.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
            </select>
          </label>
        )}
        {competency && (
          <span className="filter-context">{getCompetencyLabel(competency)} kompetencia</span>
        )}
        <span className="task-position">
          Feladat {competency ? roundIndex + 1 : currentIndex + 1} / {competency ? TARGETED_ROUND_LENGTH : candidateItems.length}
        </span>
      </section>

      <section className="exercise-card">
        <div className="exercise-card-header">
          <div>
            <span className="task-type-label">{typeLabels[currentItem.type]}</span>
            <span className={`status-label is-${status}`}>{statusLabels[status]}</span>
          </div>
          <span className="difficulty-label">Nehézség {currentItem.difficulty} / 3</span>
        </div>
        <TaskInteraction
          key={`${currentItem.id}:${selectedVariant.id}:${competency ? roundIndex : 0}`}
          item={currentItem}
          variant={selectedVariant}
          mode="practice"
          initialAnswer={undefined}
          onSubmit={(answer) => {
            setManualItemId(currentItem.id)
            setVariantSelection({ itemId: currentItem.id, variant: selectedVariant })
            if (competency) setSubmittedRound({ competency, index: roundIndex })
            return recordAttempt(currentItem.id, selectedVariant, answer, 'practice', 0)
          }}
        />
        <div className="exercise-footer">
          <span>Forrás: {currentItem.sourceRef.section} fejezet</span>
          {competency && roundIndex < TARGETED_ROUND_LENGTH - 1 ? (
            <button
              className="button button-quiet"
              type="button"
              onClick={() => setRoundProgress({ competency, index: roundIndex + 1 })}
            >
              Következő feladat
            </button>
          ) : competency && submittedRound?.competency === competency && submittedRound.index === roundIndex ? (
            <span className="round-complete" role="status">A célzott gyakorlókör teljes.</span>
          ) : competency ? (
            <span>Ez a célzott kör utolsó feladata.</span>
          ) : nextItem ? (
            <button className="button button-quiet" type="button" onClick={() => moveTo(nextItem)}>
              Következő feladat
            </button>
          ) : null}
        </div>
      </section>
      <p className="local-data-note">A megoldásod és a feladatváltozat helyben kerül rögzítésre.</p>
    </div>
  )
}
