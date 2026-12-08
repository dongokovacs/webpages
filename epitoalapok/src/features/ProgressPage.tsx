import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { KnowledgeBar } from '../components/KnowledgeBar'
import {
  createWeaknessMatrix,
  getCompetencyLabel,
  getDimensionLabel,
  rankWeaknesses,
  repeatedWrongChoices,
  type WeaknessCell,
} from '../domain/weakness'
import type { Competency, Dimension } from '../domain/schema'
import { createRetestCalendar } from '../lib/calendar'
import { systemClock } from '../lib/clock'
import { learningItems, knowledgeIndex, useProgressStore } from '../store/progressStore'

const dimensions: Dimension[] = ['select', 'diagnose']

function downloadFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

function formatTime(at: number) {
  return new Intl.DateTimeFormat('hu-HU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(at)
}

export function ProgressPage() {
  const states = useProgressStore((state) => state.states)
  const attempts = useProgressStore((state) => state.attempts)
  const lastSeenAt = useProgressStore((state) => state.lastSeenAt)
  const exportProgress = useProgressStore((state) => state.exportProgress)
  const importProgress = useProgressStore((state) => state.importProgress)
  const clearProgress = useProgressStore((state) => state.clearProgress)
  const fileInput = useRef<HTMLInputElement>(null)
  const [selectedCell, setSelectedCell] = useState<{ competency: Competency; dimension: Dimension } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const now = Math.max(systemClock.now(), lastSeenAt)
  const index = knowledgeIndex(states)
  const matrix = useMemo(() => createWeaknessMatrix(learningItems, attempts), [attempts])
  const ranking = useMemo(
    () => rankWeaknesses(learningItems, states, attempts),
    [attempts, states],
  )
  const patterns = useMemo(() => repeatedWrongChoices(learningItems, attempts), [attempts])
  const selectedDetails: WeaknessCell | undefined = selectedCell
    ? matrix.find(
        (cell) => cell.competency === selectedCell.competency && cell.dimension === selectedCell.dimension,
      )
    : undefined
  const selectedItemIds = new Set(
    learningItems
      .filter(
        (item) =>
          item.competencies.includes(selectedCell?.competency ?? 'ppe_head') &&
          item.dimension === selectedCell?.dimension,
      )
      .map((item) => item.id),
  )
  const selectedItemById = new Map(learningItems.map((item) => [item.id, item]))
  const selectedAttempts =
    selectedDetails?.attempts.filter((attempt) => selectedItemIds.has(attempt.itemId)) ?? []

  const handleExport = async () => {
    setError(null)
    setMessage(null)
    try {
      const data = await exportProgress()
      downloadFile(
        JSON.stringify(data, null, 2),
        `epitoalapok-halas-${new Date(now).toISOString().slice(0, 10)}.json`,
        'application/json',
      )
      setMessage('A haladás exportfájlja elkészült.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Az export nem sikerült.')
    }
  }

  const handleImport = async (file?: File) => {
    if (!file) return
    setError(null)
    setMessage(null)
    try {
      const data: unknown = JSON.parse(await file.text())
      await importProgress(data)
      setMessage('A haladás sikeresen importálva. Az azonos feladatoknál a frissebb állapot maradt meg.')
    } catch (reason) {
      setError(reason instanceof Error ? `Az import nem sikerült: ${reason.message}` : 'Az import nem sikerült.')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const handleCalendar = () => {
    setError(null)
    setMessage(null)
    const calendar = createRetestCalendar(learningItems, new Map(Object.entries(states)), now)
    if (!calendar.includes('BEGIN:VEVENT')) {
      setMessage('Nincs még ütemezett ismétlés, ezért nem készült naptárfájl.')
      return
    }
    downloadFile(calendar, 'epitoalapok-ismetlesek.ics', 'text/calendar;charset=utf-8')
    setMessage('Az ismétlések naptárfájlja elkészült.')
  }

  const handleClear = async () => {
    if (!window.confirm('Törlöd az ezen az eszközön tárolt teljes haladást és vizsgaelőzményt? Ez nem vonható vissza.')) {
      return
    }
    setError(null)
    setMessage(null)
    try {
      await clearProgress()
      setSelectedCell(null)
      setMessage('A helyi haladási adatok törlődtek.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Az adatok törlése nem sikerült.')
    }
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Haladás</p>
        <h1>Megőrzött tudás és hiányterületek</h1>
        <p>A végleges pont a késleltetett ellenőrzésből származik. Az ideiglenes pont még visszavonható.</p>
      </header>

      <KnowledgeBar items={learningItems} states={states} />
      <section className="progress-summary" aria-label="Haladási adatok">
        <div><strong>{Math.round(index.finalPercent)}%</strong><span>Végleges index</span></div>
        <div><strong>{Math.round(index.provisionalPercent)}%</strong><span>Ideiglenes index</span></div>
        <div><strong>{attempts.length}</strong><span>Rögzített próbálkozás</span></div>
      </section>

      <section className="weakness-section">
        <div className="section-title-row">
          <div>
            <h2>Gyengeségi térkép</h2>
            <p>Az utolsó 10 releváns próbálkozás sikerességi aránya. Két adat alatt nincs értékelés.</p>
          </div>
        </div>
        <div className="weakness-table-wrap">
          <table className="weakness-table">
            <thead>
              <tr>
                <th scope="col">Kompetencia</th>
                {dimensions.map((dimension) => <th scope="col" key={dimension}>{getDimensionLabel(dimension)}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from(new Set(learningItems.flatMap((item) => item.competencies))).map((competency) => (
                <tr key={competency}>
                  <th scope="row">{getCompetencyLabel(competency)}</th>
                  {dimensions.map((dimension) => {
                    const cell = matrix.find(
                      (entry) => entry.competency === competency && entry.dimension === dimension,
                    )
                    const rate = cell?.rate
                    return (
                      <td key={dimension}>
                        <button
                          className={`weakness-cell${rate === undefined ? ' is-low-data' : rate < 0.6 ? ' is-low' : rate < 0.8 ? ' is-mid' : ' is-high'}`}
                          type="button"
                          aria-label={`${getCompetencyLabel(competency)}, ${getDimensionLabel(dimension)}: ${rate === undefined ? 'kevés adat' : `${Math.round(rate * 100)} százalék`}. Részletek megnyitása.`}
                          onClick={() => setSelectedCell({ competency, dimension })}
                        >
                          {rate === undefined ? 'Kevés adat' : `${Math.round(rate * 100)}%`}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedCell && selectedDetails && (
        <section className="weakness-detail" aria-live="polite">
          <div className="section-title-row">
            <div>
              <h2>{getCompetencyLabel(selectedCell.competency)} / {getDimensionLabel(selectedCell.dimension)}</h2>
              <p>{selectedAttempts.length < 2 ? 'Kevés adat. Legalább két próbálkozás szükséges.' : `${Math.round((selectedDetails.rate ?? 0) * 100)}% sikeresség az utolsó ${selectedAttempts.length} próbálkozásból.`}</p>
            </div>
            <button type="button" className="button button-quiet" onClick={() => setSelectedCell(null)}>Részletek bezárása</button>
          </div>
          {selectedAttempts.length ? (
            <ol className="attempt-detail-list">
              {selectedAttempts.map((attempt, index) => {
                const item = selectedItemById.get(attempt.itemId)
                return (
                  <li key={`${attempt.itemId}-${attempt.at}-${index}`}>
                    <span>{item?.prompt ?? attempt.itemId}</span>
                    <span>{Math.round(attempt.score * 100)}%, {attempt.mode}</span>
                    <time dateTime={new Date(attempt.at).toISOString()}>{formatTime(attempt.at)}</time>
                  </li>
                )
              })}
            </ol>
          ) : <p className="field-hint">Ehhez a kompetencia- és képességpárhoz még nincs rögzített kísérlet.</p>}
        </section>
      )}

      <section className="weakness-ranking">
        <div className="section-title-row">
          <div><h2>Három legnagyobb hiány</h2><p>A rangsor a hibaarányt, a feladat nehézségét és a lapsed elemeket veszi figyelembe.</p></div>
        </div>
        {ranking.length ? (
          <ol className="ranked-list">
            {ranking.map((entry, index) => (
              <li key={entry.competency}>
                <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{getCompetencyLabel(entry.competency)}</h3>
                  <p>{Math.round(entry.rate * 100)}% sikeresség, {entry.lapsedCount} újragyakorlásra szoruló elem.</p>
                </div>
                <Link className="button button-outline" to={`/gyakorlas?competency=${entry.competency}`}>
                  Célzott gyakorlás
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="empty-inline">Még nincs elég adat rangsor készítéséhez.</p>
        )}
      </section>

      <section className="wrong-patterns">
        <h2>Ismétlődő tévesztések</h2>
        {patterns.length ? (
          <ul>{patterns.map((pattern) => (
            <li key={`${pattern.competency}-${pattern.label}`}>
              <strong>{getCompetencyLabel(pattern.competency)}:</strong> {pattern.label} ({pattern.count} alkalom)
            </li>
          ))}</ul>
        ) : <p>Ismétlődő téves válasz még nem azonosítható.</p>}
      </section>

      <section className="data-tools">
        <div>
          <p className="eyebrow">Adatok ezen az eszközön</p>
          <h2>Export, visszaállítás és naptár</h2>
          <p>A böngészőadatok törlése elveszítheti a haladást. Mentsd ki rendszeresen, különösen iPhone vagy iPad esetén.</p>
        </div>
        <div className="data-actions">
          <button className="button button-outline" type="button" onClick={() => void handleExport()}>Haladás exportálása</button>
          <button className="button button-outline" type="button" onClick={() => fileInput.current?.click()}>Export importálása</button>
          <button className="button button-outline" type="button" onClick={handleCalendar}>Naptárfájl letöltése</button>
          <button className="button button-danger" type="button" onClick={() => void handleClear()}>Helyi adatok törlése</button>
          <input
            ref={fileInput}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            aria-label="Haladás exportfájl kiválasztása"
            onChange={(event) => void handleImport(event.currentTarget.files?.[0])}
          />
        </div>
      </section>
      {message && <p className="inline-success" role="status">{message}</p>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <p className="local-data-note">Nincs felhasználói fiók vagy automatikus szinkron. Minden adat a böngésző helyi tárhelyén marad.</p>
    </div>
  )
}
