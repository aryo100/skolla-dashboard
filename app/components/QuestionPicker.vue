<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import type { Question } from '~/domain/types'
const props = defineProps<{ rows: Question[]; modelValue: string[]; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [ids: string[]] }>()
const query = ref('')
const grade = ref('')
const limit = ref(10)
const staff = useDashboard()
const grades = computed(() => staff.data.grades.filter(row => props.rows.some(item => item.gradeId === row.id)))
const gradeOptions = computed(() => [
  { title: 'Semua jenjang', value: '' },
  ...grades.value.map(item => ({ title: item.label, value: item.id })),
])
const results = computed(() => {
  const search = query.value.trim().toLocaleLowerCase('id')
  const eligible = props.rows.filter(row => (!grade.value || grade.value === row.gradeId)
    && (!search || (row.prompt + ' ' + staff.data.topics.find(item => item.id === row.topicId)?.title).toLocaleLowerCase('id').includes(search)))
  return eligible.sort((first, second) => Number(props.modelValue.includes(second.id)) - Number(props.modelValue.includes(first.id)))
})
watch([query, grade], () => { limit.value = 10 })
function toggle(id: string) {
  emit('update:modelValue', props.modelValue.includes(id)
    ? props.modelValue.filter(value => value !== id)
    : [...props.modelValue, id])
}
</script>

<template>
  <div class="question-picker">
    <div class="picker-heading"><strong>{{ label || 'Pilih soal' }}</strong><span>{{ modelValue.length }} dipilih</span></div>
    <div v-if="rows.length" class="picker-tools">
      <VTextField v-model="query" class="staff-input picker-search" placeholder="Cari soal atau topik" aria-label="Cari soal">
        <template #prepend-inner><Search :size="16" /></template>
      </VTextField>
      <VSelect v-if="grades.length > 1" v-model="grade" :items="gradeOptions" aria-label="Jenjang soal" class="staff-input picker-grade" />
    </div>
    <div class="picker-results">
      <VCheckbox v-for="row in results.slice(0, limit)" :key="row.id" class="picker-row"
        :model-value="modelValue.includes(row.id)" @update:model-value="toggle(row.id)">
        <template #label>
          <span><strong>{{ row.prompt }}</strong><small>{{ staff.data.topics.find(item => item.id === row.topicId)?.title }} · {{ staff.data.grades.find(item => item.id === row.gradeId)?.label }}</small></span>
        </template>
      </VCheckbox>
      <p v-if="!results.length" class="picker-empty">{{ rows.length ? 'Soal yang cocok tidak ditemukan.' : 'Belum ada soal untuk dipilih.' }}</p>
    </div>
    <VBtn v-if="results.length > limit" class="btn btn-sm" type="button" @click="limit += 10">Tampilkan lebih banyak</VBtn>
  </div>
</template>
