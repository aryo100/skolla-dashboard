<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'
definePageMeta({ layout: false, alias: ['/login'] })
const staff = useDashboard()
const route = useRoute()
const email = ref('staf@skolla.demo')
const pass = ref('skolla-demo')
const reveal = ref(false)
const error = ref('')
const help = ref(false)
async function login() {
  error.value = ''
  if (!staff.signIn(email.value, pass.value)) { error.value = 'Email atau kata sandi demo keliru.'; return }
  const target = route.query.lanjut
  await navigateTo(typeof target === 'string' && /^\/(?![\/\\])/.test(target) && !/[\x00-\x20\\]/.test(target) && !/^\/(masuk|login)(\/|[?#]|$)/.test(target) ? target : '/')
}
</script>

<template>
  <AuthShell staff>
    <template #actions><DashboardThemeToggle /></template>
    <section class="auth-card" aria-labelledby="auth-heading">
      <span class="auth-kicker">DASHBOARD INTERNAL</span>
      <h1 id="auth-heading">Masuk</h1>
      <p class="auth-intro">Siapkan kelas dan pengalaman belajar yang lebih terarah.</p>
      <VForm class="auth-form" novalidate @submit.prevent="login">
        <div class="auth-field"><label for="staff-email">Email Staf</label><VTextField id="staff-email" v-model="email" variant="outlined" density="compact" hide-details type="email" autocomplete="username" placeholder="Masukkan Email" /></div>
        <div class="auth-field">
          <label for="staff-password">Kata Sandi</label>
          <VTextField id="staff-password" v-model="pass" variant="outlined" density="compact" hide-details :type="reveal ? 'text' : 'password'" autocomplete="current-password" placeholder="Masukkan Kata Sandi">
            <template #append-inner><VBtn class="auth-eye" variant="text" type="button" :aria-label="reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'" @click="reveal = !reveal"><EyeOff v-if="reveal" :size="19" /><Eye v-else :size="19" /></VBtn></template>
          </VTextField>
        </div>
        <VBtn variant="text" type="button" class="auth-text-button auth-forgot" @click="help = !help">Bantuan Akun Staf</VBtn>
        <p v-if="help" class="auth-message" role="status">Gunakan email staf@skolla.demo dan kata sandi skolla-demo. Akun staf dikelola secara lokal pada demo ini.</p>
        <p v-if="error" class="auth-message auth-error" role="alert">{{ error }}</p>
        <VBtn class="auth-action" type="submit">Masuk sebagai Staf</VBtn>
      </VForm>
      <p class="auth-note">Akses khusus pengelolaan kelas dan konten belajar.<br />Sesi demo tersimpan selama tab ini terbuka.</p>
    </section>
  </AuthShell>
</template>
