import { beforeEach, describe, expect, it } from 'vitest'
import * as domain from '../app/domain/admin'

let data: ReturnType<typeof domain.freshData>
beforeEach(() => { data = domain.freshData() })

describe('class and content management', () => {
  it('rejects a class referencing a missing subject', () => {
    const result = domain.saveEntity(data, 'classes', { ...data.classes[0], subjectId: 'unknown' })
    expect(result.ok).toBe(false)
    expect(data.classes[0]?.subjectId).toBe('math')
  })

  it('derives topic grade and subject from its current class', () => {
    const result = domain.saveEntity(data, 'topics', { title: 'Modul Demo', classId: '12-math', durationMinutes: 12 })
    expect(result.ok).toBe(true)
    expect(data.topics.at(-1)).toMatchObject({ title: 'Modul Demo', gradeId: '12', subjectId: 'math' })
  })

  it('adds questions to their topic, moves questions between topics and unlinks deleted questions', () => {
    const source = data.topics[0]!
    const target = data.topics[1]!
    const result = domain.saveEntity(data, 'questions', {
      topicId: source.id, prompt: '2 + 2?', options: ['1', '2', '3', '4'], answer: 3, explanation: 'Dua ditambah dua.'
    })
    if (!result.ok) throw Error(result.error)
    const question = data.questions.find(row => row.id === result.id)!
    expect(source.questionIds).toContain(question.id)
    expect(domain.saveEntity(data, 'questions', { ...question, topicId: target.id }).ok).toBe(true)
    expect(source.questionIds).not.toContain(question.id)
    expect(target.questionIds).toContain(question.id)
    expect(domain.removeEntity(data, 'questions', question.id).ok).toBe(true)
    expect(target.questionIds).not.toContain(question.id)
  })

  it('preserves curated topic questions when editing a topic or an exam-only question', () => {
    const topic = data.topics[0]!
    const curated = [...topic.questionIds]
    const examQuestion = { ...data.questions[0]!, id: 'exam-only-question' }
    data.questions.push(examQuestion)

    expect(domain.saveEntity(data, 'topics', { ...topic, title: 'Materi diperbarui' }).ok).toBe(true)
    expect(domain.saveEntity(data, 'questions', { ...examQuestion, explanation: 'Pembahasan terbaru.' }).ok).toBe(true)
    expect(data.topics[0]?.questionIds).toEqual(curated)
  })

  it('guards a class and a question still used by lessons or assessments', () => {
    expect(domain.removeEntity(data, 'classes', '12-math').ok).toBe(false)
    const referenced = data.exams[0]!.subtests[0]!.questionIds[0]!
    expect(domain.removeEntity(data, 'questions', referenced).ok).toBe(false)
  })

  it('updates enrollment inside the class roster', () => {
    const row = data.classes.find(row => row.id === '12-math')!
    expect(domain.saveEntity(data, 'classes', { ...row, studentIds: ['student-1'] }).ok).toBe(true)
    expect(data.classes.find(item => item.id === row.id)?.studentIds).toEqual(['student-1'])
  })
})

describe('assessment publishing', () => {
  it('rejects publishing a quiz with zero questions', () => {
    const created = domain.saveEntity(data, 'quizzes', {
      title: 'Kuis kosong', topicId: '12-math-1', durationMinutes: 8, questionIds: [],
    })
    if (!created.ok) throw Error(created.error)
    expect(domain.changeStatus(data, 'quizzes', created.id, 'published').ok).toBe(false)
    expect(data.quizzes.at(-1)?.status).toBe('draft')
  })

  it('requires valid time boundaries for a scheduled tryout', () => {
    const row = data.exams[0]!
    const result = domain.saveEntity(data, 'exams', { ...row, startsAt: '2030-12-31T23:59', endsAt: '2026-01-01T00:00' })
    expect(result.ok).toBe(false)
    expect(data.exams[0]?.startsAt).toBe(row.startsAt)
  })

  it('duplicates assessments as independent drafts with new identifiers', () => {
    const row = data.exams[0]!
    const result = domain.duplicateEntity(data, 'exams', row.id)
    if (!result.ok) throw Error(result.error)
    const copy = data.exams.find(exam => exam.id === result.id)!
    expect(copy.id).not.toBe(row.id)
    expect(copy.status).toBe('draft')
    expect(copy.subtests[0]?.questionIds).toEqual(row.subtests[0]?.questionIds)
    expect(copy.subtests[0]?.id).not.toBe(row.subtests[0]?.id)
  })

  it('archives assessments without emptying their question selection', () => {
    const row = data.quizzes[0]!
    expect(domain.changeStatus(data, 'quizzes', row.id, 'archived').ok).toBe(true)
    expect(data.quizzes[0]?.status).toBe('archived')
    expect(data.quizzes[0]?.questionIds).toEqual(row.questionIds)
  })
})

describe('filters and session storage', () => {
  it('searches case-insensitively within the active grade and status', () => {
    const rows = domain.filterRows(data.classes, ' mATEMATIKA ', { gradeId: '12', status: 'published' })
    expect(rows.map(row => row.id)).toEqual(['12-math'])
  })

  it.each(['bad JSON', '{"version":1,"classes":[null]}'])('restores seed on corrupt session input', value => {
    expect(domain.restoreData(value).classes.find(row => row.id === '12-math')?.title).toMatch(/Matematika/)
  })

  it('restores upload metadata and requires the file again without an in-memory URL', () => {
    const topic = data.topics[0]!
    const saved = domain.saveEntity(data, 'topics', {
      ...topic,
      video: '',
      videoUpload: { name: 'penjelasan.mp4', size: 119, type: 'video/mp4' },
    })
    expect(saved.ok).toBe(true)
    const row = domain.restoreData(domain.serializeData(data)).topics[0]!
    expect(row.videoUpload?.name).toBe('penjelasan.mp4')
    expect(domain.needsFile(row.videoUpload, undefined)).toBe(true)
    expect(domain.needsFile(row.videoUpload, 'blob:live')).toBe(false)
    expect(domain.serializeData(data)).not.toContain('blob:')
  })

  it('preserves package coin bonuses and rejects negative amounts', () => {
    const row = data.packages[0]!
    expect(domain.saveEntity(data, 'packages', { ...row, bonusCoins: 250 }).ok).toBe(true)
    expect(domain.saveEntity(data, 'packages', { ...row, bonusCoins: -1 }).ok).toBe(false)
    expect(domain.restoreData(domain.serializeData(data)).packages[0]).toMatchObject({ bonusCoins: 250 })
  })

  it('starts reset from clean seed after editing saved data', () => {
    const row = data.classes[0]!
    const result = domain.saveEntity(data, 'classes', { ...row, title: 'Judul Edit' })
    expect(result.ok).toBe(true)
    expect(domain.restoreData(domain.serializeData(data)).classes[0]?.title).toBe('Judul Edit')
    expect(domain.freshData().classes[0]?.title).toBe('Matematika Kelas 4 SD')
  })

  it('escapes commas, quotes, newlines and spreadsheet formulas in CSV', () => {
    expect(domain.toCsv([['Nama', 'Catatan'], ['Nadia, S.', 'kata "ya"\nlanjut'], ['=2+2', 91]]))
      .toBe('Nama,Catatan\r\n"Nadia, S.","kata ""ya""\nlanjut"\r\n\'=2+2,91\r\n')
  })
})
