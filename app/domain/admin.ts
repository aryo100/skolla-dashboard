import seed from '../data/seed.json'
import type {
  AdminData, AdminRow, AdminRows, EditorRow, Entity, MutationResult, PublishedEntity, Status, UploadMeta,
} from './types'

const primaryFields: Record<Entity, string> = {
  classes: 'title', subjects: 'title', topics: 'title', students: 'name', questions: 'prompt',
  quizzes: 'title', exams: 'title', sessions: 'title', packages: 'title', vouchers: 'code', notifications: 'title',
}
const publishedEntities = new Set<Entity>(['classes', 'topics', 'quizzes', 'exams', 'sessions'])
const statuses = new Set(['draft', 'published', 'archived'])
const ok = (id: string): MutationResult => ({ ok: true, id })
const fail = (error: string): MutationResult => ({ ok: false, error })
const makeId = (prefix: string) => prefix + '-' + globalThis.crypto.randomUUID()
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const asRecord = (value: unknown): EditorRow | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as EditorRow : undefined
const str = (value: unknown): string => typeof value === 'string' ? value.trim() : ''
const num = (value: unknown): number => typeof value === 'number' ? value : NaN
const strings = (value: unknown): string[] => Array.isArray(value) ? value.map(str).filter(Boolean) : []
const unique = (value: unknown): string[] => [...new Set(strings(value))]
const positive = (value: unknown): boolean => Number.isInteger(value) && num(value) > 0
const range = (value: unknown, min: number, max: number): boolean => num(value) >= min && num(value) <= max
const has = (rows: { id: string }[], id: string) => rows.some(row => row.id === id)
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value))
  && new Date(value).toISOString().slice(0, 10) === value
const wibDateTime = (value: unknown): string => {
  const raw = str(value)
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? raw + ':00+07:00' : raw
}

export function freshData(): AdminData {
  const data = clone(seed) as Omit<AdminData, 'quizzes'>
  const quizTopics = data.topics.filter(topic => ['11', '12', 'UTBK'].includes(topic.gradeId))
  const quizzes: AdminData['quizzes'] = quizTopics.map((topic, index) => ({
    id: 'quiz-' + topic.id,
    title: 'Kuis ' + topic.title + ' ' + (topic.gradeId === 'UTBK' ? 'UTBK' : 'Kelas ' + topic.gradeId),
    topicId: topic.id,
    subjectId: topic.subjectId,
    gradeId: topic.gradeId,
    questionIds: [...topic.questionIds],
    durationMinutes: 10,
    description: 'Latihan pemahaman untuk topik ' + topic.title + '.',
    status: index % 7 === 0 ? 'archived' : index % 3 === 0 ? 'draft' : 'published',
  }))
  const sessions = data.sessions.map(row => ({ ...row, gradeId: data.classes.find(item => item.id === row.classId)?.gradeId }))
  const packages = data.packages.map(row => ({ ...row, bonusCoins: row.bonusCoins ?? 0 }))
  return { ...data, sessions, quizzes, packages }
}

function getUpload(value: unknown): UploadMeta | undefined {
  const input = asRecord(value)
  if (!input || !str(input.name) || !range(input.size, 0, Number.MAX_SAFE_INTEGER)) return undefined
  return { name: str(input.name), size: num(input.size), type: str(input.type) }
}

function safeVideo(value: unknown): string {
  const video = str(value)
  return /^\/media\/[\w-]+\.mp4$/i.test(video) || /^https:\/\/[^\s]+$/i.test(video) ? video : ''
}

function normalize(data: AdminData, entity: Entity, input: EditorRow, id: string): EditorRow {
  const row: EditorRow = { ...input, id }
  const classRow = data.classes.find(item => item.id === str(input.classId))
  const topic = data.topics.find(item => item.id === str(input.topicId))
  const field = primaryFields[entity]
  const clean: EditorRow = { ...row, [field]: str(row[field]) }
  if (publishedEntities.has(entity)) clean.status = statuses.has(str(input.status)) ? input.status : 'draft'
  switch (entity) {
    case 'classes':
      return { ...clean, gradeId: str(input.gradeId), subjectId: str(input.subjectId),
        studentIds: unique(input.studentIds), schedule: str(input.schedule), description: str(input.description) }
    case 'subjects':
      return { ...clean, description: str(input.description), color: str(input.color) || '#5b7bd4', icon: str(input.icon) || 'book' }
    case 'topics':
      return { ...clean, classId: str(input.classId), gradeId: classRow?.gradeId, subjectId: classRow?.subjectId,
        description: str(input.description), module: str(input.module), premium: input.premium === true,
        video: safeVideo(input.video), videoUpload: getUpload(input.videoUpload), documentUpload: getUpload(input.documentUpload),
        questionIds: (data.topics.find(topic => topic.id === id)?.questionIds ?? [])
          .filter(questionId => data.questions.some(question => question.id === questionId && question.topicId === id)) }
    case 'questions':
      return { ...clean, topicId: str(input.topicId), gradeId: topic?.gradeId, subjectId: topic?.subjectId,
        options: strings(input.options), explanation: str(input.explanation) }
    case 'quizzes':
      return { ...clean, topicId: str(input.topicId), gradeId: topic?.gradeId, subjectId: topic?.subjectId,
        questionIds: unique(input.questionIds), description: str(input.description) }
    case 'exams': {
      const subtests = Array.isArray(input.subtests) ? input.subtests.map((value: unknown) => {
        const test = asRecord(value)
        return { id: str(test?.id) || makeId('subtest'), title: str(test?.title),
          durationMinutes: num(test?.durationMinutes), questionIds: unique(test?.questionIds) }
      }) : []
      const kind = input.kind === 'scheduled' ? 'scheduled' : 'instant'
      return { ...clean, kind, subtests, premium: input.premium === true, description: str(input.description),
        startsAt: kind === 'scheduled' ? wibDateTime(input.startsAt) : '',
        endsAt: kind === 'scheduled' ? wibDateTime(input.endsAt) : '',
        durationMinutes: subtests.reduce((sum, item) => sum + item.durationMinutes, 0),
        questionCount: subtests.reduce((sum, item) => sum + item.questionIds.length, 0) }
    }
    case 'sessions':
      return { ...clean, classId: str(input.classId), date: str(input.date), time: str(input.time).replace(/^(\d{2})[.:](\d{2})(?: WIB)?$/, '$1:$2'),
        gradeId: classRow?.gradeId, subjectId: classRow?.subjectId, description: str(input.description),
        video: safeVideo(input.video), videoUpload: getUpload(input.videoUpload) }
    case 'students':
      return { ...clean, email: str(input.email).toLowerCase(), gradeId: str(input.gradeId) }
    case 'packages':
      return { ...clean, description: str(input.description), benefits: unique(input.benefits), bonusCoins: input.bonusCoins ?? 0 }
    case 'vouchers':
      return { ...clean, code: str(input.code).toUpperCase(), active: input.active === true }
    case 'notifications':
      return { ...clean, body: str(input.body), read: input.read === true, createdAt: str(input.createdAt) || new Date().toISOString() }
  }
}

function validationError(data: AdminData, entity: Entity, row: EditorRow): string | undefined {
  if (!row[primaryFields[entity]]) return entity === 'questions' ? 'Tulis pertanyaan terlebih dahulu.' : 'Isi nama atau judul terlebih dahulu.'
  const published = row.status === 'published'
  const subject = data.subjects.find(item => item.id === row.subjectId)
  const classRow = data.classes.find(item => item.id === row.classId)
  const topic = data.topics.find(item => item.id === row.topicId)
  switch (entity) {
    case 'subjects':
      if (!/^#[0-9a-f]{6}$/i.test(str(row.color))) return 'Gunakan warna dalam format heksadesimal.'
      break
    case 'classes':
      if (!subject || !has(data.grades, str(row.gradeId))) return 'Pilih mata pelajaran dan jenjang yang tersedia.'
      if (!strings(row.studentIds).every(id => has(data.students, id))) return 'Pilih siswa yang tersedia.'
      break
    case 'topics':
      if (!classRow) return 'Pilih kelas yang tersedia.'
      if (!positive(row.durationMinutes)) return 'Isi durasi dengan bilangan bulat positif.'
      if (published && (!str(row.module) && !row.documentUpload && !str(row.video) && !row.videoUpload)) return 'Isi materi atau pilih video atau dokumen sebelum menerbitkan.'
      if (published && classRow.status !== 'published') return 'Terbitkan kelas terlebih dahulu.'
      break
    case 'questions':
      if (!topic) return 'Pilih topik yang tersedia.'
      if (strings(row.options).length !== 4 || unique(row.options).length !== 4) return 'Isi empat pilihan jawaban yang berbeda.'
      if (!Number.isInteger(row.answer) || !range(row.answer, 0, 3)) return 'Tentukan jawaban benar.'
      if (!str(row.explanation)) return 'Tulis pembahasan jawaban.'
      if (data.quizzes.some(quiz => quiz.topicId !== topic.id && quiz.questionIds.includes(str(row.id)))) return 'Lepaskan pertanyaan dari kuis sebelum memindahkannya.'
      break
    case 'quizzes':
      if (!topic) return 'Pilih topik yang tersedia.'
      if (!positive(row.durationMinutes)) return 'Isi durasi dengan bilangan bulat positif.'
      if (!strings(row.questionIds).every(id => data.questions.some(question => question.id === id && question.topicId === topic.id))) return 'Pilih soal dari topik kuis ini.'
      if (published && (topic.status !== 'published' || !strings(row.questionIds).length)) return 'Terbitkan topik dan tambahkan minimal satu soal.'
      break
    case 'exams': {
      const tests = row.subtests as AdminRows['exams']['subtests']
      const startsAt = str(row.startsAt)
      const endsAt = str(row.endsAt)
      if (row.kind === 'scheduled' && (published || startsAt || endsAt)
        && !(Date.parse(endsAt) > Date.parse(startsAt))) return 'Isi awal dan akhir jadwal. Waktu akhir harus setelah waktu awal.'
      if (tests.some(test => !test.title || !positive(test.durationMinutes))) return 'Setiap subtes memerlukan judul dan durasi positif.'
      if (tests.some(test => !test.questionIds.every(id => has(data.questions, id)))) return 'Gunakan soal yang tersedia di bank soal.'
      if (published && (!tests.length || tests.some(test => !test.questionIds.length))) return 'Tambahkan minimal satu soal di setiap subtes sebelum menerbitkan.'
      break
    }
    case 'sessions':
      if (!classRow) return 'Pilih kelas yang tersedia.'
      if (!validDate(str(row.date)) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(str(row.time))) return 'Isi tanggal dan waktu sesi yang valid.'
      if (!positive(row.durationMinutes)) return 'Isi durasi dengan bilangan bulat positif.'
      if (published && classRow.status !== 'published') return 'Terbitkan kelas terlebih dahulu.'
      break
    case 'students':
      if (!has(data.grades, str(row.gradeId))) return 'Pilih jenjang siswa.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(row.email))) return 'Isi alamat email yang valid.'
      if (data.students.some(item => item.email.toLowerCase() === row.email && item.id !== row.id)) return 'Email sudah digunakan.'
      if (!range(row.score, 0, 100) || !range(row.progress, 0, 100)) return 'Skor dan progres harus di antara 0 dan 100.'
      break
    case 'packages':
      if (!Number.isInteger(row.price) || !range(row.price, 0, Number.MAX_SAFE_INTEGER) || !positive(row.months)) return 'Isi harga dalam rupiah dan durasi paket yang valid.'
      if (!Number.isSafeInteger(row.bonusCoins) || !range(row.bonusCoins, 0, Number.MAX_SAFE_INTEGER)) return 'Isi bonus koin dengan bilangan bulat minimal 0.'
      break
    case 'vouchers':
      if (!/^[A-Z\d][A-Z\d_-]{2,31}$/.test(str(row.code))) return 'Gunakan 3–32 karakter huruf besar, angka, garis bawah, atau tanda hubung.'
      if (data.vouchers.some(item => item.code === row.code && item.id !== row.id)) return 'Kode voucher sudah digunakan.'
      if (!Number.isInteger(row.percent) || !range(row.percent, 1, 100)) return 'Isi diskon di antara 1 dan 100 persen.'
      break
    case 'notifications':
      if (!str(row.body)) return 'Isi pesan notifikasi.'
      break
  }
  return undefined
}

export function saveEntity(data: AdminData, entity: Entity, input: EditorRow): MutationResult {
  const rows = data[entity] as AdminRow[]
  const id = str(input.id) || makeId(entity)
  const index = rows.findIndex(row => row.id === id)
  const previous = rows[index]
  const row = normalize(data, entity, input, id)
  const error = validationError(data, entity, row)
  if (error) return fail(error)
  if (previous && 'status' in previous && previous.status === 'published' && row.status !== 'published') {
    if (entity === 'classes' && (data.topics.some(item => item.classId === id && item.status === 'published')
      || data.sessions.some(item => item.classId === id && item.status === 'published'))) {
      return fail('Arsipkan materi dan sesi kelas yang terbit lebih dulu.')
    }
    if (entity === 'topics' && data.quizzes.some(item => item.topicId === id && item.status === 'published')) {
      return fail('Arsipkan kuis yang terbit untuk topik ini lebih dulu.')
    }
  }
  if (index < 0) rows.push(row as unknown as AdminRow)
  else rows[index] = row as unknown as AdminRow

  if (entity === 'classes') {
    for (const item of data.topics.filter(item => item.classId === id)) syncTopicReferences(data, item.id, str(row.gradeId), str(row.subjectId))
    for (const session of data.sessions.filter(item => item.classId === id)) {
      session.gradeId = str(row.gradeId)
      session.subjectId = str(row.subjectId)
    }
  }
  if (entity === 'topics') syncTopicReferences(data, id, str(row.gradeId), str(row.subjectId))
  if (entity === 'questions') {
    const oldTopic = previous && 'topicId' in previous ? previous.topicId : undefined
    if (oldTopic && oldTopic !== row.topicId) unlinkQuestion(data, id, oldTopic)
    const topic = data.topics.find(item => item.id === row.topicId)!
    if (oldTopic !== topic.id && !topic.questionIds.includes(id)) topic.questionIds.push(id)
  }
  return ok(id)
}

function syncTopicReferences(data: AdminData, topicId: string, gradeId: string, subjectId: string) {
  const topic = data.topics.find(row => row.id === topicId)!
  topic.gradeId = gradeId
  topic.subjectId = subjectId
  for (const row of [...data.questions, ...data.quizzes]) {
    if (row.topicId === topicId) {
      row.gradeId = gradeId
      row.subjectId = subjectId
    }
  }
}

function unlinkQuestion(data: AdminData, id: string, topicId: string) {
  const topic = data.topics.find(item => item.id === topicId)
  if (topic) topic.questionIds = topic.questionIds.filter(questionId => questionId !== id)
}

export function changeStatus(data: AdminData, entity: PublishedEntity, id: string, status: Status): MutationResult {
  const row = data[entity].find(item => item.id === id)
  return row ? saveEntity(data, entity, { ...row, status }) : fail('Data sudah tidak tersedia.')
}

export function duplicateEntity(data: AdminData, entity: 'quizzes' | 'exams', id: string): MutationResult {
  const row = data[entity].find(item => item.id === id)
  if (!row) return fail('Data sudah tidak tersedia.')
  const copy: EditorRow = { ...clone(row), id: '', title: row.title + ' (Salinan)', status: 'draft' }
  if ('subtests' in row) copy.subtests = row.subtests.map(item => ({ ...clone(item), id: makeId('subtest') }))
  return saveEntity(data, entity, copy)
}

export function removeEntity(data: AdminData, entity: Entity, id: string): MutationResult {
  const rows = data[entity] as AdminRow[]
  const index = rows.findIndex(item => item.id === id)
  if (index < 0) return fail('Data sudah tidak tersedia.')
  if (entity === 'subjects' && data.classes.some(row => row.subjectId === id)) return fail('Mata pelajaran masih digunakan oleh kelas.')
  if (entity === 'classes' && (data.topics.some(row => row.classId === id) || data.sessions.some(row => row.classId === id))) return fail('Kelas masih digunakan oleh materi atau kelas live.')
  if (entity === 'topics' && (data.questions.some(row => row.topicId === id) || data.quizzes.some(row => row.topicId === id))) return fail('Topik masih digunakan oleh soal atau kuis.')
  if (entity === 'questions') {
    if (data.quizzes.some(row => row.questionIds.includes(id))
      || data.exams.some(row => row.subtests.some(test => test.questionIds.includes(id)))) return fail('Soal masih digunakan oleh kuis atau tryout.')
    const row = data.questions[index]!
    unlinkQuestion(data, id, row.topicId)
  }
  if (entity === 'students') {
    for (const row of data.classes) row.studentIds = row.studentIds.filter(studentId => studentId !== id)
  }
  rows.splice(index, 1)
  return ok(id)
}

export function filterRows<T extends object>(rows: readonly T[], query: string, filters: Record<string, string>, labels?: (row: T) => string): T[] {
  const needle = query.trim().toLocaleLowerCase('id')
  return rows.filter(row => {
    const record = row as EditorRow
    return Object.entries(filters).every(([key, value]) => !value || String(record[key]) === value)
      && (!needle || Object.values(record).some(value => typeof value === 'string' && value.toLocaleLowerCase('id').includes(needle))
        || labels?.(row).toLocaleLowerCase('id').includes(needle))
  })
}

function hasSeedShape(value: unknown, sample: unknown): boolean {
  if (Array.isArray(sample)) {
    return Array.isArray(value) && value.every(item => !sample.length || hasSeedShape(item, sample[0]))
  }
  const shape = asRecord(sample)
  if (shape) {
    const row = asRecord(value)
    return !!row && Object.entries(shape).every(([key, expected]) => hasSeedShape(row[key], expected))
  }
  return sample === undefined || typeof value === typeof sample
}

export function restoreData(serialized: string | null): AdminData {
  const defaults = freshData()
  if (!serialized) return defaults
  try {
    const snapshot = asRecord(JSON.parse(serialized))
    const data = snapshot && Array.isArray(snapshot.packages)
      ? { ...snapshot, packages: snapshot.packages.map((value: unknown) => {
          const row = asRecord(value)
          return row ? { bonusCoins: 0, ...row } : value
        }) }
      : snapshot
    const shape = { ...defaults, exams: defaults.exams.map(({ startsAt: _start, endsAt: _end, ...row }) => row) }
    return asRecord(data)?.version === defaults.version && hasSeedShape(data, shape) ? data as AdminData : defaults
  } catch {
    return defaults
  }
}

export function serializeData(data: AdminData): string {
  return JSON.stringify(data, (key, value: unknown) => key === 'video' && str(value).startsWith('blob:') ? '' : value)
}

export function needsFile(metadata: UploadMeta | undefined, objectUrl: string | undefined): boolean {
  return !!metadata && !objectUrl
}

export function toCsv(rows: readonly (readonly (string | number)[])[]): string {
  return rows.map(row => row.map(cell => {
    const value = typeof cell === 'string' && /^\s*[=+\-@]/.test(cell) ? "'" + cell : String(cell)
    return /[",\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value
  }).join(',')).join('\r\n') + '\r\n'
}

