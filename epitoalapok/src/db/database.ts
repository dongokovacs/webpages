import Dexie, { type EntityTable } from 'dexie'
import {
  attemptSchema,
  examSessionSchema,
  itemStateSchema,
  progressExportSchema,
  storedAttemptSchema,
  type Attempt,
  type ExamSession,
  type ItemState,
  type ProgressExport,
  type StoredAttempt,
} from '../domain/schema'
import type { ProgressRepository, ProgressSnapshot } from './ProgressRepository'

interface DatabaseAttempt extends StoredAttempt {
  id?: number
}

interface MetaRecord {
  key: 'lastSeenAt'
  value: number
}

class LearningDatabase extends Dexie {
  itemStates!: EntityTable<ItemState, 'itemId'>
  attempts!: EntityTable<DatabaseAttempt, 'id'>
  examSessions!: EntityTable<ExamSession, 'id'>
  meta!: EntityTable<MetaRecord, 'key'>

  constructor() {
    super('epitoalapok-progress')
    this.version(1).stores({
      itemStates: '&itemId,status,dueAt',
      attempts: '++id,itemId,at,mode,[itemId+at]',
      examSessions: '&id,startedAt,submittedAt',
      meta: '&key',
    })
  }
}

const db = new LearningDatabase()

export class DexieProgressRepository implements ProgressRepository {
  async load(): Promise<ProgressSnapshot> {
    const [itemStates, storedAttempts, examSessions, meta] = await Promise.all([
      db.itemStates.toArray(),
      db.attempts.toArray(),
      db.examSessions.toArray(),
      db.meta.get('lastSeenAt'),
    ])
    const attempts = storedAttempts.map(({ id: _id, ...attempt }) => attempt)
    return {
      itemStates: itemStates.map((state) => itemStateSchema.parse(state)),
      attempts: attempts.map((attempt) => storedAttemptSchema.parse(attempt)),
      examSessions: examSessions.map((session) => examSessionSchema.parse(session)),
      lastSeenAt: meta?.value ?? 0,
    }
  }

  async saveAttempt(itemId: string, attempt: Attempt, state: ItemState): Promise<void> {
    const validatedAttempt = attemptSchema.parse(attempt)
    const validatedState = itemStateSchema.parse(state)
    const record = storedAttemptSchema.parse({ ...validatedAttempt, itemId })

    await db.transaction('rw', db.itemStates, db.attempts, db.meta, async () => {
      await db.itemStates.put(validatedState)
      await db.attempts.add(record)
      const current = await db.meta.get('lastSeenAt')
      await db.meta.put({ key: 'lastSeenAt', value: Math.max(current?.value ?? 0, attempt.at) })
    })
  }

  async saveExam(session: ExamSession): Promise<void> {
    await db.examSessions.put(examSessionSchema.parse(session))
  }

  async finishExam(
    session: ExamSession,
    results: Array<{ itemId: string; attempt: Attempt; state: ItemState }>,
  ): Promise<void> {
    const validatedSession = examSessionSchema.parse(session)
    const validatedResults = results.map(({ itemId, attempt, state }) => ({
      itemId,
      attempt: attemptSchema.parse(attempt),
      state: itemStateSchema.parse(state),
    }))
    await db.transaction(
      'rw',
      db.itemStates,
      db.attempts,
      db.examSessions,
      db.meta,
      async () => {
        await db.examSessions.put(validatedSession)
        for (const result of validatedResults) {
          await db.itemStates.put(result.state)
          await db.attempts.add({ ...result.attempt, itemId: result.itemId })
        }
        const current = await db.meta.get('lastSeenAt')
        await db.meta.put({
          key: 'lastSeenAt',
          value: Math.max(current?.value ?? 0, validatedSession.submittedAt ?? 0),
        })
      },
    )
  }

  async getActiveExam(): Promise<ExamSession | undefined> {
    const sessions = await db.examSessions.orderBy('startedAt').reverse().toArray()
    const active = sessions.find((session) => session.submittedAt === undefined)
    return active ? examSessionSchema.parse(active) : undefined
  }

  async touch(now: number): Promise<number> {
    return db.transaction('rw', db.meta, async () => {
      const current = await db.meta.get('lastSeenAt')
      const lastSeenAt = Math.max(current?.value ?? 0, now)
      await db.meta.put({ key: 'lastSeenAt', value: lastSeenAt })
      return lastSeenAt
    })
  }

  async exportData(now: number): Promise<ProgressExport> {
    const snapshot = await this.load()
    return progressExportSchema.parse({
      schemaVersion: 1,
      exportedAt: now,
      itemStates: snapshot.itemStates,
      attempts: snapshot.attempts,
      examSessions: snapshot.examSessions,
      lastSeenAt: Math.max(snapshot.lastSeenAt, now),
    })
  }

  async importData(data: unknown): Promise<ProgressExport> {
    const incoming = progressExportSchema.parse(data)
    await db.transaction(
      'rw',
      db.itemStates,
      db.attempts,
      db.examSessions,
      db.meta,
      async () => {
        const existingStates = await db.itemStates.toArray()
        const stateById = new Map(existingStates.map((state) => [state.itemId, state]))
        for (const incomingState of incoming.itemStates) {
          const current = stateById.get(incomingState.itemId)
          if (!current || incomingState.lastSeenAt > current.lastSeenAt) {
            await db.itemStates.put(incomingState)
          }
        }

        const existingAttempts = await db.attempts.toArray()
        const signatures = new Set(
          existingAttempts.map(({ itemId, at, mode, variantId }) =>
            [itemId, at, mode, variantId].join('|'),
          ),
        )
        for (const attempt of incoming.attempts) {
          const signature = [attempt.itemId, attempt.at, attempt.mode, attempt.variantId].join('|')
          if (!signatures.has(signature)) await db.attempts.add(attempt)
        }

        for (const session of incoming.examSessions) {
          const current = await db.examSessions.get(session.id)
          if (!current || (session.submittedAt ?? 0) > (current.submittedAt ?? 0)) {
            await db.examSessions.put(session)
          }
        }

        const currentMeta = await db.meta.get('lastSeenAt')
        await db.meta.put({
          key: 'lastSeenAt',
          value: Math.max(currentMeta?.value ?? 0, incoming.lastSeenAt),
        })
      },
    )
    return this.exportData(incoming.exportedAt)
  }

  async clear(): Promise<void> {
    await db.transaction(
      'rw',
      db.itemStates,
      db.attempts,
      db.examSessions,
      db.meta,
      async () => {
        await Promise.all([
          db.itemStates.clear(),
          db.attempts.clear(),
          db.examSessions.clear(),
          db.meta.clear(),
        ])
      },
    )
  }
}

export const progressRepository: ProgressRepository = new DexieProgressRepository()
