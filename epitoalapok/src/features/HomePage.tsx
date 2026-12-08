import { Link } from 'react-router-dom'
import { KnowledgeBar } from '../components/KnowledgeBar'
import { isRetestDue } from '../domain/scheduler'
import { itemTypes, type ItemState } from '../domain/schema'
import { systemClock } from '../lib/clock'
import { chapter, learningItems, useProgressStore } from '../store/progressStore'
import { useEffect, useState } from 'react'

function useCurrentTime(lastSeenAt: number) {
  const [now, setNow] = useState(() => Math.max(systemClock.now(), lastSeenAt))
  useEffect(() => {
    const interval = window.setInterval(
      () => setNow((previous) => Math.max(previous, systemClock.now(), lastSeenAt)),
      60_000,
    )
    return () => window.clearInterval(interval)
  }, [lastSeenAt])
  return now
}

function countByStatus(states: Record<string, ItemState>, status: ItemState['status']) {
  return Object.values(states).filter((state) => state.status === status).length
}

export function HomePage() {
  const states = useProgressStore((state) => state.states)
  const lastSeenAt = useProgressStore((state) => state.lastSeenAt)
  const activeExam = useProgressStore((state) => state.activeExam)
  const now = useCurrentTime(lastSeenAt)
  const dueItems = learningItems.filter((item) => {
    const current = states[item.id]
    return current ? isRetestDue(current, now) : false
  })

  return (
    <div className="page-stack">
      <section className="welcome-hero">
        <div className="welcome-copy">
          <p className="eyebrow">Szakmai gyakorlás</p>
          <h1>Eszközismeret, amit később is fel tudsz idézni.</h1>
          <p className="welcome-description">
            Gyakorolj védőfelszerelésekkel, mérőeszközökkel és szögméréssel. A tudásindex csak a későbbi ismétlések után válik véglegessé.
          </p>
          <div className="welcome-actions">
            <Link className="button button-primary" to="/gyakorlas">Folytatás gyakorlással</Link>
            <Link className="button button-outline" to="/tanulas">Tanulókártyák</Link>
          </div>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <svg viewBox="0 0 360 245">
            <rect x="34" y="34" width="290" height="174" rx="18" className="art-board" />
            <path d="M66 78H278M66 108H247M66 138H267M66 168H207" className="art-rule" />
            <path d="M75 68V88M105 73V83M135 68V88M165 73V83M195 68V88M225 73V83M255 68V88" className="art-ticks" />
            <path d="M247 178L289 178L268 142Z" className="art-square" />
            <circle cx="288" cy="58" r="15" className="art-marker" />
            <path d="M281 58H295M288 51V65" className="art-cross" />
          </svg>
          <span className="art-caption">Mérés · ellenőrzés · megőrzés</span>
        </div>
      </section>

      <KnowledgeBar items={learningItems} states={states} />

      <section className="overview-grid" aria-label="Tanulási áttekintés">
        <article className={`overview-block${dueItems.length ? ' has-due' : ''}`}>
          <div className="overview-head">
            <div>
              <p className="overview-label">Ismétlés</p>
              <h2>{dueItems.length ? 'Esedékes ismétlés' : 'Nincs esedékes ismétlés'}</h2>
            </div>
            <span className="overview-number">{dueItems.length.toString().padStart(2, '0')}</span>
          </div>
          {dueItems.length ? (
            <>
              <p>{dueItems.length} feladat vár késleltetett ellenőrzésre.</p>
              <Link className="text-link" to="/ismetles">Megnyitás <span aria-hidden="true">→</span></Link>
            </>
          ) : (
            <p>A következő ismétlés esedékességét ezen az eszközön jelezzük.</p>
          )}
        </article>
        <article className="overview-block">
          <div className="overview-head">
            <div>
              <p className="overview-label">Ideiglenes tudás</p>
              <h2>Visszaigazolásra vár</h2>
            </div>
            <span className="overview-number">{countByStatus(states, 'provisional').toString().padStart(2, '0')}</span>
          </div>
          <p>Az első sikeres megoldás még nem jelent végleges pontot.</p>
          <Link className="text-link" to="/haladas">Haladás megtekintése <span aria-hidden="true">→</span></Link>
        </article>
        <article className="overview-block">
          <div className="overview-head">
            <div>
              <p className="overview-label">Vizsgaszimuláció</p>
              <h2>{activeExam?.submittedAt === undefined && activeExam ? 'Félbehagyott vizsga' : '20 feladat, 25 perc'}</h2>
            </div>
            <span className="overview-number">{activeExam?.submittedAt === undefined && activeExam ? 'Folyt.' : '20'}</span>
          </div>
          <p>Nincs azonnali visszajelzés. A válaszok a vizsga végén értékelődnek.</p>
          <Link className="text-link" to="/vizsga">{activeExam?.submittedAt === undefined && activeExam ? 'Vizsga folytatása' : 'Vizsga indítása'} <span aria-hidden="true">→</span></Link>
        </article>
      </section>

      <section className="chapter-strip">
        <div>
          <p className="overview-label">Aktív fejezet</p>
          <h2>{chapter.title}</h2>
          <p>{learningItems.length} feladat, {itemTypes.length} feladattípus, 11 kompetencia.</p>
        </div>
        <Link className="button button-outline" to="/tanulas">Fejezet megnyitása</Link>
      </section>
      <p className="local-data-note">A haladás a böngészőben, ezen az eszközön tárolódik. Más eszközön nem jelenik meg automatikusan.</p>
    </div>
  )
}
