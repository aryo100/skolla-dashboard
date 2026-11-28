import type { AdminData, Student } from './types'

export function gradeMetrics(data: AdminData, students: Student[] = data.students) {
  return data.grades.map(grade => {
    const rows = students.filter(row => row.gradeId === grade.id)
    const classes = data.classes.filter(row => row.gradeId === grade.id)
    return {
      id: grade.id, label: grade.id === 'UTBK' ? 'UTBK' : 'Kelas ' + grade.id,
      students: rows.length,
      score: rows.length ? Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length) : 0,
      progress: rows.length ? Math.round(rows.reduce((sum, row) => sum + row.progress, 0) / rows.length) : 0,
      classes: classes.length,
      topics: data.topics.filter(row => row.gradeId === grade.id && row.status === 'published').length,
    }
  })
}

export function scoreDistribution(students: Pick<Student, 'score'>[]) {
  return [
    { label: 'Perlu pendampingan', detail: 'Skor 0–59', value: students.filter(row => row.score < 60).length, color: 'var(--orange-ink)' },
    { label: 'Berkembang', detail: 'Skor 60–79', value: students.filter(row => row.score >= 60 && row.score < 80).length, color: 'var(--cyan)' },
    { label: 'Menguasai', detail: 'Skor 80–100', value: students.filter(row => row.score >= 80).length, color: 'var(--green-ink)' },
  ]
}