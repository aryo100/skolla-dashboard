<script setup lang="ts">
import {
  AlertCircle, Archive, ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Download, Eye,
  FileSearch, Filter, MoreHorizontal, Pencil, Plus, Search, Send, Trash2, X,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { filterRows, toCsv } from '~/domain/admin'
import { authoringSection, listQuery } from '~/domain/authoring'
import { cellValue, choices, headings, initials, isPublishable, relatedText, rowName, statusLabels } from '~/domain/sections'
import type { Section } from '~/domain/sections'
import { gradeMetrics, scoreDistribution } from '~/domain/analytics'
import type { Student } from '~/domain/types'
import type { EditorRow, Entity, MutationResult, Status } from '~/domain/types'

const props = defineProps<{ section: Section; entity: Entity; hideHeading?: boolean }>()
const staff = useDashboard()
const route = useRoute()
const router = useRouter()
const initialQuery = listQuery(route.query, props.section.filters)
const query = ref(initialQuery.cari ?? '')
const blankFilters = () => Object.fromEntries((props.section.filters ?? []).map(field => [field, '']))
const filters = ref<Record<string, string>>(Object.fromEntries(
  (props.section.filters ?? []).map(field => [field, initialQuery[field] ?? '']),
))
const page = ref(1)
const savedSize = Number(initialQuery.baris)
const size = ref([10, 20, 50].includes(savedSize) ? savedSize : 10)
const showFilters = ref(true)
const error = ref('')
const savedNotice = useState<{ sectionId: string; message: string } | null>('editor-notice', () => null)
const notice = ref(savedNotice.value?.sectionId === props.section.id ? savedNotice.value.message : '')
if (notice.value) savedNotice.value = null
const previewId = ref('')
const menuId = ref('')
const confirm = ref<{ row: EditorRow; type: 'archive' | 'delete' }>()
const scheduleOnly = props.section.id === 'jadwal'
const reporting = props.section.id === 'laporan'
const notifications = props.entity === 'notifications'
const data = computed(() => staff.data[props.entity] as unknown as EditorRow[])
const fields = computed(() => props.section.fields ?? [])
const titleField = computed(() => fields.value[0])
const canAdd = !!authoringSection(props.section.id, 'create')
const canEdit = !!authoringSection(props.section.id, 'edit')
const filtered = computed(() => {
  const { classId, ...active } = filters.value
  const rows = reporting && classId
    ? data.value.filter(row => staff.data.classes.find(item => item.id === classId)?.studentIds.includes(String(row.id)))
    : data.value
  const matches = filterRows(rows, query.value, { ...active, ...(!reporting && classId ? { classId } : {}) }, row => relatedText(staff.data, row))
  return matches.reverse()
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / size.value)))
const savedPage = Number(initialQuery.halaman)
if (Number.isInteger(savedPage)) page.value = Math.max(1, Math.min(savedPage, pages.value))
const visible = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const filtersCount = computed(() => Object.values(filters.value).filter(Boolean).length)
const filterNames: Record<string, string> = { gradeId: 'jenjang', subjectId: 'pelajaran', kind: 'jenis', classId: 'kelas' }
const filterOptions = computed(() => Object.fromEntries((props.section.filters ?? []).map(field => [field, [
  { title: 'Semua ' + (filterNames[field] ?? 'status'), value: '' },
  ...choices(staff.data, field).map(item => ({ title: item.label, value: item.value })),
]])))
const preview = computed(() => data.value.find(row => row.id === previewId.value))
const reportScore = computed(() => average('score'))
const reportProgress = computed(() => average('progress'))
const reportGrouping = ref('student')
const reportMetrics = computed(() => reportGrouping.value === 'student'
  ? filtered.value.map(row => ({ label: String(row.name), values: [Number(row.score), Number(row.progress)] }))
  : gradeMetrics(staff.data, filtered.value as unknown as Student[]).filter(row => row.students > 0).map(row => ({ label: row.label, values: [row.score, row.progress] })))
const reportDistribution = computed(() => scoreDistribution(filtered.value as unknown as Student[]))
watch(() => route.query.cari, value => { query.value = typeof value === 'string' ? value : '' })
watch([query, filters, size], () => { page.value = 1; closeMenu() }, { deep: true })
watch(pages, count => { page.value = Math.min(page.value, count) })

function average(key: string) {
  return filtered.value.length ? Math.round(filtered.value.reduce((sum, row) => sum + Number(row[key]), 0) / filtered.value.length) : 0
}
function closeMenu() { menuId.value = '' }
function updateMenu(id: string, open: boolean) {
  if (open) menuId.value = id
  else if (menuId.value === id) closeMenu()
}
function showPreview(row: EditorRow) {
  closeMenu()
  previewId.value = String(row.id)
}
async function openEditor(row?: EditorRow) {
  closeMenu()
  previewId.value = ''
  const context = listQuery({
    ...filters.value,
    cari: query.value,
    halaman: page.value > 1 ? String(page.value) : '',
    baris: size.value !== 10 ? String(size.value) : '',
  }, props.section.filters)
  const path = '/' + props.section.id
  await router.replace({ path, query: context })
  await navigateTo({ path: row ? path + '/' + encodeURIComponent(String(row.id)) + '/edit' : path + '/baru', query: context })
}
function outcome(result: MutationResult, message: string) {
  error.value = result.ok ? '' : result.error
  notice.value = result.ok ? message : ''
  if (!result.ok) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function ask(row: EditorRow, type: 'archive' | 'delete') {
  closeMenu()
  confirm.value = { row, type }
}
function publish(row: EditorRow, status: Status) {
  closeMenu()
  if (!isPublishable(props.entity)) return
  outcome(staff.publish(props.entity, String(row.id), status), status === 'published' ? 'Data berhasil diterbitkan.' : 'Data berhasil diarsipkan.')
}
function confirmAction() {
  if (!confirm.value) return
  const { row, type } = confirm.value
  confirm.value = undefined
  if (type === 'archive') publish(row, 'archived')
  else outcome(staff.remove(props.entity, String(row.id)), 'Data berhasil dihapus.')
}
function duplicate(row: EditorRow) {
  closeMenu()
  if (props.entity !== 'quizzes' && props.entity !== 'exams') return
  const result = staff.duplicate(props.entity, String(row.id))
  outcome(result, 'Salinan draf berhasil dibuat.')
  if (result.ok) { query.value = ''; filters.value = blankFilters(); page.value = 1 }
}
function markAll() {
  staff.markAllRead()
  notice.value = 'Semua notifikasi ditandai dibaca.'
  error.value = ''
}
function exportCsv() {
  const columns = ['name', 'email', 'gradeId', 'enrollmentCount', 'score', 'progress']
  const content = toCsv([columns.map(name => headings[name] ?? name),
    ...filtered.value.map(row => columns.map(name => cellValue(staff.data, row, name)))])
  const objectUrl = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = 'laporan-siswa-skolla.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
function badge(row: EditorRow, field: string): { label: string; tone: string } | undefined {
  const value = row[field]
  if (field === 'status') return { tone: String(value), label: statusLabels[value as Status] ?? String(value) }
  if (field === 'active') return { tone: value ? 'published' : 'archived', label: value ? 'Aktif' : 'Nonaktif' }
  if (field === 'read') return { tone: value ? 'archived' : 'blue', label: value ? 'Dibaca' : 'Belum dibaca' }
  if (field === 'premium') return { tone: value ? 'purple' : 'neutral', label: value ? 'Premium' : 'Gratis' }
}
function subjectColor(row: EditorRow) {
  return String(row.color ?? staff.data.subjects.find(item => item.id === row.subjectId)?.color ?? '#248bb2')
}
</script>

<template>
  <div v-if="!hideHeading" class="page-heading">
    <div><h1>{{ section.title }}</h1><p>{{ section.description }}</p></div>
    <div class="page-actions">
      <VBtn v-if="reporting" class="btn primary" :disabled="!filtered.length" @click="exportCsv"><Download :size="18" /> Ekspor CSV</VBtn>
      <NuxtLink v-if="scheduleOnly" to="/kelas-live" class="btn primary"><ArrowRight :size="18" /> Lihat Kelas Live</NuxtLink>
      <VBtn v-if="notifications && staff.unread" class="btn" @click="markAll"><Check :size="17" /> Tandai Semua Dibaca</VBtn>
      <VBtn v-if="canAdd" class="btn primary" @click="openEditor()"><Plus :size="19" /> Tambah {{ section.singular }}</VBtn>
    </div>
  </div>

  <p v-if="error" class="error-callout page-callout" role="alert"><AlertCircle :size="18" /> {{ error }} <VBtn icon variant="text" class="icon-btn" aria-label="Tutup kesalahan" @click="error = ''"><X :size="16" /></VBtn></p>
  <p v-if="notice" class="success-callout" role="status"><Check :size="18" /> {{ notice }} <VBtn icon variant="text" class="icon-btn" aria-label="Tutup pesan" @click="notice = ''"><X :size="16" /></VBtn></p>

  <div v-if="reporting" class="report-stats">
    <div class="panel report-card"><small>Jumlah Siswa</small><strong>{{ filtered.length }}</strong></div>
    <div class="panel report-card"><small>Rata-rata Skor</small><strong>{{ reportScore }}</strong></div>
    <div class="panel report-card"><small>Rata-rata Progres</small><strong>{{ reportProgress }}%</strong></div>
  </div>

  <div v-if="reporting" class="analytics-grid report-charts">
    <StatsBarChart :title="reportGrouping === 'student' ? 'Skor & Progres Siswa' : 'Skor & Progres per Jenjang'" description="Hasil belajar siswa yang sesuai dengan filter laporan."
      :rows="reportMetrics" :series="[{ label: 'Skor (0–100)', color: 'var(--cyan)' }, { label: 'Progres (%)', color: 'var(--purple-ink)' }]" :max="100">
      <VSelect v-model="reportGrouping" :items="[{ title: 'Per siswa', value: 'student' }, { title: 'Rata-rata per jenjang', value: 'grade' }]" aria-label="Kelompok grafik laporan" class="staff-input chart-metric" />
    </StatsBarChart>
    <StatsDonutChart title="Sebaran Hasil Belajar" description="Kelompok siswa berdasarkan skor saat ini." :items="reportDistribution" unit="siswa" />
  </div>
  <VCard tag="section" class="panel list-panel">
    <div class="panel-heading list-heading">
      <div><h2>{{ reporting ? 'Hasil Belajar' : 'Daftar ' + section.singular }}</h2>
        <p>{{ data.length.toLocaleString('id-ID') }} {{ section.noun }}{{ notifications ? ' · ' + staff.unread + ' belum dibaca' : ' tersimpan' }}</p>
      </div>
      <span class="stat-icon blue"><component :is="section.icon" :size="21" /></span>
    </div>
    <div class="table-tools">
      <VTextField v-model="query" :aria-label="'Cari ' + section.noun" :placeholder="'Cari ' + section.noun + '...'" class="table-search staff-input">
        <template #prepend-inner><Search :size="18" /></template>
        <template v-if="query" #append-inner>
          <VBtn icon variant="text" type="button" class="icon-btn" aria-label="Bersihkan pencarian" @click="query = ''"><X :size="16" /></VBtn>
        </template>
      </VTextField>
      <VBtn v-if="section.filters?.length" class="btn filter-toggle" :aria-expanded="showFilters" @click="showFilters = !showFilters">
        <Filter :size="17" /> Filter<span v-if="filtersCount" class="filter-count">{{ filtersCount }}</span>
      </VBtn>
      <div v-if="showFilters && section.filters?.length" class="filter-group">
        <VSelect v-for="field in section.filters" :key="field" v-model="filters[field]"
          :items="filterOptions[field]" :aria-label="'Filter ' + (headings[field] || field)" class="staff-input filter-select" />
        <VBtn v-if="filtersCount" class="btn btn-sm" @click="filters = blankFilters()">Reset Filter</VBtn>
      </div>
    </div>
    <VTable v-if="visible.length" density="compact" class="data-table">
        <thead><tr><th v-for="field in fields" :key="field" scope="col">{{ headings[field] || field }}</th><th class="action-col" scope="col">Aksi</th></tr></thead>
        <tbody>
          <tr v-for="row in visible" :key="String(row.id)">
            <td v-for="field in fields" :key="field" :class="{ 'main-cell': field === titleField }">
              <VBtn v-if="field === titleField" variant="text" class="cell-title row-title" @click="showPreview(row)">
                <span v-if="field === 'name'" class="avatar student-avatar">{{ initials(String(row.name)) }}</span>
                <span v-else-if="['classes', 'subjects', 'topics', 'sessions', 'notifications'].includes(entity)" class="subject-swatch" :style="{ '--subject': subjectColor(row) }"><component :is="section.icon" :size="17" /></span>
                <span><strong>{{ cellValue(staff.data, row, field) }}</strong><small v-if="entity === 'quizzes' || entity === 'classes'">{{ cellValue(staff.data, row, 'gradeId') }}</small></span>
              </VBtn>
              <StatusChip v-else-if="badge(row, field)" v-bind="badge(row, field)!" />
              <div v-else-if="field === 'progress'" class="table-progress">
                <VProgressLinear :model-value="Number(row.progress)" color="primary" height="6" rounded aria-label="Progres" />
                <strong>{{ cellValue(staff.data, row, field) }}</strong>
              </div>
              <span v-else-if="field === 'score'" class="score-cell">{{ cellValue(staff.data, row, field) }}</span>
              <span v-else class="cell-value">{{ cellValue(staff.data, row, field) }}</span>
            </td>
            <td class="action-col">
              <VMenu :model-value="menuId === String(row.id)" location="bottom end" :offset="6" :max-height="320" :min-width="184"
                content-class="staff-menu" @update:model-value="updateMenu(String(row.id), $event)">
                <template #activator="{ props: activator }">
                  <VBtn v-bind="activator" icon variant="text" class="icon-btn action-btn" :aria-label="'Aksi untuk ' + rowName(row)"><MoreHorizontal :size="20" /></VBtn>
                </template>
                <VList density="compact" role="menu">
                  <VListItem role="menuitem" title="Pratinjau" @click="showPreview(row)"><template #prepend><Eye :size="17" /></template></VListItem>
                  <VListItem v-if="canEdit" role="menuitem" :title="scheduleOnly ? 'Edit Jadwal' : 'Edit'" @click="openEditor(row)"><template #prepend><Pencil :size="17" /></template></VListItem>
                  <VListItem v-if="!scheduleOnly && isPublishable(entity) && row.status !== 'published'" role="menuitem" title="Terbitkan" @click="publish(row, 'published')"><template #prepend><Send :size="17" /></template></VListItem>
                  <VListItem v-if="entity === 'quizzes' || entity === 'exams'" role="menuitem" title="Duplikat" @click="duplicate(row)"><template #prepend><Copy :size="17" /></template></VListItem>
                  <VListItem v-if="!scheduleOnly && isPublishable(entity) && row.status !== 'archived'" role="menuitem" title="Arsipkan" @click="ask(row, 'archive')"><template #prepend><Archive :size="17" /></template></VListItem>
                  <VListItem v-if="notifications && !row.read" role="menuitem" title="Tandai Dibaca" @click="staff.markRead(String(row.id))"><template #prepend><Check :size="17" /></template></VListItem>
                  <VListItem v-if="!scheduleOnly && !reporting" role="menuitem" title="Hapus" class="text-danger" @click="ask(row, 'delete')"><template #prepend><Trash2 :size="17" /></template></VListItem>
                </VList>
              </VMenu>
            </td>
          </tr>
        </tbody>
    </VTable>
    <div v-else class="empty-state">
      <span class="stat-icon blue"><FileSearch :size="25" /></span>
      <h3>{{ data.length ? 'Data tidak ditemukan' : 'Belum ada ' + section.noun }}</h3>
      <p>{{ data.length ? 'Coba kata kunci lain atau bersihkan filter.' : 'Data yang ditambahkan akan muncul di sini.' }}</p>
      <VBtn v-if="query || filtersCount" class="btn" @click="query = ''; filters = blankFilters()">Bersihkan Pencarian</VBtn>
      <VBtn v-else-if="canAdd" class="btn primary" @click="openEditor()"><Plus :size="17" /> Tambah {{ section.singular }}</VBtn>
    </div>
    <div class="pagination">
      <span>Menampilkan {{ filtered.length ? (page - 1) * size + 1 : 0 }}–{{ Math.min(page * size, filtered.length) }} dari {{ filtered.length }} data</span>
      <div class="pagination-actions">
        <label for="page-size">Baris</label>
        <VSelect id="page-size" v-model="size" :items="[10, 20, 50]" aria-label="Baris per halaman" class="staff-input page-size" />
        <VBtn icon variant="text" class="icon-btn pagination-btn" :disabled="page <= 1" aria-label="Halaman sebelumnya" @click="page--"><ChevronLeft :size="18" /></VBtn>
        <span class="page-number">{{ page }} / {{ pages }}</span>
        <VBtn icon variant="text" class="icon-btn pagination-btn" :disabled="page >= pages" aria-label="Halaman berikutnya" @click="page++"><ChevronRight :size="18" /></VBtn>
      </div>
    </div>
  </VCard>

  <EntityPreview v-if="preview" :row="preview" :entity="entity" :singular="section.singular" :edit-label="canEdit ? (scheduleOnly ? 'Edit Jadwal' : 'Edit ' + section.singular) : undefined" @close="previewId = ''"
    @edit="openEditor(preview)" @read="staff.markRead(previewId)" />
  <OverlayPanel v-if="confirm" :title="confirm.type === 'archive' ? 'Arsipkan ' + section.singular + '?' : 'Hapus ' + section.singular + '?'" compact @close="confirm = undefined">
    <div class="drawer-body"><p><strong>{{ rowName(confirm.row) }}</strong> {{ confirm.type === 'archive' ? 'akan dipindahkan ke arsip dan dapat diterbitkan kembali.' : 'akan dihapus secara permanen dari data demo di tab ini.' }}</p></div>
    <footer class="drawer-footer">
      <VBtn class="btn" @click="confirm = undefined">Batal</VBtn>
      <VBtn class="btn danger" @click="confirmAction">{{ confirm.type === 'archive' ? 'Arsipkan' : 'Hapus' }}</VBtn>
    </footer>
  </OverlayPanel>
</template>
