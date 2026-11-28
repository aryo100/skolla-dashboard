<script setup lang="ts">
import { computed } from 'vue'
import { entitySection } from '~/domain/authoring'

const route = useRoute()
const section = computed(() => entitySection(route.params.section))
if (!section.value) throw createError({ statusCode: 404, statusMessage: 'Halaman tidak ditemukan' })
</script>

<template>
  <ScheduleCalendar v-if="section?.id === 'jadwal'" :section="section" />
  <EntityList v-else-if="section" :key="section.id" :section="section" :entity="section.entity" />
</template>
