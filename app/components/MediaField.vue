<script setup lang="ts">
import { FileUp, Trash2 } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref } from 'vue'
import type { AssetKind, UploadMeta } from '~/domain/types'
const props = defineProps<{ kind: AssetKind; meta?: UploadMeta; storedUrl?: string; video?: string }>()
const emit = defineEmits<{ change: [file: File | null]; video: [value: string] }>()
const local = ref<File | null>(null)
const preview = ref('')
const error = ref('')
const defaultVideo = computed(() => props.kind === 'video' ? props.video : undefined)
const inputLabel = computed(() => props.kind === 'video' ? 'Pilih berkas video' : 'Pilih berkas dokumen')
const videos = [
  { label: 'Pilih video bawaan atau unggah berkas', value: '' },
  { label: 'Matematika', value: '/media/lesson-math.mp4' },
  { label: 'Bahasa Indonesia', value: '/media/lesson-indo.mp4' },
  { label: 'Bahasa Inggris', value: '/media/lesson-english.mp4' },
  { label: 'Sains', value: '/media/lesson-science.mp4' },
  { label: 'Video demo kelas live', value: '/media/lesson-demo.mp4' },
]
function revoke() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  local.value = null
}
function selectFile(selection: File | File[] | null | undefined) {
  const file = Array.isArray(selection) ? selection[0] : selection
  if (!file) {
    if (local.value) remove()
    return
  }
  const accepted = props.kind === 'video'
    ? /\.(mp4|webm)$/i.test(file.name) && (!file.type || /^(video\/mp4|video\/webm)$/.test(file.type))
    : /\.(pdf|txt|md|png|jpe?g|webp)$/i.test(file.name)
      && (!file.type || /^(application\/(pdf|octet-stream)|text\/(plain|markdown)|image\/(png|jpeg|webp))$/.test(file.type))
  if (!accepted) {
    error.value = 'Format berkas tidak didukung.'
    return
  }
  error.value = ''
  revoke()
  local.value = file
  preview.value = URL.createObjectURL(file)
  emit('change', file)
}
function remove() {
  error.value = ''
  revoke()
  emit('change', null)
  if (props.kind === 'video') emit('video', '')
}
function selectVideo(value: string | null) {
  remove()
  emit('video', value ?? '')
}
onBeforeUnmount(revoke)
</script>

<template>
  <div class="media-field">
    <VSelect v-if="kind === 'video'" :model-value="video || ''" :items="videos" item-title="label"
      aria-label="Video bawaan" class="staff-input" @update:model-value="selectVideo" />
    <div class="upload-controls">
      <VFileInput :model-value="local" :label="inputLabel" :aria-label="inputLabel" prepend-icon=""
        :accept="kind === 'video' ? '.mp4,.webm' : '.pdf,.txt,.md,.png,.jpg,.jpeg,.webp'"
        class="staff-input" @update:model-value="selectFile">
        <template #prepend-inner><FileUp :size="16" /></template>
      </VFileInput>
      <VBtn v-if="meta || defaultVideo" type="button" class="btn btn-sm text-danger" @click="remove"><Trash2 :size="15" /> Hapus</VBtn>
    </div>
    <small class="field-hint">{{ kind === 'video' ? 'MP4 atau WebM' : 'PDF, TXT, Markdown, PNG, JPG, atau WebP' }}. Pilih ulang setelah memuat ulang halaman.</small>
    <p v-if="error" class="error-callout" role="alert">{{ error }}</p>
    <MediaDisplay :kind="kind" :url="preview || (meta ? storedUrl : defaultVideo)" :meta="meta" :file="local ?? undefined" />
  </div>
</template>
