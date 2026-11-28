<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{
  title: string; description: string; rows: { label: string; values: number[] }[]
  series: { label: string; color: string }[]; max?: number; suffix?: string
}>()
const ceiling = computed(() => props.max ?? Math.max(1, ...props.rows.flatMap(row => row.values)))
const hasValues = computed(() => props.rows.some(row => row.values.some(value => value > 0)))
</script>

<template>
  <VCard tag="section" class="panel analytics-panel">
    <div class="panel-heading"><div><h2>{{ title }}</h2><p>{{ description }}</p></div><slot /></div>
    <div class="chart-legend"><span v-for="item in series" :key="item.label"><i :style="{ background: item.color }" />{{ item.label }}</span></div>
    <div v-if="rows.length && hasValues" class="bar-chart" :aria-label="title" role="figure">
      <div class="chart-scale"><span>0</span><span>{{ (ceiling / 2).toLocaleString('id-ID') }}{{ suffix }}</span><span>{{ ceiling }}{{ suffix }}</span></div>
      <div v-for="row in rows" :key="row.label" class="bar-chart-row">
        <span class="chart-row-label">{{ row.label }}</span>
        <div class="chart-tracks">
          <div v-for="(seriesItem, index) in series" :key="seriesItem.label" class="chart-track"
            :aria-label="row.label + ', ' + seriesItem.label + ': ' + (row.values[index] ?? 0) + (suffix ?? '')"
            :title="seriesItem.label + ': ' + (row.values[index] ?? 0) + (suffix ?? '')">
            <span class="chart-bar" :style="{ width: Math.min(100, (row.values[index] ?? 0) / ceiling * 100) + '%', background: seriesItem.color }" />
            <strong>{{ row.values[index] ?? 0 }}{{ suffix }}</strong>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="chart-empty"><h3>Belum ada data statistik</h3><p>Data akan tampil setelah tersedia atau filter diubah.</p></div>
    <p class="chart-caption">Data demo lokal · mengikuti perubahan data dan filter.</p>
  </VCard>
</template>