<script setup lang="ts">
import { X } from 'lucide-vue-next'
defineProps<{ title: string; subtitle?: string; compact?: boolean }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <VDialog
    :model-value="true"
    :aria-label="title"
    :class="compact ? 'dialog-centered' : 'dialog-drawer'"
    :content-class="compact ? 'dialog-card-compact' : 'dialog-card-drawer'"
    :width="compact ? 450 : 590"
    :transition="false"
    scrim="#13243e"
    @update:model-value="open => { if (!open) emit('close') }"
  >
    <VCard tag="section" class="drawer" :class="{ compact }">
      <header class="drawer-head">
        <div><h2>{{ title }}</h2><p v-if="subtitle">{{ subtitle }}</p></div>
        <VBtn icon variant="text" class="icon-btn" type="button" aria-label="Tutup" @click="emit('close')"><X :size="21" /></VBtn>
      </header>
      <slot />
    </VCard>
  </VDialog>
</template>
