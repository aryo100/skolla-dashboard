import type { EditorRow, Entity } from './types'

export interface FormField { key: string; label: string; kind?: string; required?: boolean; placeholder?: string; min?: number; max?: number; hint?: string }
const field = (key: string, label: string, kind?: string, options?: Omit<FormField, 'key' | 'label' | 'kind'>): FormField => ({ key, label, kind, ...options })
const title = (label: string) => field('title', label, 'text', { required: true })
const description = field('description', 'Deskripsi', 'textarea', { placeholder: 'Ringkasan singkat untuk siswa' })
const duration = field('durationMinutes', 'Durasi (menit)', 'number', { required: true, min: 1 })
const grade = field('gradeId', 'Jenjang', 'select', { required: true })
const subject = field('subjectId', 'Mata pelajaran', 'select', { required: true })
const classField = field('classId', 'Kelas', 'select', { required: true })
const topic = field('topicId', 'Topik', 'select', { required: true })
const schedule = field('schedule', 'Jadwal rutin', 'text', { placeholder: 'Senin & Kamis, 16.00 WIB' })
const premium = field('premium', 'Akses premium', 'checkbox')
const video = field('videoUpload', 'Video pembelajaran', 'video')
export const defaults: Record<Entity, EditorRow> = {
  classes: { title: '', gradeId: '', subjectId: '', description: '', studentIds: [], schedule: '', status: 'draft' },
  subjects: { title: '', color: '#5b7bd4', description: '' },
  topics: { title: '', classId: '', description: '', durationMinutes: 10, module: '', video: '', premium: false, status: 'draft' },
  questions: { topicId: '', prompt: '', options: ['', '', '', ''], answer: 0, explanation: '' },
  quizzes: { title: '', topicId: '', durationMinutes: 10, description: '', questionIds: [], status: 'draft' },
  exams: { title: '', kind: 'instant', description: '', subtests: [], startsAt: '', endsAt: '', premium: false, status: 'draft' },
  sessions: { title: '', classId: '', date: '', time: '16:00', durationMinutes: 45, description: '', video: '', status: 'draft' },
  students: { name: '', gradeId: '', email: '', score: 0, progress: 0 },
  packages: { title: '', price: 0, months: 1, bonusCoins: 0, description: '', benefits: [] },
  vouchers: { code: '', percent: 10, active: true },
  notifications: { title: '', body: '', read: false },
}
export const forms: Record<Entity, FormField[]> = {
  classes: [title('Nama kelas'), subject, grade, description, schedule, field('studentIds', 'Siswa terdaftar', 'roster')],
  subjects: [title('Nama mata pelajaran'), field('color', 'Warna penanda', 'color'), description],
  topics: [title('Judul topik'), classField, description, duration, premium,
    field('module', 'Isi modul', 'textarea', { hint: 'Gunakan ## untuk judul bagian dan - untuk daftar.', placeholder: '## Tujuan pembelajaran\nTulis materi yang akan dibaca siswa.' }),
    video, field('documentUpload', 'Dokumen pendukung', 'document')],
  questions: [topic, field('prompt', 'Pertanyaan', 'textarea', { required: true }), field('options', 'Pilihan jawaban', 'answers'),
    field('explanation', 'Pembahasan jawaban benar', 'textarea', { required: true })],
  quizzes: [title('Nama kuis'), topic, description, duration, field('questionIds', 'Daftar soal', 'questions')],
  exams: [title('Nama tryout'), field('kind', 'Jenis tryout', 'select', { required: true }), description, premium,
    field('startsAt', 'Mulai (WIB)', 'datetime-local'), field('endsAt', 'Selesai (WIB)', 'datetime-local'),
    field('subtests', 'Subtes', 'subtests')],
  sessions: [title('Judul sesi live'), classField, field('date', 'Tanggal sesi', 'date', { required: true }),
    field('time', 'Waktu sesi (WIB)', 'time', { required: true }), duration, description, video],
  students: [field('name', 'Nama lengkap', 'text', { required: true }), field('email', 'Alamat email', 'email', { required: true }),
    grade, field('score', 'Skor (0–100)', 'number', { min: 0, max: 100, required: true }),
    field('progress', 'Progres (%)', 'number', { min: 0, max: 100, required: true })],
  packages: [title('Nama paket'), field('price', 'Harga (rupiah)', 'number', { min: 0, required: true }),
    field('months', 'Masa berlaku (bulan)', 'number', { min: 1, required: true }),
    field('bonusCoins', 'Bonus koin', 'number', { min: 0, required: true }), description,
    field('benefits', 'Manfaat paket', 'lines', { hint: 'Tulis satu manfaat per baris.', placeholder: 'Akses video premium' })],
  vouchers: [field('code', 'Kode voucher', 'text', { required: true, placeholder: 'SKOLLA20' }),
    field('percent', 'Diskon (%)', 'number', { min: 1, max: 100, required: true }), field('active', 'Voucher aktif', 'checkbox')],
  notifications: [title('Judul notifikasi'), field('body', 'Isi pesan', 'textarea', { required: true }), field('read', 'Tandai dibaca', 'checkbox')],
}
export const editorFields = (entity: Entity, sectionId: string, scheduleOnly: boolean) => {
  if (scheduleOnly) return [schedule]
  if (sectionId === 'topik') return forms.topics.filter(item => ['title', 'classId', 'description', 'durationMinutes', 'premium'].includes(item.key))
  return forms[entity]
}

