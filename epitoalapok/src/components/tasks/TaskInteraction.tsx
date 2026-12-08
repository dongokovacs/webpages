import { useState, type FormEvent } from 'react'
import type { AttemptMode, LearningItem } from '../../domain/schema'
import type { LearningVariant } from '../../domain/variants'
import { TaskView } from './TaskView'

interface TaskFeedback {
  score: number
  wrongChoices: string[]
  countedAsRetest: boolean
}

interface TaskInteractionProps {
  item: LearningItem
  variant: LearningVariant
  mode: AttemptMode
  initialAnswer: unknown
  onSubmit?: (answer: unknown) => Promise<TaskFeedback>
  onAnswerChange?: (answer: unknown) => void
}

function solutionText(item: LearningItem, variant: LearningVariant): string {
  switch (item.type) {
    case 'dress_worker':
      return 'equipment' in variant
        ? variant.equipment.filter((entry) => variant.required.includes(entry.id)).map((entry) => entry.label).join('; ')
        : ''
    case 'fault_diagnosis':
      return 'options' in variant
        ? variant.options.filter((option) => variant.correctIds.includes(option.id)).map((option) => option.label).join('; ')
        : ''
    case 'toolbag':
      return 'jobs' in variant
        ? [...new Set(variant.jobs.flatMap((job) => job.requiredTools))]
            .map((id) => variant.tools.find((tool) => tool.id === id)?.label)
            .filter((label): label is string => Boolean(label))
            .join('; ')
        : ''
  }
}

export function TaskInteraction({
  item,
  variant,
  mode,
  initialAnswer,
  onSubmit,
  onAnswerChange,
}: TaskInteractionProps) {
  const [answer, setAnswer] = useState<unknown>(initialAnswer)
  const [feedback, setFeedback] = useState<TaskFeedback | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isExam = mode === 'exam'

  const handleChange = (nextAnswer: unknown) => {
    setAnswer(nextAnswer)
    onAnswerChange?.(nextAnswer)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (!onSubmit) throw new Error('A válasz ellenőrzése most nem érhető el.')
      setFeedback(await onSubmit(answer))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'A válasz mentése nem sikerült.')
    } finally {
      setBusy(false)
    }
  }

  const task = (
    <>
      <h2 className="task-question" id={`task-${item.id}`}>
        {item.prompt}
      </h2>
      <TaskView
        item={item}
        variant={variant}
        answer={answer}
        onChange={handleChange}
        revealed={feedback !== null}
      />
    </>
  )

  if (isExam) {
    return (
      <section className="task-panel" aria-labelledby={`task-${item.id}`}>
        {task}
      </section>
    )
  }

  return (
    <form className="task-panel" onSubmit={(event) => void handleSubmit(event)} aria-labelledby={`task-${item.id}`}>
      {task}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {feedback ? (
        <div className={`task-feedback${feedback.score >= (item.passThreshold ?? 0.8) ? ' is-pass' : ' is-fail'}`} role="status" aria-live="polite">
          <h3>{feedback.score >= (item.passThreshold ?? 0.8) ? 'Megfelelt a küszöbnek.' : 'A válasz nem érte el a küszöböt.'}</h3>
          <p>Részpontszám: {Math.round(feedback.score * 100)}%.</p>
          <p><strong>Megoldás:</strong> {solutionText(item, variant)}.</p>
          <p>{item.explanation}</p>
          {feedback.countedAsRetest && (
            <p>{feedback.score >= (item.passThreshold ?? 0.8) ? 'A tudásmegőrzési ellenőrzés sikerült.' : 'Ez az elem újra gyakorlásra szorul.'}</p>
          )}
        </div>
      ) : (
        <button className="button button-primary task-submit" type="submit" disabled={busy}>
          {busy ? 'Mentés…' : 'Válasz ellenőrzése'}
        </button>
      )}
    </form>
  )
}
