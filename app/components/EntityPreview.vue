<script setup lang="ts">
import { Clock3, FileText, GraduationCap, UsersRound } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { cellValue, isPublishable, rowName, shortDate, statusLabels, timeLabel } from '~/domain/sections'
import type { EditorRow, Entity, Question, Status, Subtest, UploadMeta } from '~/domain/types'

const props = defineProps<{ entity: Entity; row: EditorRow; singular: string; editLabel?: string }>()
const emit = defineEmits<{ close: []; edit: []; read: [] }>()
const staff = useDashboard()
const id = computed(() => String(props.row.id))
const subtests = computed(() => (props.row.subtests as Subtest[]) ?? [{
  id: id.value, title: 'Daftar Soal', durationMinutes: Number(props.row.durationMinutes), questionIds: props.row.questionIds as string[],
}])
const openSubtests = ref(subtests.value.slice(0, 1).map(test => test.id))
const metadata = computed(() => [
  props.row.classId ? cellValue(staff.data, props.row, 'classId') : null,
  props.row.gradeId ? cellValue(staff.data, props.row, 'gradeId') : null,
  props.row.durationMinutes ? cellValue(staff.data, props.row, 'durationMinutes') : null,
].filter(Boolean).join(' · '))
const people = computed(() => staff.data.students.filter(row => (props.row.studentIds as string[] | undefined)?.includes(row.id)))
const roster = computed(() => staff.data.classes.filter(row => row.studentIds.includes(id.value)))
const sessions = computed(() => staff.data.sessions.filter(row => row.classId === id.value))
function resolve(ids: string[]) {
  return ids.map(id => staff.data.questions.find(row => row.id === id)).filter((row): row is Question => Boolean(row))
}
</script>

<template>
  <OverlayPanel :title="'Pratinjau ' + singular" :subtitle="rowName(row)" @close="emit('close')">
    <div class="drawer-body preview-body">
      <div class="preview-summary">
        <h3>{{ rowName(row) }}</h3>
        <p v-if="metadata">{{ metadata }}</p>
        <StatusChip v-if="isPublishable(entity)" :tone="String(row.status)" :label="statusLabels[row.status as Status]" />
      </div>
      <p v-if="row.description" class="preview-description">{{ row.description }}</p>
      <template v-if="entity === 'topics'">
        <section v-if="row.module" class="preview-section"><h3><FileText :size="18" /> Modul</h3><ModuleText :content="String(row.module)" /></section>
        <section v-if="row.documentUpload" class="preview-section"><h3>Dokumen</h3>
          <MediaDisplay kind="document" :meta="row.documentUpload as UploadMeta" :url="staff.fileUrl(id, 'document')" />
        </section>
      </template>
      <section v-if="row.video || row.videoUpload" class="preview-section"><h3>{{ entity === 'sessions' ? 'Rekaman Kelas' : 'Video Pembelajaran' }}</h3>
        <MediaDisplay kind="video" :meta="row.videoUpload as UploadMeta | undefined" :url="row.videoUpload ? staff.fileUrl(id, 'video') : String(row.video)" />
      </section>
      <QuestionPreview v-if="entity === 'questions'" :question="row as unknown as Question" :index="0" />
      <template v-if="entity === 'quizzes' || entity === 'exams'">
        <p v-if="entity === 'exams' && row.kind === 'scheduled'" class="preview-description">
          {{ shortDate(String(row.startsAt)) }} sampai {{ shortDate(String(row.endsAt)) }}
        </p>
        <VExpansionPanels v-if="subtests.length" v-model="openSubtests" multiple variant="accordion" class="subtest-panels">
          <VExpansionPanel v-for="test in subtests" :key="test.id" :value="test.id" elevation="0" class="subtest">
            <VExpansionPanelTitle class="subtest-title">
              <strong>{{ test.title }}</strong><span>{{ test.questionIds.length }} soal · {{ test.durationMinutes }} menit</span>
            </VExpansionPanelTitle>
            <VExpansionPanelText>
              <div class="subtest-fields">
                <QuestionPreview v-for="(question, questionIndex) in resolve(test.questionIds)" :key="question.id" :question="question" :index="questionIndex" />
                <p v-if="!test.questionIds.length" class="soft-text">Belum ada soal di subtes ini.</p>
              </div>
            </VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
        <p v-if="!subtests.length" class="soft-text">Belum ada subtes.</p>
      </template>
      <template v-if="entity === 'classes'">
        <section class="preview-section"><h3><Clock3 :size="18" /> Jadwal Rutin</h3><p>{{ row.schedule || 'Belum ada jadwal rutin.' }}</p>
          <div v-for="item in sessions" :key="item.id" class="detail-row"><strong>{{ item.title }}</strong><span>{{ shortDate(item.date) }} · {{ timeLabel(item.time) }}</span></div>
        </section>
        <section class="preview-section"><h3><UsersRound :size="18" /> Siswa Terdaftar ({{ people.length }})</h3>
          <div v-for="item in people" :key="item.id" class="detail-row"><strong>{{ item.name }}</strong><span>{{ item.email }}</span></div>
          <p v-if="!people.length" class="soft-text">Belum ada siswa di kelas ini.</p>
        </section>
      </template>
      <template v-if="entity === 'students'">
        <p>{{ row.email }}</p>
        <div class="student-stat"><span><strong>{{ row.score }}</strong> Skor</span><span><strong>{{ row.progress }}%</strong> Progres</span></div>
        <section class="preview-section"><h3><GraduationCap :size="18" /> Kelas Terdaftar ({{ roster.length }})</h3>
          <div v-for="item in roster" :key="item.id" class="detail-row"><strong>{{ item.title }}</strong><span>{{ item.schedule || 'Tanpa jadwal' }}</span></div>
          <p v-if="!roster.length" class="soft-text">Siswa belum terdaftar di kelas.</p>
        </section>
      </template>
      <p v-if="entity === 'sessions'" class="preview-description">{{ shortDate(String(row.date)) }} · {{ timeLabel(String(row.time)) }}</p>
      <div v-if="entity === 'packages'" class="preview-section"><h3>{{ cellValue(staff.data, row, 'price') }} · {{ row.months }} bulan</h3>
        <p v-if="Number(row.bonusCoins) > 0">Bonus {{ cellValue(staff.data, row, 'bonusCoins') }}</p>
        <ul><li v-for="benefit in row.benefits as string[]" :key="benefit">{{ benefit }}</li></ul>
      </div>
      <div v-if="entity === 'vouchers'" class="preview-section"><h3>Diskon {{ row.percent }}%</h3><p>{{ row.active ? 'Aktif' : 'Nonaktif' }}</p></div>
      <div v-if="entity === 'notifications'" class="preview-section"><p class="notification-text">{{ row.body }}</p><small>{{ row.createdAt ? shortDate(String(row.createdAt)) : 'Pesan demo' }}</small></div>
    </div>
    <footer class="drawer-footer">
      <VBtn v-if="entity === 'notifications' && !row.read" class="btn" @click="emit('read')">Tandai Dibaca</VBtn>
      <VBtn class="btn" @click="emit('close')">Tutup</VBtn>
      <VBtn v-if="editLabel" class="btn primary" @click="emit('edit')">{{ editLabel }}</VBtn>
    </footer>
  </OverlayPanel>
</template>
