<script setup lang="ts">
import { ArrowLeft, FileSearch } from 'lucide-vue-next'
import { authoringSection, entitySection, listQuery } from '~/domain/authoring'
import type { EditorRow } from '~/domain/types'

const props = defineProps<{ mode: 'create' | 'edit' }>()
const route = useRoute()
const staff = useDashboard()
const notice = useState<{ sectionId: string; message: string } | null>('editor-notice', () => null)
const section = entitySection(route.params.section)
const editor = authoringSection(route.params.section, props.mode)
const returnTo = { path: section ? '/' + section.id : '/', query: { ...listQuery(route.query, section?.filters), ...(section?.id === 'jadwal' ? { tampilan: 'rutin' } : {}) } }
const row = editor && props.mode === 'edit'
  ? (staff.data[editor.entity] as unknown as EditorRow[]).find(item => item.id === route.params.id)
  : undefined

if (section && !editor) await navigateTo(returnTo, { replace: true })

async function onSaved(message: string) {
  if (!editor) return
  notice.value = { sectionId: editor.id, message }
  await navigateTo(returnTo, { replace: true })
}
</script>

<template>
  <EntityEditor v-if="editor && (mode === 'create' || row)" :entity="editor.entity"
    :section-id="editor.id" :singular="editor.singular" :row="row" :schedule-only="editor.id === 'jadwal'"
    :return-to="returnTo" @saved="onSaved" />
  <VCard v-else-if="editor || !section" tag="section" class="panel editor-panel empty-state">
    <span class="stat-icon blue"><FileSearch :size="25" /></span>
    <h1>{{ editor ? 'Data tidak ditemukan' : 'Halaman tidak ditemukan' }}</h1>
    <p>{{ editor ? 'Data ini mungkin sudah dihapus atau belum tersedia di tab ini.' : 'Bagian ini tidak tersedia di dashboard.' }}</p>
    <NuxtLink class="btn" :to="returnTo"><ArrowLeft :size="17" /> Kembali ke {{ section?.title ?? 'Dashboard' }}</NuxtLink>
  </VCard>
</template>
