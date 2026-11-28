<script setup lang="ts">
import { Download, FileText, Video } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import type { AssetKind, UploadMeta } from '~/domain/types'
const props = defineProps<{ kind: AssetKind; url?: string; meta?: UploadMeta; file?: File }>()
const text = ref('')
const isPdf = computed(() => props.meta?.type === 'application/pdf' || /\.pdf$/i.test(props.meta?.name ?? ''))
const isPicture = computed(() => props.meta?.type?.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(props.meta?.name ?? ''))
watch(() => [props.file, props.url, props.kind, isPdf.value, isPicture.value] as const, async ([file, url, kind, pdf, picture], _previous, onCleanup) => {
  text.value = ''
  let current = true
  onCleanup(() => { current = false })
  if (kind !== 'document' || pdf || picture || !url) return
  try {
    const value = file ? await file.text() : await (await fetch(url)).text()
    if (current) text.value = value.slice(0, 20000)
  } catch {
    if (current) text.value = 'Dokumen tidak dapat dibaca.'
  }
}, { immediate: true })
</script>
<template>
  <div v-if="url || meta" class="media-preview">
    <div v-if="meta" class="file-meta">
      <component :is="kind === 'video' ? Video : FileText" :size="19" />
      <span><strong>{{ meta.name }}</strong><small>{{ (meta.size / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 }) }} KB</small></span>
      <a v-if="url && kind === 'document'" :href="url" :download="meta.name" class="icon-btn" aria-label="Unduh dokumen"><Download :size="17" /></a>
    </div>
    <video v-if="url && kind === 'video'" :key="url" controls playsinline preload="metadata" :src="url" />
    <iframe v-else-if="url && isPdf" :src="url" title="Pratinjau dokumen PDF" class="pdf-frame" />
    <img v-else-if="url && isPicture" :src="url" :alt="meta?.name || 'Dokumen'" class="document-image">
    <pre v-else-if="url" class="document-text">{{ text }}</pre>
    <p v-else class="file-missing">Pilih kembali berkas di editor untuk melihat pratinjau.</p>
  </div>
</template>

