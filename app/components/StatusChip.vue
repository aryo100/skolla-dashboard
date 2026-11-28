<script setup lang="ts">
defineProps<{ tone?: string; label: string }>()
</script>

<template>
  <VChip class="status-chip" :class="tone || 'neutral'" variant="flat" size="small"><i />{{ label }}</VChip>
</template>

