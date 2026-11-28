const dayMs = 86_400_000
const dateKey = (date: Date) => date.toISOString().slice(0, 10)
const dateValue = (day: string) => new Date(day + 'T00:00:00Z')

export function todayWib(now = new Date()): string {
  return dateKey(new Date(now.getTime() + 7 * 60 * 60 * 1000))
}
export function moveMonth(day: string, offset: number): string {
  const date = dateValue(day)
  return dateKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)))
}
export function calendarDays(month: string): string[] {
  const first = dateValue(month.slice(0, 7) + '-01')
  const mondayOffset = (first.getUTCDay() + 6) % 7
  const start = first.getTime() - mondayOffset * dayMs
  return Array.from({ length: 42 }, (_, index) => dateKey(new Date(start + index * dayMs)))
}
export function sessionsForDay<T extends { date: string; time: string }>(sessions: T[], day: string): T[] {
  return sessions.filter(row => row.date === day).sort((first, second) =>
    first.time.replace('.', ':').localeCompare(second.time.replace('.', ':')))
}
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dateValue(month))
}
export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(dateValue(day))
}