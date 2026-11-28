import seed from '../data/seed.json'

export type Status = 'draft' | 'published' | 'archived'
export type AssetKind = 'video' | 'document'
export interface UploadMeta { name: string; size: number; type: string }
export interface Grade { id: string; label: string; group: string }
export interface Subject { id: string; title: string; color: string; icon: string; description: string }
export interface ClassRow {
  id: string; title: string; gradeId: string; subjectId: string; description: string
  status: Status; studentIds: string[]; schedule: string
}
export interface Topic {
  id: string; title: string; classId: string; gradeId: string; subjectId: string
  description: string; module: string; video: string; videoUpload?: UploadMeta; documentUpload?: UploadMeta
  durationMinutes: number; premium: boolean; status: Status; questionIds: string[]
}
export interface Question {
  id: string; topicId: string; gradeId: string; subjectId: string; prompt: string
  options: string[]; answer: number; explanation: string
}
export interface Quiz {
  id: string; topicId: string; gradeId: string; subjectId: string; title: string
  description: string; durationMinutes: number; questionIds: string[]; status: Status
}
export interface Subtest { id: string; title: string; durationMinutes: number; questionIds: string[] }
export interface Exam {
  id: string; title: string; description: string; kind: 'instant' | 'scheduled'; premium: boolean
  subtests: Subtest[]; questionCount: number; durationMinutes: number; status: Status
  startsAt?: string; endsAt?: string
}
export interface LiveSession {
  id: string; title: string; classId: string; subjectId: string; gradeId?: string
  date: string; time: string; durationMinutes: number; video: string; videoUpload?: UploadMeta
  status: Status; description: string
}
export interface Student { id: string; name: string; gradeId: string; email: string; score: number; progress: number }
export interface PackageRow { id: string; title: string; price: number; months: number; bonusCoins: number; description: string; benefits: string[] }
export interface Voucher { id: string; code: string; percent: number; active: boolean }
export interface Notification { id: string; title: string; body: string; read: boolean; createdAt?: string }
export interface AdminRows {
  subjects: Subject; classes: ClassRow; topics: Topic; questions: Question; quizzes: Quiz; exams: Exam
  sessions: LiveSession; students: Student; packages: PackageRow; vouchers: Voucher; notifications: Notification
}
export type Entity = keyof AdminRows
export type PublishedEntity = 'classes' | 'topics' | 'quizzes' | 'exams' | 'sessions'
export type AdminRow = AdminRows[Entity]
export type EditorRow = Record<string, unknown>
export type AdminData = { [Key in Entity]: AdminRows[Key][] } & {
  version: number; grades: Grade[]; universities: typeof seed.universities
}
export type MutationResult = { ok: true; id: string } | { ok: false; error: string }

