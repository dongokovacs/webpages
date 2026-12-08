import { useState } from 'react'
import { ToolIllustration } from '../components/ToolIllustration'
import { explainers, tools } from '../content/chapter'
import type { ToolCategory } from '../domain/schema'

const categoryLabels: Record<ToolCategory, string> = {
  ppe: 'Védőfelszerelés',
  length: 'Hosszmérés',
  angle: 'Szögmérés',
}

const filters: Array<{ id: ToolCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Összes eszköz' },
  { id: 'ppe', label: categoryLabels.ppe },
  { id: 'length', label: categoryLabels.length },
  { id: 'angle', label: categoryLabels.angle },
]

export function StudyPage() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [answerOpen, setAnswerOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all')
  const active = explainers[activeIndex]
  const visibleTools = activeCategory === 'all'
    ? tools
    : tools.filter((tool) => tool.category === activeCategory)

  const toolCount = (category: ToolCategory | 'all') =>
    category === 'all' ? tools.length : tools.filter((tool) => tool.category === category).length

  if (!active) {
    return <p className="empty-state">Ehhez a fejezethez még nincs magyarázó kártya.</p>
  }

  const moveTo = (index: number) => {
    setActiveIndex(index)
    setAnswerOpen(false)
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Tanulás</p>
        <h1>Eszközök és használatuk</h1>
        <p>Olvasd el a kártyát, majd gondold végig a kérdést a válasz felfedése előtt.</p>
      </header>

      <section className="tool-catalog" aria-labelledby="tool-catalog-title">
        <header className="tool-catalog-header">
          <div>
            <h2 id="tool-catalog-title">Az eszközök külön-külön</h2>
            <p>A fejezetben szereplő 16 eszköz rövid leírással és saját ábrával.</p>
          </div>
          <span className="tool-catalog-count" aria-live="polite">
            {visibleTools.length} eszköz
          </span>
        </header>
        <div className="tool-filters" role="group" aria-label="Eszközcsoport szűrése">
          {filters.map((filter) => (
            <button
              key={filter.id}
              className="tool-filter-button"
              type="button"
              aria-pressed={activeCategory === filter.id}
              onClick={() => setActiveCategory(filter.id)}
            >
              {filter.label} <span>({toolCount(filter.id)})</span>
            </button>
          ))}
        </div>
        <ul className="tool-grid">
          {visibleTools.map((tool) => (
            <li className="tool-card" key={tool.id}>
              <div className="tool-illustration">
                <ToolIllustration type={tool.illustration} />
              </div>
              <div className="tool-card-content">
                <span className="tool-category-label">{categoryLabels[tool.category]}</span>
                <h3>{tool.name}</h3>
                <p>{tool.purpose}</p>
                <details className="tool-details">
                  <summary>Használat és figyelmeztetés</summary>
                  <p>{tool.usage}</p>
                  <p>{tool.caution}</p>
                </details>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="explainer-title">
        <h2 className="study-section-title" id="explainer-title">Magyarázó kártyák</h2>
      <div className="study-layout">
        <nav className="study-index" aria-label="Magyarázó kártyák">
          {explainers.map((card, index) => (
            <button
              className={`study-index-button${index === activeIndex ? ' is-active' : ''}`}
              key={card.id}
              type="button"
              onClick={() => moveTo(index)}
              aria-current={index === activeIndex ? 'step' : undefined}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {card.title}
            </button>
          ))}
        </nav>
        <article className="study-card">
          <div className="study-card-topline">
            <span>{active.sourceRef.section} fejezet</span>
            <span>{active.competencies.length} kapcsolódó kompetencia</span>
          </div>
          <h2>{active.title}</h2>
          <div className="study-points">
            <section>
              <h3>Mire való?</h3>
              <p>{active.whatFor}</p>
            </section>
            <section>
              <h3>Mikor használd?</h3>
              <p>{active.whenToUse}</p>
            </section>
            <section className="study-case">
              <h3>Mi történik hibás használatkor?</h3>
              <p>{active.misuseCase}</p>
            </section>
          </div>
          <section className="study-question" aria-labelledby="study-question-title">
            <span className="scenario-label">Ellenőrző kérdés</span>
            <h3 id="study-question-title">{active.question}</h3>
            {answerOpen ? (
              <div className="study-answer" role="status">
                <strong>Válasz</strong>
                <p>{active.answer}</p>
              </div>
            ) : (
              <button className="button button-outline" type="button" onClick={() => setAnswerOpen(true)}>
                Válasz megjelenítése
              </button>
            )}
          </section>
          <div className="study-pagination">
            <button
              type="button"
              className="button button-quiet"
              onClick={() => moveTo((activeIndex + explainers.length - 1) % explainers.length)}
              aria-label="Előző kártya"
            >
              Előző
            </button>
            <span>{activeIndex + 1} / {explainers.length}</span>
            <button
              type="button"
              className="button button-quiet"
              onClick={() => moveTo((activeIndex + 1) % explainers.length)}
              aria-label="Következő kártya"
            >
              Következő
            </button>
          </div>
        </article>
      </div>
      </section>
    </div>
  )
}
