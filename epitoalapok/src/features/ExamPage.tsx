import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TaskInteraction } from '../components/tasks/TaskInteraction'
import { remainingExamMs } from '../domain/exam'
import { chooseVariant } from '../domain/variants'
import { systemClock } from '../lib/clock'
import { learningItems, useProgressStore } from '../store/progressStore'

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function answerRecord(value: unknown): { variantId?: string; answer?: unknown } {
  if (typeof value !== 'object' || value === null) return {}
  const record = value as Record<string, unknown>
  return {
    ...(typeof record.variantId === 'string' ? { variantId: record.variantId } : {}),
    ...(Object.hasOwn(record, 'answer') ? { answer: record.answer } : {}),
  }
}

function ExamResultView({ session }: { session: NonNullable<ReturnType<typeof useProgressStore.getState>['activeExam']> }) {
  const result = session.result
  if (!result) return null
  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Vizsgaeredmény</p>
        <h1>A válaszok rögzítve.</h1>
        <p>A sikeres elemek ideiglenes pontként kerülnek a tudásindexbe.</p>
      </header>
      <section className="exam-result-panel">
        <div className="exam-result-main">
          <span className="result-score">{Math.round(result.totalScore * 100)}%</span>
          <p>Összpontszám</p>
        </div>
        <div className="exam-result-metrics">
          <div><strong>{result.passedCount} / {session.itemIds.length}</strong><span>Sikeres feladat</span></div>
          <div><strong>{formatTime(result.durationMs)}</strong><span>Felhasznált idő</span></div>
          <div><strong>{Object.values(result.scores).length}</strong><span>Értékelt feladat</span></div>
        </div>
      </section>
      <section className="exam-next-step">
        <div>
          <h2>Az eredmény részletesen</h2>
          <p>A gyengeségi térkép megmutatja, mely kompetenciák igényelnek további gyakorlást.</p>
        </div>
        <Link className="button button-primary" to="/haladas">Gyengeségi térkép</Link>
      </section>
    </div>
  )
}

export function ExamPage() {
  const session = useProgressStore((state) => state.activeExam)
  const startExam = useProgressStore((state) => state.startExam)
  const updateExamAnswer = useProgressStore((state) => state.updateExamAnswer)
  const toggleExamFlag = useProgressStore((state) => state.toggleExamFlag)
  const finishExam = useProgressStore((state) => state.finishExam)
  const getVariant = useProgressStore((state) => state.getVariant)
  const lastSeenAt = useProgressStore((state) => state.lastSeenAt)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showOverview, setShowOverview] = useState(false)
  const [now, setNow] = useState(() => Math.max(systemClock.now(), lastSeenAt))
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const autoSubmitting = useRef(false)
  const sessionId = session?.id
  const hasActiveSession = session !== undefined && session.submittedAt === undefined
  const hasResult = session?.result !== undefined
  const remaining = session && session.submittedAt === undefined
    ? remainingExamMs(session, now)
    : 0

  useEffect(() => {
    if (!hasActiveSession) return
    const timer = window.setInterval(
      () => setNow((previous) => Math.max(previous, systemClock.now(), lastSeenAt)),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [hasActiveSession, lastSeenAt, sessionId])

  useEffect(() => {
    if (!sessionId || hasResult || remaining > 0 || submitting || autoSubmitting.current) return
    autoSubmitting.current = true
    void finishExam()
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'A vizsga automatikus beadása sikertelen.'))
      .finally(() => { autoSubmitting.current = false })
  }, [finishExam, hasResult, remaining, sessionId, submitting])

  const begin = async () => {
    setError(null)
    try {
      await startExam()
      setCurrentIndex(0)
      setShowOverview(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'A vizsga nem indítható el.')
    }
  }

  if (session?.result) return <ExamResultView session={session} />

  if (!session) {
    return (
      <div className="page-stack">
        <header className="page-heading">
          <p className="eyebrow">Vizsgaszimuláció</p>
          <h1>20 feladat, 25 perc.</h1>
          <p>A vizsga alatt nincs súgó és azonnali visszajelzés. A beadáskor a megválaszolatlan feladatok nulla pontot kapnak.</p>
        </header>
        <section className="exam-intro">
          <div className="exam-intro-number">20</div>
          <div>
            <h2>Indítás előtt</h2>
            <p>A vizsga megkezdése után az idő akkor is telik, ha újratöltöd az oldalt vagy másik fülre váltasz.</p>
            <p>A befejezett vizsga sikeres feladatai ideiglenes pontot adnak. A végleges pont későbbi ismétléssel igazolható.</p>
            <button className="button button-primary" type="button" onClick={() => void begin()}>
              Vizsga indítása
            </button>
          </div>
        </section>
        {error && <p className="inline-error" role="alert">{error}</p>}
      </div>
    )
  }

  const itemIds = session.itemIds
  const currentId = itemIds[currentIndex]
  const item = learningItems.find((entry) => entry.id === currentId)
  const response = answerRecord(currentId ? session.answers[currentId] : undefined)
  const selectedVariant =
    item?.variants.find((variant) => variant.id === response.variantId) ??
    (item ? getVariant(item.id, 'exam') ?? chooseVariant(item, undefined) : undefined)
  const answeredCount = itemIds.filter((id) => Object.hasOwn(session.answers, id)).length
  const urgent = remaining <= 60_000
  const warning = urgent
    ? 'Egy perc van hátra a vizsgából.'
    : remaining <= 5 * 60_000
      ? 'Öt percnél kevesebb van hátra a vizsgából.'
      : ''

  const submitExam = async () => {
    if (!window.confirm('Beadod a vizsgát? A megválaszolatlan feladatok nulla pontot kapnak.')) return
    setSubmitting(true)
    setError(null)
    try {
      await finishExam()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'A vizsga beadása sikertelen.')
    } finally {
      setSubmitting(false)
    }
  }

  const stepTo = (index: number) => {
    setCurrentIndex(Math.max(0, Math.min(itemIds.length - 1, index)))
    setShowOverview(false)
  }

  return (
    <div className="page-stack">
      <header className="exam-header">
        <div>
          <p className="eyebrow">Vizsgaszimuláció</p>
          <h1>Építési munkák eszközei</h1>
        </div>
        <div className={`exam-clock${urgent ? ' is-urgent' : ''}`} aria-label={`Hátralévő idő: ${formatTime(remaining)}`}>
          <span>Hátralévő idő</span>
          <strong>{formatTime(remaining)}</strong>
        </div>
      </header>
      <p className="sr-only" aria-live="polite">{warning}</p>
      {error && <p className="inline-error" role="alert">{error}</p>}

      {showOverview ? (
        <section className="exam-overview" aria-labelledby="exam-overview-title">
          <div className="section-title-row">
            <div>
              <h2 id="exam-overview-title">Feladatok áttekintése</h2>
              <p>{answeredCount} válasz rögzítve a {itemIds.length} feladatból.</p>
            </div>
            <button className="button button-primary" type="button" disabled={submitting} onClick={() => void submitExam()}>
              Vizsga beadása
            </button>
          </div>
          <div className="exam-overview-grid">
            {itemIds.map((id, index) => {
              const isAnswered = Object.hasOwn(session.answers, id)
              const isFlagged = session.flagged.includes(id)
              return (
                <button
                  type="button"
                  className={`exam-number-button${isAnswered ? ' is-answered' : ''}${isFlagged ? ' is-flagged' : ''}`}
                  key={id}
                  onClick={() => stepTo(index)}
                  aria-label={`Feladat ${index + 1}${isAnswered ? ', megválaszolva' : ', nincs megválaszolva'}${isFlagged ? ', megjelölve' : ''}`}
                >
                  {index + 1}
                </button>
              )
            })}
          </div>
          <button className="button button-quiet" type="button" onClick={() => setShowOverview(false)}>Vissza a feladathoz</button>
        </section>
      ) : (
        <section className="exam-task-card">
          <div className="exam-progress-row">
            <span>Feladat {currentIndex + 1} / {itemIds.length}</span>
            <span>{answeredCount} válasz rögzítve</span>
          </div>
          {item && selectedVariant ? (
            <TaskInteraction
              key={`${item.id}:${selectedVariant.id}`}
              item={item}
              variant={selectedVariant}
              mode="exam"
              initialAnswer={response.answer}
              onAnswerChange={(answer) =>
                void updateExamAnswer(item.id, selectedVariant.id, answer).catch((reason: unknown) =>
                  setError(reason instanceof Error ? reason.message : 'A válasz mentése sikertelen.'),
                )
              }
            />
          ) : (
            <p className="empty-state">
              {currentId && !item
                ? 'Ez a feladattípus már nem része a fejezetnek, ezért ez a kérdés nulla ponttal kerül beadásra.'
                : 'A feladat betöltése nem sikerült.'}
            </p>
          )}
          {currentId && (
            <button
              className={`button button-quiet flag-button${session.flagged.includes(currentId) ? ' is-flagged' : ''}`}
              type="button"
              onClick={() => void toggleExamFlag(currentId).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'A jelölés mentése sikertelen.'))}
            >
              {session.flagged.includes(currentId) ? 'Jelölés törlése' : 'Megjelölés későbbre'}
            </button>
          )}
          <div className="exam-controls">
            <button className="button button-outline" type="button" disabled={currentIndex === 0} onClick={() => stepTo(currentIndex - 1)}>Előző</button>
            <button className="button button-quiet" type="button" onClick={() => setShowOverview(true)}>Áttekintés és beadás</button>
            <button className="button button-primary" type="button" disabled={currentIndex === itemIds.length - 1} onClick={() => stepTo(currentIndex + 1)}>Következő</button>
          </div>
        </section>
      )}
    </div>
  )
}
