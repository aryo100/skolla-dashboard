<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus, Search, X } from 'lucide-vue-next'
import { calendarDays, dayLabel, monthLabel, moveMonth, sessionsForDay, todayWib } from '~/domain/calendar'
import { statusLabels, timeLabel } from '~/domain/sections'
import type { Section } from '~/domain/sections'
import type { LiveSession } from '~/domain/types'

const props = defineProps<{ section: Section }>()
const staff = useDashboard()
const route = useRoute()
const view = ref(route.query.tampilan === 'rutin' ? 'routine' : 'calendar')
const today = todayWib()
const month = ref(today.slice(0, 7) + '-01')
const selectedDay = ref(today)
const query = ref('')
const gradeId = ref('')
const subjectId = ref('')
const status = ref('')
const preview = ref<LiveSession>()
const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const days = computed(() => calendarDays(month.value))
const gradeOptions = computed(() => [{ title: 'Semua jenjang', value: '' }, ...staff.data.grades.map(row => ({ title: row.label, value: row.id }))])
const subjectOptions = computed(() => [{ title: 'Semua pelajaran', value: '' }, ...staff.data.subjects.map(row => ({ title: row.title, value: row.id }))])
const statusOptions = [{ title: 'Semua status', value: '' }, ...Object.entries(statusLabels).map(([value, title]) => ({ title, value }))]
const filtered = computed(() => staff.data.sessions.filter(row => {
  const parent = staff.data.classes.find(item => item.id === row.classId)
  return (!gradeId.value || (row.gradeId ?? parent?.gradeId) === gradeId.value)
    && (!subjectId.value || row.subjectId === subjectId.value)
    && (!status.value || row.status === status.value)
    && (!query.value || (row.title + ' ' + (parent?.title ?? '')).toLocaleLowerCase('id').includes(query.value.trim().toLocaleLowerCase('id')))
}))
const byDay = computed(() => Object.fromEntries(days.value.map(day => [day, sessionsForDay(filtered.value, day)])))
const agenda = computed(() => sessionsForDay(filtered.value, selectedDay.value))
const monthSessions = computed(() => filtered.value.filter(row => row.date.startsWith(month.value.slice(0, 7))))
const nextSession = computed(() => [...filtered.value].filter(row => row.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0])
const hasFilters = computed(() => !!(query.value || gradeId.value || subjectId.value || status.value))
function selectDay(day: string) {
  selectedDay.value = day
  if (!day.startsWith(month.value.slice(0, 7))) month.value = day.slice(0, 7) + '-01'
}
function changeMonth(offset: number) {
  month.value = moveMonth(month.value, offset)
  selectedDay.value = month.value
}
function goToday() { month.value = today.slice(0, 7) + '-01'; selectedDay.value = today }
function clearFilters() { query.value = ''; gradeId.value = ''; subjectId.value = ''; status.value = '' }
function classTitle(session: LiveSession) { return staff.data.classes.find(row => row.id === session.classId)?.title ?? 'Kelas tidak tersedia' }
function subjectColor(session: LiveSession) { return staff.data.subjects.find(row => row.id === session.subjectId)?.color ?? 'var(--cyan)' }
function dayAria(day: string) { return dayLabel(day) + ', ' + (byDay.value[day]?.length ?? 0) + ' sesi' }
</script>

<template>
  <div class="page-heading">
    <div><h1>Jadwal</h1><p>Atur agenda belajar, sesi live, dan jadwal rutin kelas.</p></div>
    <div class="page-actions">
      <NuxtLink to="/kelas-live" class="btn"><ArrowRight :size="16" /> Kelola Kelas Live</NuxtLink>
      <NuxtLink to="/kelas-live/baru" class="btn primary"><Plus :size="17" /> Tambah Sesi Live</NuxtLink>
    </div>
  </div>
  <VTabs v-model="view" class="schedule-tabs" color="primary" aria-label="Tampilan jadwal">
    <VTab value="calendar">Kalender Live</VTab><VTab value="routine">Jadwal Rutin Kelas</VTab>
  </VTabs>
  <EntityList v-if="view === 'routine'" :section="section" entity="classes" hide-heading />
  <template v-else>
    <VCard class="panel calendar-filters">
      <VTextField v-model="query" placeholder="Cari sesi atau kelas..." aria-label="Cari sesi kalender" class="staff-input calendar-search"><template #prepend-inner><Search :size="17" /></template></VTextField>
      <VSelect v-model="gradeId" :items="gradeOptions" aria-label="Jenjang kalender" class="staff-input" />
      <VSelect v-model="subjectId" :items="subjectOptions" aria-label="Pelajaran kalender" class="staff-input" />
      <VSelect v-model="status" :items="statusOptions" aria-label="Status kalender" class="staff-input" />
      <VBtn v-if="hasFilters" class="btn btn-sm" @click="clearFilters"><X :size="15" /> Reset</VBtn>
    </VCard>
    <div class="calendar-layout">
      <VCard tag="section" class="panel calendar-panel" aria-label="Kalender kelas live">
        <div class="calendar-toolbar">
          <div><h2 aria-live="polite">{{ monthLabel(month) }}</h2><p>{{ monthSessions.length }} sesi bulan ini · Waktu Indonesia Barat</p></div>
          <div class="calendar-navigation">
            <VBtn class="btn btn-sm" @click="goToday">Hari Ini</VBtn>
            <VBtn icon variant="text" class="icon-btn" aria-label="Bulan sebelumnya" @click="changeMonth(-1)"><ChevronLeft :size="19" /></VBtn>
            <VBtn icon variant="text" class="icon-btn" aria-label="Bulan berikutnya" @click="changeMonth(1)"><ChevronRight :size="19" /></VBtn>
          </div>
        </div>
        <div class="calendar-weekdays" aria-hidden="true"><span v-for="day in weekdays" :key="day">{{ day }}</span></div>
        <div class="calendar-grid">
          <div v-for="day in days" :key="day" class="calendar-cell" :data-date="day" :class="{ 'outside-month': !day.startsWith(month.slice(0, 7)), 'selected-day': day === selectedDay, 'today-cell': day === today }">
            <VBtn variant="text" class="calendar-day" :class="{ 'is-today': day === today }" :aria-label="dayAria(day)" :aria-pressed="day === selectedDay" :aria-current="day === today ? 'date' : undefined" @click="selectDay(day)">{{ Number(day.slice(-2)) }}</VBtn>
            <div class="calendar-events">
              <VBtn v-for="session in (byDay[day] ?? []).slice(0, 2)" :key="session.id" variant="text" class="calendar-event" :class="session.status"
                :style="{ '--event-color': subjectColor(session) }" :title="session.title + ' · ' + timeLabel(session.time) + ' · ' + statusLabels[session.status]"
                :aria-label="session.title + ', ' + dayLabel(day) + ', ' + timeLabel(session.time)" @click="selectDay(day); preview = session">
                <span>{{ session.time.slice(0, 5).replace('.', ':') }}</span><strong>{{ session.title }}</strong>
              </VBtn>
              <VBtn v-if="(byDay[day]?.length ?? 0) > 2" variant="text" class="calendar-more" @click="selectDay(day)">+{{ (byDay[day]?.length ?? 0) - 2 }} sesi</VBtn>
            </div>
            <span v-if="byDay[day]?.length" class="calendar-mobile-count" aria-hidden="true">{{ byDay[day]?.length }}<i /></span>
          </div>
        </div>
        <div class="calendar-footnote"><span><i class="calendar-status-dot published" />Terbit</span><span><i class="calendar-status-dot draft" />Draf</span><span><i class="calendar-status-dot archived" />Diarsipkan</span><small>Pilih tanggal untuk melihat agenda.</small></div>
      </VCard>
      <VCard tag="section" class="panel agenda-panel" aria-label="Agenda harian">
        <div class="panel-heading"><div><span class="eyebrow">AGENDA HARIAN</span><h2 aria-live="polite">{{ dayLabel(selectedDay) }}</h2><p>{{ agenda.length }} sesi terjadwal</p></div><CalendarDays :size="21" /></div>
        <div class="agenda-list" aria-live="polite">
          <article v-for="session in agenda" :key="session.id" class="agenda-item" :style="{ '--event-color': subjectColor(session) }">
            <div class="agenda-time"><Clock3 :size="14" />{{ timeLabel(session.time) }} <small>· {{ session.durationMinutes }} menit</small></div>
            <h3>{{ session.title }}</h3><p>{{ classTitle(session) }}</p>
            <StatusChip :tone="session.status" :label="statusLabels[session.status]" />
            <div class="agenda-actions"><VBtn class="btn btn-sm" @click="preview = session">Detail</VBtn><NuxtLink class="btn btn-sm" :to="'/kelas-live/' + encodeURIComponent(session.id) + '/edit'">Edit Sesi</NuxtLink></div>
          </article>
          <div v-if="!agenda.length" class="agenda-empty"><span class="stat-icon blue"><CalendarDays :size="23" /></span><h3>Tidak ada sesi</h3><p>{{ hasFilters ? 'Tidak ada sesi yang cocok dengan filter pada tanggal ini.' : 'Pilih tanggal lain atau tambahkan sesi live baru.' }}</p></div>
        </div>
        <div v-if="nextSession && nextSession.date !== selectedDay" class="next-agenda"><small>Sesi mendatang berikutnya</small><VBtn variant="text" @click="selectDay(nextSession.date)"><span><strong>{{ nextSession.title }}</strong><small>{{ dayLabel(nextSession.date) }} · {{ timeLabel(nextSession.time) }}</small></span><ArrowRight :size="17" /></VBtn></div>
      </VCard>
    </div>
  </template>
  <EntityPreview v-if="preview" :row="{ ...preview }" entity="sessions" singular="Sesi Live" edit-label="Edit Sesi Live" @close="preview = undefined" @edit="navigateTo('/kelas-live/' + encodeURIComponent(preview!.id) + '/edit')" />
</template>