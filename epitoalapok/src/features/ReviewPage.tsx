import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { TaskInteraction } from '../components/tasks/TaskInteraction'
import { isRetestDue } from '../domain/scheduler'
import { chooseVariant } from '../domain/variants'
import type { LearningVariant } from '../domain/schema'
import { systemClock } from '../lib/clock'
import { learningItems, useProgressStore } from '../store/progressStore'

function timeText(timestamp: number, now: number): string {
  const remaining = Math.max(0, timestamp - now)
  const hours = Math.ceil(remaining / (60 * 60 * 1000))
  if (hours >= 24) return `${Math.ceil(hours / 24)} nap múlva`
  return `${hours} óra múlva`
}

export function ReviewPage() {
  const states = useProgressStore((state) => state.states)
  const lastSeenAt = useProgressStore((state) => state.lastSeenAt)
  const [now] = useState(() => Math.max(systemClock.now(), lastSeenAt))
  const dueItems = learningItems.filter((item) => {
    const state = states[item.id]
    return state ? isRetestDue(state, now) : false
  })
  const scheduledItems = learningItems.filter((item) => {
    const state = states[item.id]
    return state?.dueAt !== undefined && state.dueAt > now && state.status !== 'lapsed'
  })

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Ismétlés</p>
        <h1>Esedékes ismétlés</h1>
        <p>A késés nem jár pontlevonással. Az ismétlés másik feladatváltozatot használ.</p>
      </header>

      {dueItems.length ? (
        <section className="review-list" aria-label="Esedékes feladatok">
          {dueItems.map((item) => {
            const state = states[item.id]
            return (
              <article className="review-row is-due" key={item.id}>
                <div>
                  <span className="task-type-label">{item.type.replaceAll('_', ' ')}</span>
                  <h2>{item.prompt}</h2>
                  <p>{item.competencies.length} kapcsolódó kompetencia, {item.difficulty}. nehézségi súly.</p>
                </div>
                <Link className="button button-primary" to={`/ismetles/${item.id}`}>Ismétlés indítása</Link>
                {state?.level ? <span className="review-level">L{state.level}</span> : null}
              </article>
            )
          })}
        </section>
      ) : (
        <section className="empty-state-panel">
          <h2>Jelenleg nincs esedékes feladat.</h2>
          <p>Az első sikeres megoldás után legalább 72 órával jelenik meg új ismétlés.</p>
          <Link className="button button-outline" to="/gyakorlas">Gyakorlás indítása</Link>
        </section>
      )}

      {scheduledItems.length > 0 && (
        <section className="scheduled-list">
          <h2>Későbbre ütemezve</h2>
          {scheduledItems.map((item) => (
            <div className="scheduled-row" key={item.id}>
              <span>{item.prompt}</span>
              <time dateTime={new Date(states[item.id]!.dueAt!).toISOString()}>
                {timeText(states[item.id]!.dueAt!, now)}
              </time>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

export function ReviewTaskPage() {
  const { itemId = '' } = useParams()
  const item = learningItems.find((entry) => entry.id === itemId)
  const state = useProgressStore((store) => store.states[itemId])
  const lastSeenAt = useProgressStore((store) => store.lastSeenAt)
  const recordAttempt = useProgressStore((store) => store.recordAttempt)
  const [now] = useState(() => Math.max(systemClock.now(), lastSeenAt))
  const [attemptSubmitted, setAttemptSubmitted] = useState(false)
  const [variantSelection] = useState(() => {
    if (!item) return null
    const variant = chooseVariant(item, state)
    return variant ? { itemId: item.id, variant } : null
  })
  const isDue = state ? isRetestDue(state, now) : false

  if (!item) {
    return <div className="page-stack"><h1>A feladat nem található.</h1><Link to="/ismetles">Vissza az ismétlésekhez</Link></div>
  }
  if (!isDue && !attemptSubmitted) {
    return (
      <div className="page-stack">
        <header className="page-heading"><p className="eyebrow">Ismétlés</p><h1>Még nem esedékes</h1></header>
        <p className="empty-state">A korai próbálkozás nem módosítja a tudás állapotát.</p>
        <Link className="button button-outline" to={`/gyakorlas?item=${item.id}`}>Gyakorlás most</Link>
        <Link className="text-link" to="/ismetles">Vissza az esedékes feladatokhoz</Link>
      </div>
    )
  }

  const selected: LearningVariant | undefined =
    variantSelection?.itemId === item.id ? variantSelection.variant : chooseVariant(item, state)
  if (!selected) {
    return (
      <div className="page-stack">
        <h1>Nem érhető el új feladatváltozat.</h1>
        <p>Ehhez a feladathoz nincs még felhasználatlan változat.</p>
        <Link className="button button-outline" to="/ismetles">Vissza az ismétlésekhez</Link>
      </div>
    )
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Késleltetett ellenőrzés</p>
        <h1>Ismétlés másik változattal</h1>
        <p>A magyarázat és a megoldás csak a válasz beadása után jelenik meg.</p>
      </header>
      <section className="exercise-card">
        <div className="exercise-card-header">
          <span className="task-type-label">{item.type.replaceAll('_', ' ')}</span>
          <span className="status-label is-provisional">Esedékes ismétlés</span>
        </div>
        <TaskInteraction
          key={`${item.id}:${selected.id}`}
          item={item}
          variant={selected}
          mode="retest"
          initialAnswer={undefined}
          onSubmit={(answer) => {
            setAttemptSubmitted(true)
            return recordAttempt(item.id, selected, answer, 'retest', 0)
          }}
        />
        <div className="exercise-footer"><Link className="button button-quiet" to="/ismetles">Vissza az ismétlésekhez</Link></div>
      </section>
    </div>
  )
}
