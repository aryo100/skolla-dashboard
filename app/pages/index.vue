<script setup lang="ts">
import { ArrowRight, BookOpen, CalendarDays, ChevronRight, ClipboardCheck, GraduationCap, Radio, UsersRound } from 'lucide-vue-next'
import { computed } from 'vue'
import { shortDate, statusLabels, timeLabel } from '~/domain/sections'
import { gradeMetrics } from '~/domain/analytics'
const staff = useDashboard()
const metric = ref('topics')
const metricOptions = [{ title: 'Siswa per jenjang', value: 'students' }, { title: 'Materi terbit per jenjang', value: 'topics' }]
const chartRows = computed(() => gradeMetrics(staff.data).map(row => ({ label: row.label, values: [metric.value === 'students' ? row.students : row.topics] })))
const contentStatus = computed(() => ['published', 'draft', 'archived'].map(status => ({ label: statusLabels[status as keyof typeof statusLabels], value: [...staff.data.topics, ...staff.data.quizzes, ...staff.data.exams].filter(row => row.status === status).length, color: status === 'published' ? 'var(--cyan)' : status === 'draft' ? 'var(--orange-ink)' : 'var(--purple-ink)' })))
const now = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date())
const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
const stats = computed(() => [
  { title: 'Kelas Aktif', value: staff.data.classes.filter(row => row.status === 'published').length, total: staff.data.classes.length + ' kelas terdaftar', icon: GraduationCap, tone: 'blue', to: '/kelas' },
  { title: 'Total Siswa', value: staff.data.students.length, total: new Set(staff.data.students.map(row => row.gradeId)).size + ' jenjang siswa', icon: UsersRound, tone: 'purple', to: '/siswa' },
  { title: 'Materi Terbit', value: staff.data.topics.filter(row => row.status === 'published').length, total: staff.data.topics.length + ' materi pembelajaran', icon: BookOpen, tone: 'green', to: '/modul' },
  { title: 'Bank Soal', value: staff.data.questions.length, total: staff.data.quizzes.length + ' kuis tersedia', icon: ClipboardCheck, tone: 'orange', to: '/bank-soal' },
])
const classes = computed(() => [...staff.data.classes].reverse().slice(0, 5))
const schedule = computed(() => staff.data.sessions.filter(row => row.status === 'published' && row.date >= today)
  .sort((first, second) => (first.date + first.time).localeCompare(second.date + second.time)).slice(0, 4))
function subject(id: string) { return staff.data.subjects.find(row => row.id === id) }
function grade(id: string) { return staff.data.grades.find(row => row.id === id)?.label }
</script>

<template>
  <div class="page-heading overview-heading">
    <div><h1>Ringkasan Dashboard</h1><p>Pantau dan kelola kegiatan belajar Skolla.</p></div>
    <span class="date-chip"><CalendarDays :size="17" /> {{ now }}</span>
  </div>

  <div class="stats-grid">
    <NuxtLink v-for="item in stats" :key="item.title" :to="item.to" class="stat-card">
      <div class="stat-top"><span class="stat-icon" :class="item.tone"><component :is="item.icon" :size="21" /></span><ChevronRight :size="18" /></div>
      <p>{{ item.title }}</p><strong>{{ item.value.toLocaleString('id-ID') }}</strong><small>{{ item.total }}</small>
    </NuxtLink>
  </div>

  <div class="analytics-grid overview-charts">
    <StatsBarChart title="Statistik Pembelajaran" description="Sebaran siswa dan materi pada setiap jenjang." :rows="chartRows"
      :series="[{ label: metric === 'students' ? 'Jumlah siswa' : 'Materi terbit', color: 'var(--cyan)' }]">
      <VSelect v-model="metric" :items="metricOptions" aria-label="Metrik statistik pembelajaran" class="staff-input chart-metric" />
    </StatsBarChart>
    <StatsDonutChart title="Status Konten" description="Publikasi materi, kuis, dan tryout." :items="contentStatus" unit="konten" />
  </div>
  <div class="overview-grid">
    <VCard tag="section" class="panel">
      <div class="panel-heading">
        <div><h2>Daftar Kelas</h2><p>Ringkasan kelas dan siswa terdaftar.</p></div>
        <NuxtLink to="/kelas" class="btn btn-sm">Lihat semua <ArrowRight :size="15" /></NuxtLink>
      </div>
      <VTable density="compact" class="data-table home-table">
          <thead><tr><th>Kelas</th><th>Siswa</th><th>Status</th></tr></thead>
          <tbody>
            <tr v-for="row in classes" :key="row.id">
              <td><NuxtLink :to="{ path: '/kelas', query: { cari: row.title } }" class="cell-title">
                <span class="subject-swatch" :style="{ '--subject': subject(row.subjectId)?.color }"><GraduationCap :size="17" /></span>
                <span><strong>{{ row.title }}</strong><small>{{ grade(row.gradeId) }}</small></span>
              </NuxtLink></td>
              <td>{{ row.studentIds.length }}</td>
              <td><StatusChip :tone="row.status" :label="statusLabels[row.status]" /></td>
            </tr>
            <tr v-if="!classes.length"><td colspan="3">Belum ada kelas.</td></tr>
          </tbody>
      </VTable>
    </VCard>
    <VCard tag="section" class="panel live-panel">
      <div class="panel-heading">
        <div><h2>Kelas Live Mendatang</h2><p>Agenda kelas terbit yang akan datang.</p></div>
        <span class="stat-icon blue"><Radio :size="20" /></span>
      </div>
      <div class="live-list">
        <NuxtLink v-for="item in schedule" :key="item.id" :to="{ path: '/kelas-live', query: { cari: item.title } }" class="live-item">
          <span class="date-tile"><strong>{{ Number(item.date.slice(-2)) }}</strong><small>{{ shortDate(item.date).split(' ')[1] }}</small></span>
          <span class="live-copy"><strong>{{ item.title }}</strong><small>{{ timeLabel(item.time) }} · {{ item.durationMinutes }} menit</small></span>
          <ChevronRight :size="17" />
        </NuxtLink>
        <p v-if="!schedule.length" class="soft-text">Belum ada sesi mendatang.</p>
      </div>
      <div class="live-footer"><NuxtLink to="/kelas-live">Lihat jadwal live <ArrowRight :size="16" /></NuxtLink></div>
    </VCard>
  </div>
</template>
