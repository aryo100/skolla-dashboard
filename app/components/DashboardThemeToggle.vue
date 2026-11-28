<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'

const theme = useDashboardTheme()
const label = computed(() => theme.value === 'dark' ? 'Tema terang' : 'Tema gelap')
</script>

<template>
  <VBtn icon variant="text" type="button" class="icon-btn theme-toggle" :aria-label="label" :title="label"
    @click="theme = theme === 'dark' ? 'light' : 'dark'">
    <Sun v-if="theme === 'dark'" :size="20" />
    <Moon v-else :size="20" />
  </VBtn>
</template>
