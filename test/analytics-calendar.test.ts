import { describe, expect, it } from 'vitest'
import { freshData } from '../app/domain/admin'
import { gradeMetrics, scoreDistribution } from '../app/domain/analytics'
import { calendarDays, moveMonth, sessionsForDay, todayWib } from '../app/domain/calendar'

describe('dashboard statistics', () => {
  it('uses filtered students for averages and counts, including empty groups', () => {
    const data = freshData()
    const students = [{ id: 'a', name: 'A', email: 'a@example.test', gradeId: '12', score: 80, progress: 60 },
      { id: 'b', name: 'B', email: 'b@example.test', gradeId: '12', score: 60, progress: 20 }]
    const metric = gradeMetrics(data, students).find(row => row.id === '12')!
    expect(metric).toMatchObject({ students: 2, score: 70, progress: 40 })
    expect(gradeMetrics(data, []).every(row => row.students === 0 && row.score === 0 && row.progress === 0)).toBe(true)
  })
  it('counts score boundaries exactly once and supports an empty report', () => {
    expect(scoreDistribution([{ score: 0 }, { score: 59 }, { score: 60 }, { score: 79 }, { score: 80 }, { score: 100 }]).map(row => row.value)).toEqual([2, 2, 2])
    expect(scoreDistribution([]).map(row => row.value)).toEqual([0, 0, 0])
  })
})

describe('calendar dates in WIB', () => {
  it('shows six complete Monday-first weeks including leap day', () => {
    const days = calendarDays('2028-02-15')
    expect(days).toHaveLength(42)
    expect(days[0]).toBe('2028-01-31')
    expect(days).toContain('2028-02-29')
    expect(new Set(days).size).toBe(42)
  })
  it('crosses year boundaries without skipping a month on the 31st', () => {
    expect(moveMonth('2026-12-31', 1)).toBe('2027-01-01')
    expect(moveMonth('2027-01-31', -1)).toBe('2026-12-01')
    expect(todayWib(new Date('2026-11-27T18:00:00Z'))).toBe('2026-11-28')
  })
  it('sorts local session times and isolates the selected date', () => {
    const rows = [
      { id: 'b', date: '2026-12-01', time: '16.00 WIB' },
      { id: 'other', date: '2026-12-02', time: '08:00' },
      { id: 'a', date: '2026-12-01', time: '09:30' },
    ]
    expect(sessionsForDay(rows, '2026-12-01').map(row => row.id)).toEqual(['a', 'b'])
    expect(sessionsForDay(rows, '2026-12-03')).toEqual([])
    expect(rows[0]?.id).toBe('b')
  })
})