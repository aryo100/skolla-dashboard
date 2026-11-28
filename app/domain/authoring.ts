import { sections } from './sections'
import type { Section } from './sections'
import type { Entity } from './types'

export type EntitySection = Section & { entity: Entity }

export function entitySection(id: unknown): EntitySection | undefined {
  return sections.find((section): section is EntitySection => section.id === id && !!section.entity)
}

export function authoringSection(id: unknown, mode: 'create' | 'edit') {
  const section = entitySection(id)
  if (section?.id === 'laporan' || (mode === 'create' && section?.id === 'jadwal')) return undefined
  return section
}

export function listQuery(query: Readonly<Record<string, unknown>>, filters: readonly string[] = []) {
  const result: Record<string, string> = {}
  for (const field of ['cari', 'halaman', 'baris', ...filters]) {
    const value = query[field]
    if (typeof value === 'string' && value !== '') result[field] = value
  }
  return result
}
