import {
  Bell, BookOpen, CalendarDays, ClipboardCheck, FileQuestion, FolderOpen, GraduationCap,
  LayoutDashboard, Layers3, LibraryBig, Radio, Tags, Ticket, UsersRound, ChartNoAxesCombined,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import type { AdminData, EditorRow, Entity, PublishedEntity, Status } from './types'

export const statusLabels: Record<Status, string> = { draft: 'Draf', published: 'Terbit', archived: 'Diarsipkan' }
export const publishable = ['classes', 'topics', 'quizzes', 'exams', 'sessions'] as const
export function isPublishable(entity: Entity): entity is PublishedEntity {
  return (publishable as readonly Entity[]).includes(entity)
}

export const money = (value: number) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(value)

export const shortDate = (date: string) => {
  if (!date || Number.isNaN(Date.parse(date))) return '—'
  const base = date.length === 10 ? date + 'T00:00:00+07:00' : date
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
  }).format(new Date(base))
}
export const timeLabel = (time: string) => time ? time.replace(/^(\d{2}):(\d{2})$/, '$1.$2 WIB') : '—'
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase()

export interface Section {
  id: string; title: string; singular: string; group: string; icon: Component; description: string
  entity?: Entity; noun?: string; fields?: string[]; filters?: string[]
}
export const groups = ['Ringkasan', 'Akademik', 'Konten & Asesmen', 'Operasional']
export const sections: Section[] = [
  { id: '', title: 'Beranda', singular: 'Beranda', group: 'Ringkasan', icon: LayoutDashboard, description: 'Pantau aktivitas operasional dan kelola pembelajaran dari satu tempat.' },
  { id: 'kelas', title: 'Kelas', singular: 'Kelas', group: 'Akademik', icon: GraduationCap, entity: 'classes', noun: 'kelas',
    description: 'Kelola profil kelas, jenjang, mata pelajaran, dan daftar siswa.', fields: ['title', 'subjectId', 'gradeId', 'studentIds', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'mata-pelajaran', title: 'Mata Pelajaran', singular: 'Mata Pelajaran', group: 'Akademik', icon: LibraryBig, entity: 'subjects', noun: 'mata pelajaran',
    description: 'Atur katalog mata pelajaran yang digunakan oleh kelas.', fields: ['title', 'description', 'classCount'] },
  { id: 'topik', title: 'Topik', singular: 'Topik', group: 'Akademik', icon: Layers3, entity: 'topics', noun: 'topik',
    description: 'Susun topik pembelajaran dan hubungkan dengan kelasnya.', fields: ['title', 'classId', 'gradeId', 'questionIds', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'siswa', title: 'Siswa', singular: 'Siswa', group: 'Akademik', icon: UsersRound, entity: 'students', noun: 'siswa',
    description: 'Kelola data siswa, jenjang, dan keterlibatan mereka di kelas.', fields: ['name', 'email', 'gradeId', 'enrollmentCount', 'progress'], filters: ['gradeId'] },
  { id: 'jadwal', title: 'Jadwal', singular: 'Jadwal', group: 'Akademik', icon: CalendarDays, entity: 'classes', noun: 'jadwal',
    description: 'Perbarui jadwal rutin dan lihat sesi live di setiap kelas.', fields: ['title', 'gradeId', 'schedule', 'liveCount', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'modul', title: 'Modul & Materi', singular: 'Materi', group: 'Konten & Asesmen', icon: FolderOpen, entity: 'topics', noun: 'materi',
    description: 'Tulis modul belajar dan kelola video atau dokumen untuk setiap topik.', fields: ['title', 'classId', 'durationMinutes', 'content', 'premium', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'bank-soal', title: 'Bank Soal', singular: 'Soal', group: 'Konten & Asesmen', icon: FileQuestion, entity: 'questions', noun: 'soal',
    description: 'Siapkan soal pilihan ganda, jawaban benar, dan pembahasannya.', fields: ['prompt', 'topicId', 'subjectId', 'gradeId', 'answer'], filters: ['gradeId', 'subjectId'] },
  { id: 'kuis', title: 'Kuis', singular: 'Kuis', group: 'Konten & Asesmen', icon: ClipboardCheck, entity: 'quizzes', noun: 'kuis',
    description: 'Susun kuis, tinjau soal, dan terbitkan latihan per topik.', fields: ['title', 'subjectId', 'gradeId', 'questionIds', 'durationMinutes', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'tryout', title: 'Tryout', singular: 'Tryout', group: 'Konten & Asesmen', icon: BookOpen, entity: 'exams', noun: 'tryout',
    description: 'Kelola tryout mandiri dan terjadwal beserta subtesnya.', fields: ['title', 'kind', 'questionCount', 'durationMinutes', 'premium', 'status'], filters: ['kind', 'status'] },
  { id: 'kelas-live', title: 'Kelas Live', singular: 'Sesi Live', group: 'Operasional', icon: Radio, entity: 'sessions', noun: 'sesi live',
    description: 'Jadwalkan sesi, kelola rekaman, dan tinjau kelas live.', fields: ['title', 'classId', 'date', 'time', 'durationMinutes', 'status'], filters: ['gradeId', 'subjectId', 'status'] },
  { id: 'paket', title: 'Paket Belajar', singular: 'Paket', group: 'Operasional', icon: Tags, entity: 'packages', noun: 'paket',
    description: 'Atur harga, masa berlaku, dan manfaat paket belajar.', fields: ['title', 'price', 'months', 'bonusCoins', 'benefits'] },
  { id: 'voucher', title: 'Voucher', singular: 'Voucher', group: 'Operasional', icon: Ticket, entity: 'vouchers', noun: 'voucher',
    description: 'Kelola kode promo, besaran diskon, dan status voucher.', fields: ['code', 'percent', 'active'], filters: ['active'] },
  { id: 'notifikasi', title: 'Notifikasi', singular: 'Notifikasi', group: 'Operasional', icon: Bell, entity: 'notifications', noun: 'notifikasi',
    description: 'Buat dan tinjau pesan yang tampil pada kotak masuk demo.', fields: ['title', 'body', 'createdAt', 'read'], filters: ['read'] },
  { id: 'laporan', title: 'Laporan Siswa', singular: 'Laporan Siswa', group: 'Operasional', icon: ChartNoAxesCombined, entity: 'students', noun: 'hasil siswa',
    description: 'Tinjau hasil dan progres siswa, lalu ekspor daftar terpilih ke CSV.', fields: ['name', 'gradeId', 'email', 'enrollmentCount', 'score', 'progress'], filters: ['gradeId', 'classId'] },
]

export const headings: Record<string, string> = {
  title: 'Nama', subjectId: 'Mata Pelajaran', gradeId: 'Jenjang', studentIds: 'Siswa', status: 'Status',
  description: 'Deskripsi', classCount: 'Kelas', classId: 'Kelas', questionIds: 'Jumlah Soal', name: 'Nama Siswa',
  email: 'Email', enrollmentCount: 'Kelas Terdaftar', progress: 'Progres', schedule: 'Jadwal', liveCount: 'Sesi Live',
  durationMinutes: 'Durasi', content: 'Materi', premium: 'Akses', prompt: 'Pertanyaan', topicId: 'Topik',
  answer: 'Jawaban', kind: 'Jenis', questionCount: 'Jumlah Soal', date: 'Tanggal', time: 'Waktu',
  price: 'Harga', months: 'Masa Berlaku', bonusCoins: 'Bonus Koin', benefits: 'Manfaat', code: 'Kode', percent: 'Diskon', active: 'Status',
  body: 'Pesan', createdAt: 'Dibuat', read: 'Status', score: 'Skor',
}

export function rowName(row: EditorRow): string {
  return String(row.title ?? row.name ?? row.prompt ?? row.code ?? 'Data')
}

export function relatedText(data: AdminData, row: EditorRow): string {
  return [
    data.grades.find(item => item.id === row.gradeId)?.label,
    data.subjects.find(item => item.id === row.subjectId)?.title,
    data.classes.find(item => item.id === row.classId)?.title,
    data.topics.find(item => item.id === row.topicId)?.title,
    statusLabels[row.status as Status],
  ].filter(Boolean).join(' ')
}

export function cellValue(data: AdminData, row: EditorRow, field: string): string | number {
  const value = row[field]
  switch (field) {
    case 'gradeId': return data.grades.find(item => item.id === value)?.label ?? '—'
    case 'subjectId': return data.subjects.find(item => item.id === value)?.title ?? '—'
    case 'classId': return data.classes.find(item => item.id === value)?.title ?? '—'
    case 'topicId': return data.topics.find(item => item.id === value)?.title ?? '—'
    case 'studentIds':
    case 'questionIds': return Array.isArray(value) ? value.length : 0
    case 'classCount': return data.classes.filter(item => item.subjectId === row.id).length
    case 'enrollmentCount': return data.classes.filter(item => item.studentIds.includes(String(row.id))).length
    case 'liveCount': return data.sessions.filter(item => item.classId === row.id).length
    case 'durationMinutes': return String(value) + ' menit'
    case 'months': return String(value) + ' bulan'
    case 'price': return money(Number(value))
    case 'bonusCoins': return Number(value ?? 0).toLocaleString('id-ID') + ' koin'
    case 'percent':
    case 'progress': return String(value) + '%'
    case 'score': return Number(value)
    case 'date':
    case 'createdAt': return shortDate(String(value ?? ''))
    case 'time': return timeLabel(String(value ?? ''))
    case 'answer': return String.fromCharCode(65 + Number(value))
    case 'kind': return value === 'scheduled' ? 'Terjadwal' : 'Mandiri'
    case 'benefits': return Array.isArray(value) ? value.join(', ') : '—'
    case 'content': return [row.module && 'Modul', (row.video || row.videoUpload) && 'Video', row.documentUpload && 'Dokumen'].filter(Boolean).join(' · ') || '—'
    default: return typeof value === 'number' ? value : String(value || '—')
  }
}

export interface Choice { value: string; label: string; detail?: string }
export function choices(data: AdminData, field: string): Choice[] {
  switch (field) {
    case 'gradeId': return data.grades.map(row => ({ value: row.id, label: row.label }))
    case 'subjectId': return data.subjects.map(row => ({ value: row.id, label: row.title }))
    case 'classId': return data.classes.map(row => ({ value: row.id, label: row.title }))
    case 'topicId': return data.topics.map(row => ({
      value: row.id, label: row.title, detail: data.classes.find(item => item.id === row.classId)?.title,
    }))
    case 'studentIds': return data.students.map(row => ({ value: row.id, label: row.name, detail: row.email }))
    case 'status': return Object.entries(statusLabels).map(([value, label]) => ({ value, label }))
    case 'kind': return [{ value: 'instant', label: 'Mandiri' }, { value: 'scheduled', label: 'Terjadwal' }]
    case 'active': return [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }]
    case 'read': return [{ value: 'false', label: 'Belum dibaca' }, { value: 'true', label: 'Dibaca' }]
    default: return []
  }
}

