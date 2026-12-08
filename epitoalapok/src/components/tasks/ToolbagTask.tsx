import { useState } from 'react'
import type { LearningItem } from '../../domain/schema'
import type { TaskProps } from './types'
import { ChoiceList } from './ChoiceList'

type ToolbagItem = Extract<LearningItem, { type: 'toolbag' }>
type ToolbagVariant = ToolbagItem['variants'][number]

function selectedIds(answer: unknown): string[] {
  return Array.isArray(answer) ? answer.filter((entry): entry is string => typeof entry === 'string') : []
}

export function ToolbagTask({
  variant,
  answer,
  onChange,
  revealed = false,
}: TaskProps<ToolbagItem, ToolbagVariant>) {
  const [limitReached, setLimitReached] = useState(false)
  const selected = selectedIds(answer)
  const allNeeded = [...new Set(variant.jobs.flatMap((job) => job.requiredTools))]

  const handleChange = (next: string[]) => {
    if (next.length > variant.capacity) {
      setLimitReached(true)
      return
    }
    setLimitReached(false)
    onChange(next)
  }

  return (
    <div className="task-illustration-stack">
      <div className="job-list">
        <h3>Munkák</h3>
        {variant.jobs.map((job, index) => (
          <div className="job-row" key={job.id}>
            <span className="job-index">{String(index + 1).padStart(2, '0')}</span>
            <span>{job.label}</span>
          </div>
        ))}
      </div>
      <ChoiceList
        legend="Eszközök a táskában"
        options={variant.tools}
        selected={selected}
        onChange={handleChange}
        revealedIds={revealed ? allNeeded : []}
        disabled={revealed}
        limit={variant.capacity}
        helper={`${selected.length} / ${variant.capacity} férőhely foglalt.`}
      />
      {limitReached && (
        <p className="inline-error" role="status">
          A táska legfeljebb {variant.capacity} eszközt fogad.
        </p>
      )}
    </div>
  )
}
