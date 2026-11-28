<script setup lang="ts">
import { AlertCircle, ArrowLeft, Plus, Save, Trash2 } from 'lucide-vue-next'
import { computed, nextTick, reactive, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { VAutocomplete, VSelect } from 'vuetify/components'
import { clone } from '~/domain/admin'
import { defaults, editorFields } from '~/domain/forms'
import { choices, isPublishable, rowName, statusLabels } from '~/domain/sections'
import type { AssetKind, EditorRow, Entity, Status, Subtest, UploadMeta } from '~/domain/types'

const props = defineProps<{ entity: Entity; sectionId: string; singular: string; row?: EditorRow; scheduleOnly?: boolean; returnTo: RouteLocationRaw }>()
const emit = defineEmits<{ saved: [message: string] }>()
const staff = useDashboard()
const draft = reactive<EditorRow>(clone(props.row ?? defaults[props.entity]))
const pending: Partial<Record<AssetKind, File | null>> = {}
const error = ref('')
const errorCallout = ref<HTMLElement>()
const saving = ref(false)
const fields = computed(() => editorFields(props.entity, props.sectionId, !!props.scheduleOnly)
  .filter(field => !['startsAt', 'endsAt'].includes(field.key) || draft.kind === 'scheduled'))
const title = props.scheduleOnly ? 'Edit Jadwal' : props.row ? 'Edit ' + props.singular : 'Tambah ' + props.singular
const subtests = computed(() => (draft.subtests as Subtest[] | undefined) ?? [])
const openSubtests = ref(subtests.value.slice(0, 1).map(item => item.id))
const rosterQuery = ref('')
const roster = computed(() => choices(staff.data, 'studentIds').filter(row =>
  (row.label + ' ' + row.detail).toLocaleLowerCase('id').includes(rosterQuery.value.trim().toLocaleLowerCase('id'))))
const value = (key: string) => String(draft[key] ?? '')
const array = (key: string) => Array.isArray(draft[key]) ? draft[key] as string[] : []
const questions = computed(() => staff.data.questions.filter(row => row.topicId === draft.topicId))
const numericValue = (raw: string | null) => raw === '' || raw === null ? NaN : Number(raw)
function updateField(key: string, raw: string | null, kind?: string) {
  if (key === 'topicId' && props.entity === 'quizzes' && draft[key] !== raw) draft.questionIds = []
  draft[key] = kind === 'number' ? numericValue(raw) : raw ?? ''
}
function editorChoices(key: string) {
  return choices(staff.data, key).map(item => ({
    title: item.label + (item.detail ? ' · ' + item.detail : ''),
    value: item.value,
  }))
}
function inputLabel(key: string, kind?: string) {
  const current = value(key)
  if (kind === 'number' && Number.isNaN(draft[key])) return ''
  if (kind === 'datetime-local') return current.slice(0, 16)
  if (kind === 'time') return current.replace(/^(\d{2})\.(\d{2}) WIB$/, '$1:$2')
  return current
}
function setAnswer(index: number, value: string | null) {
  const options = [...array('options')]
  options[index] = value ?? ''
  draft.options = options
}
function toggleRoster(id: string) {
  const checked = array('studentIds')
  draft.studentIds = checked.includes(id) ? checked.filter(value => value !== id) : [...checked, id]
}
function addSubtest() {
  const id = crypto.randomUUID()
  subtests.value.push({ id, title: '', durationMinutes: 5, questionIds: [] })
  openSubtests.value.push(id)
}
function meta(kind: AssetKind) { return draft[kind + 'Upload'] as UploadMeta | undefined }
function setFile(kind: AssetKind, file: File | null) {
  pending[kind] = file
  draft[kind + 'Upload'] = file ? { name: file.name, size: file.size, type: file.type } : undefined
  if (kind === 'video' && file) draft.video = ''
}
async function save() {
  if (saving.value) return
  error.value = ''
  const result = staff.save(props.entity, draft)
  if (!result.ok) {
    error.value = result.error
    await nextTick()
    errorCallout.value?.focus()
    return
  }
  saving.value = true
  for (const kind of ['video', 'document'] as const) {
    const file = pending[kind]
    if (file) staff.rememberFile(result.id, kind, file)
    else if (file === null) staff.clearFile(result.id, kind)
  }
  emit('saved', props.row ? 'Perubahan berhasil disimpan.' : props.singular + ' berhasil ditambahkan.')
}
</script>

<template>
  <div class="editor-page">
    <header class="page-heading">
      <div>
        <h1>{{ title }}</h1>
        <p v-if="row">{{ rowName(row) }}</p>
      </div>
      <div class="page-actions">
        <NuxtLink class="btn" :to="returnTo"><ArrowLeft :size="17" /> Kembali</NuxtLink>
        <VBtn class="btn primary" type="submit" :disabled="saving" form="entity-editor" aria-label="Simpan perubahan"><Save :size="17" /> Simpan</VBtn>
      </div>
    </header>
    <VCard tag="section" class="panel editor-panel">
      <VForm id="entity-editor" class="editor-form" :novalidate="false" @submit.prevent="save">
        <div class="editor-fields">
          <div v-if="error" ref="errorCallout" class="error-callout" role="alert" tabindex="-1"><AlertCircle :size="17" /> {{ error }}</div>
          <div v-if="isPublishable(entity) && !scheduleOnly" class="editor-status">
            <span>Status saat disimpan</span><StatusChip :label="statusLabels[(draft.status || 'draft') as Status]" :tone="String(draft.status || 'draft')" />
          </div>
          <div v-for="field in fields" :key="field.key" class="field">
            <VCheckbox v-if="field.kind === 'checkbox'" class="toggle-row" :label="field.label"
              :model-value="draft[field.key] === true" @update:model-value="draft[field.key] = $event === true" />
            <template v-else>
              <label class="field-label" :for="'field-' + field.key">{{ field.label }}<span v-if="field.required" aria-hidden="true"> *</span></label>
              <component :is="field.key === 'topicId' ? VAutocomplete : VSelect" v-if="field.kind === 'select'"
                :id="'field-' + field.key" :model-value="value(field.key) || null" :items="editorChoices(field.key)"
                :placeholder="'Pilih ' + field.label.toLocaleLowerCase('id')" :required="field.required && field.key !== 'topicId'"
                :aria-required="field.required || undefined"
                class="staff-input" @update:model-value="updateField(field.key, $event)" />
              <VTextarea v-else-if="field.kind === 'textarea' || field.kind === 'lines'" :id="'field-' + field.key"
                :model-value="field.kind === 'lines' ? array(field.key).join('\n') : value(field.key)" :rows="field.key === 'module' ? 8 : 3"
                :required="field.required" :placeholder="field.placeholder" class="staff-input"
                @update:model-value="field.kind === 'lines' ? draft[field.key] = ($event ?? '').split('\n') : updateField(field.key, $event)" />
              <MediaField v-else-if="field.kind === 'video' || field.kind === 'document'"
                :kind="field.kind" :meta="meta(field.kind)" :stored-url="staff.fileUrl(value('id'), field.kind)" :video="field.kind === 'video' ? value('video') : undefined"
                @change="setFile(field.kind, $event)" @video="draft.video = $event" />
              <div v-else-if="field.kind === 'roster'" class="question-picker">
                <div class="picker-heading"><strong>{{ array(field.key).length }} siswa terdaftar</strong></div>
                <VTextField v-model="rosterQuery" class="staff-input" aria-label="Cari siswa untuk kelas" placeholder="Cari siswa" />
                <div class="picker-results">
                  <VCheckbox v-for="item in roster" :key="item.value" class="picker-row"
                    :model-value="array(field.key).includes(item.value)" @update:model-value="toggleRoster(item.value)">
                    <template #label><span><strong>{{ item.label }}</strong><small>{{ item.detail }}</small></span></template>
                  </VCheckbox>
                  <p v-if="!roster.length" class="picker-empty">Siswa tidak ditemukan.</p>
                </div>
              </div>
              <VRadioGroup v-else-if="field.kind === 'answers'" v-model="draft.answer" name="correct-answer" class="answer-fields" aria-label="Pilihan jawaban">
                <p class="field-hint">Pilih satu opsi sebagai jawaban benar.</p>
                <div v-for="index in 4" :key="index" class="answer-input">
                  <VRadio :aria-label="'Jawaban benar ' + String.fromCharCode(64 + index)" :value="index - 1" />
                  <label :for="'option-' + index">{{ String.fromCharCode(64 + index) }}</label>
                  <VTextField :id="'option-' + index" :aria-label="'Pilihan ' + String.fromCharCode(64 + index)"
                    :model-value="array('options')[index - 1]" class="staff-input" required @update:model-value="setAnswer(index - 1, $event)" />
                </div>
              </VRadioGroup>
              <QuestionPicker v-else-if="field.kind === 'questions'" :key="value('topicId')" :rows="questions" :model-value="array('questionIds')" @update:model-value="draft.questionIds = $event" />
              <div v-else-if="field.kind === 'subtests'" class="subtest-list">
                <VExpansionPanels v-if="subtests.length" v-model="openSubtests" multiple variant="accordion" class="subtest-panels">
                  <VExpansionPanel v-for="(item, index) in subtests" :key="item.id" :value="item.id" elevation="0" class="subtest">
                    <VExpansionPanelTitle class="subtest-title">
                      <strong>{{ item.title || 'Subtes baru' }}</strong><span>{{ item.questionIds.length }} soal · {{ item.durationMinutes || 0 }} menit</span>
                    </VExpansionPanelTitle>
                    <VExpansionPanelText eager>
                      <div class="subtest-fields">
                        <label :for="'subtest-name-' + index">Judul subtes</label>
                        <VTextField :id="'subtest-name-' + index" v-model="item.title" class="staff-input" aria-required="true" />
                        <label :for="'subtest-duration-' + index">Durasi (menit)</label>
                        <VTextField :id="'subtest-duration-' + index" :model-value="Number.isNaN(item.durationMinutes) ? '' : String(item.durationMinutes)"
                          class="staff-input" type="number" aria-required="true" @update:model-value="item.durationMinutes = numericValue($event)" />
                        <QuestionPicker :rows="staff.data.questions" v-model="item.questionIds" />
                        <VBtn type="button" class="btn btn-sm text-danger" @click="subtests.splice(index, 1)"><Trash2 :size="15" /> Hapus Subtes</VBtn>
                      </div>
                    </VExpansionPanelText>
                  </VExpansionPanel>
                </VExpansionPanels>
                <p v-else class="field-hint">Tambahkan subtes dan pilih soal dari bank soal.</p>
                <VBtn type="button" class="btn btn-sm" @click="addSubtest"><Plus :size="16" /> Tambah Subtes</VBtn>
              </div>
              <VTextField v-else :id="'field-' + field.key" :type="field.kind || 'text'" :model-value="inputLabel(field.key, field.kind)"
                :min="field.min" :max="field.max" :step="field.key === 'score' || field.key === 'progress' ? 'any' : undefined"
                :placeholder="field.placeholder" :required="field.required"
                class="staff-input" :class="{ 'color-input': field.kind === 'color' }" @update:model-value="updateField(field.key, $event, field.kind)" />
              <small v-if="field.hint" class="field-hint">{{ field.hint }}</small>
            </template>
          </div>
        </div>
        <footer class="editor-footer">
          <div class="footer-buttons">
            <NuxtLink class="btn" :to="returnTo">Batal</NuxtLink>
            <VBtn class="btn primary" type="submit" :disabled="saving"><Save :size="17" /> Simpan</VBtn>
          </div>
        </footer>
      </VForm>
    </VCard>
  </div>
</template>
