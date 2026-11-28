<script setup lang="ts">
import { BookOpen, CalendarDays, GraduationCap, Layers, ListChecks, ShieldCheck } from 'lucide-vue-next'
const props = defineProps<{ staff?: boolean }>()
const items = computed(() => props.staff ? [
  { icon: Layers, text: 'Kelas dan materi, tertata rapi' },
  { icon: CalendarDays, text: 'Jadwal belajar dalam satu tempat' },
  { icon: ShieldCheck, text: 'Ruang khusus pengelolaan kelas' },
] : [
  { icon: BookOpen, text: 'Materi yang mengikuti kelasmu' },
  { icon: ListChecks, text: 'Latihan, tryout, dan pembahasan' },
  { icon: GraduationCap, text: 'Langkah belajar yang terus bertumbuh' },
])
</script>

<template>
  <main class="auth-page" :class="{ 'auth-staff': props.staff }">
    <div v-if="$slots.actions" class="auth-tools"><slot name="actions" /></div>
    <div class="auth-frame">
      <section class="auth-story" aria-label="Ruang Skolla">
        <NuxtLink to="/masuk" class="auth-brand" aria-label="Skolla"><img src="/media/logo-white.svg" width="132" height="34" alt="Skolla" /></NuxtLink>
        <div class="auth-story-copy">
          <span class="auth-eyebrow">{{ props.staff ? 'RUANG PENGELOLAAN' : 'TEMAN PERJALANAN BELAJARMU' }}</span>
          <h2 v-if="props.staff">Kelola kelas.<br />Tumbuhkan potensi.</h2>
          <h2 v-else>Belajar lebih fokus.<br />Melangkah lebih jauh.</h2>
          <p>{{ props.staff ? 'Hadirkan pengalaman belajar yang lebih terarah, satu kelas demi satu kelas.' : 'Temukan ritmemu, kuasai hal baru, dan siapkan masa depan bersama Skolla.' }}</p>
        </div>
        <ul class="auth-benefits">
          <li v-for="item in items" :key="item.text"><span><component :is="item.icon" :size="19" /></span>{{ item.text }}</li>
        </ul>
        <span class="auth-story-foot">{{ props.staff ? 'Satu ruang, banyak kesempatan bertumbuh.' : 'Setiap langkah kecilmu punya arti.' }}</span>
      </section>
      <div class="auth-form-area"><slot /></div>
    </div>
    <footer class="auth-footer">© {{ new Date().getFullYear() }} Skolla <span>Ruang untuk berkembang.</span></footer>
  </main>
</template>
