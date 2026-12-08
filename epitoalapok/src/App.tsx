import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { systemClock } from './lib/clock'
import { useProgressStore } from './store/progressStore'

const ExamPage = lazy(() => import('./features/ExamPage').then((module) => ({ default: module.ExamPage })))
const HomePage = lazy(() => import('./features/HomePage').then((module) => ({ default: module.HomePage })))
const PracticePage = lazy(() => import('./features/PracticePage').then((module) => ({ default: module.PracticePage })))
const ProgressPage = lazy(() => import('./features/ProgressPage').then((module) => ({ default: module.ProgressPage })))
const ReviewPage = lazy(() => import('./features/ReviewPage').then((module) => ({ default: module.ReviewPage })))
const ReviewTaskPage = lazy(() =>
  import('./features/ReviewPage').then((module) => ({ default: module.ReviewTaskPage })),
)
const StudyPage = lazy(() => import('./features/StudyPage').then((module) => ({ default: module.StudyPage })))

export default function App() {
  const ready = useProgressStore((state) => state.ready)
  const error = useProgressStore((state) => state.error)
  const activeExam = useProgressStore((state) => state.activeExam)
  const hydrate = useProgressStore((state) => state.hydrate)
  const finishExam = useProgressStore((state) => state.finishExam)
  const [examError, setExamError] = useState<string | null>(null)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  useEffect(() => {
    if (
      !activeExam ||
      activeExam.submittedAt !== undefined ||
      systemClock.now() < activeExam.deadlineAt
    ) {
      return
    }
    void finishExam().catch((reason: unknown) =>
      setExamError(reason instanceof Error ? reason.message : 'A lejárt vizsga automatikus beadása sikertelen.'),
    )
  }, [activeExam, finishExam])

  if (!ready) {
    return (
      <main className="loading-screen" aria-busy="true">
        <div className="loading-mark" aria-hidden="true"><span /><span /><span /></div>
        <p>A helyi haladás betöltése…</p>
      </main>
    )
  }

  return (
    <>
      {(error || examError) && (
        <div className="global-error" role="alert">
          <span>{error ?? examError}</span>
          {examError && <button type="button" onClick={() => setExamError(null)}>Bezárás</button>}
        </div>
      )}
      <Suspense
        fallback={
          <main className="loading-screen" aria-busy="true">
            <p>Az oldal betöltése…</p>
          </main>
        }
      >
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="tanulas" element={<StudyPage />} />
            <Route path="gyakorlas" element={<PracticePage />} />
            <Route path="ismetles" element={<ReviewPage />} />
            <Route path="ismetles/:itemId" element={<ReviewTaskPage />} />
            <Route path="vizsga" element={<ExamPage />} />
            <Route path="haladas" element={<ProgressPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
