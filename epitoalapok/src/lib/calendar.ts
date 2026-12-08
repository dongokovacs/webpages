import type { ItemState, LearningItem } from '../domain/schema'

function escapeCalendarText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
    .replaceAll(/\r?\n/g, '\\n')
}

function formatUtc(timestamp: number): string {
  return new Date(timestamp).toISOString().replaceAll(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export function createRetestCalendar(
  items: LearningItem[],
  states: Map<string, ItemState>,
  now: number,
): string {
  const events = items.flatMap((item) => {
    const dueAt = states.get(item.id)?.dueAt
    if (dueAt === undefined) return []
    const dueDate = formatUtc(dueAt)
    const endDate = formatUtc(dueAt + 30 * 60 * 1000)
    return [
      [
        'BEGIN:VEVENT',
        `UID:${item.id}-${dueAt}@epitoalapok.local`,
        `DTSTAMP:${formatUtc(now)}`,
        `DTSTART:${dueDate}`,
        `DTEND:${endDate}`,
        `SUMMARY:${escapeCalendarText(`Ismétlés: ${item.prompt}`)}`,
        `DESCRIPTION:${escapeCalendarText(item.explanation)}`,
        'END:VEVENT',
      ].join('\r\n'),
    ]
  })

  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Epitoalapok//HU', ...events, 'END:VCALENDAR'].join('\r\n')
}
