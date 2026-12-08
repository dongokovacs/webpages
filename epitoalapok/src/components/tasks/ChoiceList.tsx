import type { ReactNode } from 'react'

export interface ChoiceOption {
  id: string
  label: string
}

interface ChoiceListProps {
  legend: string
  options: ChoiceOption[]
  selected: string[]
  onChange: (selected: string[]) => void
  revealedIds?: string[]
  disabled?: boolean
  limit?: number
  helper?: ReactNode
}

export function ChoiceList({
  legend,
  options,
  selected,
  onChange,
  revealedIds = [],
  disabled = false,
  limit,
  helper,
}: ChoiceListProps) {
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((entry) => entry !== id))
    } else if (limit === undefined || selected.length < limit) {
      onChange([...selected, id])
    }
  }

  return (
    <fieldset className="choice-group" disabled={disabled}>
      <legend>{legend}</legend>
      {helper && <p className="field-hint">{helper}</p>}
      <div className="choice-list">
        {options.map((option) => (
          <label
            className={`choice-row${selected.includes(option.id) ? ' is-selected' : ''}${revealedIds.includes(option.id) ? ' is-correct' : ''}`}
            key={option.id}
          >
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={() => toggle(option.id)}
            />
            <span>{option.label}</span>
            {revealedIds.includes(option.id) && <span className="choice-answer">Megoldás</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
