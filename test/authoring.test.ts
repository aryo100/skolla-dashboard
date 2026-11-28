import { describe, expect, it } from 'vitest'
import { authoringSection, listQuery } from '../app/domain/authoring'

describe('dashboard authoring routes', () => {
  it('allows normal entity authoring and limits schedule edits to existing classes', () => {
    expect(authoringSection('kelas', 'create')?.entity).toBe('classes')
    expect(authoringSection('jadwal', 'edit')?.entity).toBe('classes')
    expect(authoringSection('jadwal', 'create')).toBeUndefined()
  })

  it('guards read-only reports and unknown sections', () => {
    expect(authoringSection('laporan', 'create')).toBeUndefined()
    expect(authoringSection('laporan', 'edit')).toBeUndefined()
    expect(authoringSection('unknown', 'edit')).toBeUndefined()
  })

  it('retains list context while discarding unrelated and repeated parameters', () => {
    expect(listQuery({
      cari: 'Matematika', gradeId: '12', status: ['draft', 'published'],
      halaman: '2', baris: '20', lanjut: '//external.example', classId: 'ignored',
    }, ['gradeId', 'status'])).toEqual({
      cari: 'Matematika', gradeId: '12', halaman: '2', baris: '20',
    })
  })
})
