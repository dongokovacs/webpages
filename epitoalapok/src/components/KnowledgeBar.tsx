import type { ItemState, LearningItem } from '../domain/schema'
import { calculateKnowledgeIndex } from '../domain/knowledge'

interface KnowledgeBarProps {
  items: LearningItem[]
  states: Record<string, ItemState>
}

export function KnowledgeBar({ items, states }: KnowledgeBarProps) {
  const index = calculateKnowledgeIndex(items, new Map(Object.entries(states)))
  const finalCount = items.filter((item) => states[item.id]?.status === 'consolidated').length
  const provisionalCount = items.filter((item) => states[item.id]?.status === 'provisional').length

  return (
    <section className="knowledge-panel" aria-labelledby="knowledge-title">
      <div className="section-title-row">
        <div>
          <h2 id="knowledge-title">Tudás-index</h2>
          <p>A végleges pont csak későbbi, sikeres ismétlés után jár.</p>
        </div>
        <span className="knowledge-percent">{Math.round(index.finalPercent)}%</span>
      </div>
      <div
        className="knowledge-segments"
        role="img"
        aria-label={`Végleges: ${finalCount} feladat. Ideiglenes: ${provisionalCount} feladat. A fejezet összesen ${items.length} feladatot tartalmaz.`}
      >
        {items.map((item) => (
          <span
            className={`knowledge-segment is-${states[item.id]?.status ?? 'new'}`}
            key={item.id}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className="knowledge-legend">
        <span><i className="legend-chip is-final" />Végleges: {finalCount}</span>
        <span><i className="legend-chip is-provisional" />Ideiglenes: {provisionalCount}</span>
        <span><i className="legend-chip is-new" />Még nem igazolt: {items.length - finalCount - provisionalCount}</span>
      </div>
    </section>
  )
}
