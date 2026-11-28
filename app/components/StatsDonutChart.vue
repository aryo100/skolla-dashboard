<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ title: string; description: string; items: { label: string; value: number; color: string; detail?: string }[]; unit: string }>()
const total = computed(() => props.items.reduce((sum, row) => sum + row.value, 0))
const segments = computed(() => {
  let offset = 0
  return props.items.map(item => {
    const length = total.value ? item.value / total.value * 100 : 0
    const segment = { ...item, length, offset }
    offset += length
    return segment
  })
})
</script>

<template>
  <VCard tag="section" class="panel analytics-panel">
    <div class="panel-heading"><div><h2>{{ title }}</h2><p>{{ description }}</p></div></div>
    <div class="donut-layout" role="figure" :aria-label="title">
      <div class="donut-visual">
        <svg viewBox="0 0 160 160" role="img" :aria-label="title + ': ' + total + ' ' + unit">
          <circle class="donut-track" cx="80" cy="80" r="61" fill="none" stroke-width="17" />
          <circle v-for="segment in segments.filter(item => item.value > 0)" :key="segment.label"
            cx="80" cy="80" r="61" fill="none" stroke-width="17" pathLength="100"
            :stroke="segment.color" :stroke-dasharray="segment.length + ' ' + (100 - segment.length)"
            :stroke-dashoffset="-segment.offset" transform="rotate(-90 80 80)">
            <title>{{ segment.label }}: {{ segment.value }} {{ unit }}</title>
          </circle>
        </svg>
        <div class="donut-total"><strong>{{ total }}</strong><small>{{ unit }}</small></div>
      </div>
      <div class="donut-legend">
        <div v-for="item in items" :key="item.label"><i :style="{ background: item.color }" /><span>{{ item.label }}<small v-if="item.detail">{{ item.detail }}</small></span><strong>{{ item.value }}</strong><small>{{ total ? Math.round(item.value / total * 100) : 0 }}%</small></div>
      </div>
    </div>
    <p v-if="!total" class="chart-caption">Belum ada data untuk pilihan ini.</p>
    <p v-else class="chart-caption">Proporsi dihitung dari data yang sedang ditampilkan.</p>
  </VCard>
</template>