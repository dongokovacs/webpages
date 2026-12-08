import type {
  Attempt,
  ExamSession,
  ItemState,
  ProgressExport,
  StoredAttempt,
} from '../domain/schema'

export interface ProgressSnapshot {
  itemStates: ItemState[]
  attempts: StoredAttempt[]
  examSessions: ExamSession[]
  lastSeenAt: number
}

export interface ProgressRepository {
  load(): Promise<ProgressSnapshot>
  saveAttempt(itemId: string, attempt: Attempt, state: ItemState): Promise<void>
  saveExam(session: ExamSession): Promise<void>
  finishExam(
    session: ExamSession,
    results: Array<{ itemId: string; attempt: Attempt; state: ItemState }>,
  ): Promise<void>
  getActiveExam(): Promise<ExamSession | undefined>
  touch(now: number): Promise<number>
  exportData(now: number): Promise<ProgressExport>
  importData(data: unknown): Promise<ProgressExport>
  clear(): Promise<void>
}
