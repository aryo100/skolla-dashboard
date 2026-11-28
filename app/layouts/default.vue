<script setup lang="ts">
import {
  Bell, ChevronDown, ChevronRight, LogOut, Menu, RotateCcw, Settings2, X,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { groups, sections } from '~/domain/sections'
import { entitySection, listQuery } from '~/domain/authoring'
const staff = useDashboard()
const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)
const showReset = ref(false)
const resetting = ref(false)
const noticePath = ref<string>()
const theme = useDashboardTheme()
const section = computed(() => entitySection(route.params.section))
const editorCrumb = computed(() => route.name === 'section-baru' ? 'Tambah' : route.name === 'section-id-edit' ? 'Edit' : '')
const listLocation = computed(() => ({
  path: '/' + (section.value?.id ?? ''), query: listQuery(route.query, section.value?.filters),
}))
watch(() => route.path, path => {
  mobileOpen.value = false
  if (noticePath.value !== path) noticePath.value = undefined
})

async function reset() {
  if (resetting.value) return
  const destination = editorCrumb.value ? listLocation.value.path : route.path
  resetting.value = true
  try {
    if (destination !== route.path && await router.replace(destination)) return
    staff.reset()
    showReset.value = false
    mobileOpen.value = false
    noticePath.value = destination
  } finally {
    resetting.value = false
  }
}
async function signOut() {
  staff.signOut()
  await navigateTo('/masuk')
}
</script>

<template>
  <div class="workspace">
    <VBtn v-if="mobileOpen" variant="text" class="nav-backdrop" aria-label="Tutup navigasi" @click="mobileOpen = false" />
    <aside class="sidebar" :class="{ 'mobile-open': mobileOpen }" aria-label="Navigasi utama">
      <div class="sidebar-top">
        <NuxtLink to="/" aria-label="Beranda Skolla"><img :src="theme === 'dark' ? '/media/logo-dark.svg' : '/media/logo.svg'" alt="Skolla" width="139" height="30"></NuxtLink>
        <VBtn icon variant="text" class="icon-btn mobile-close" aria-label="Tutup navigasi" @click="mobileOpen = false"><X :size="20" /></VBtn>
      </div>
      <div class="workspace-label">
        <span class="workspace-icon"><Settings2 :size="17" /></span>
        <span><strong>Ruang Staf</strong><small>Dashboard internal</small></span>
      </div>
      <nav class="primary-nav">
        <div v-for="group in groups" :key="group" class="nav-group">
          <p>{{ group }}</p>
          <NuxtLink v-for="item in sections.filter(value => value.group === group)" :key="item.id"
            :to="'/' + item.id" :class="{ 'nav-active': item.id === (section?.id ?? '') && (section || route.path === '/') }" class="nav-link">
            <component :is="item.icon" :size="18" :stroke-width="1.9" />
            <span>{{ item.title }}</span>
            <span v-if="item.id === 'notifikasi' && staff.unread" class="nav-count">{{ staff.unread }}</span>
          </NuxtLink>
        </div>
      </nav>
      <VBtn variant="text" class="reset-button" @click="showReset = true"><RotateCcw :size="16" /> Reset Demo</VBtn>
    </aside>

    <div class="main-frame">
      <header class="topbar">
        <VBtn icon variant="text" class="icon-btn mobile-menu" aria-label="Buka navigasi" :aria-expanded="mobileOpen" @click="mobileOpen = !mobileOpen"><Menu :size="22" /></VBtn>
        <nav class="crumbs" aria-label="Lokasi halaman">
          <NuxtLink to="/" class="crumb-home">Dashboard</NuxtLink>
          <ChevronRight class="crumb-home" :size="14" />
          <template v-if="section && editorCrumb">
            <NuxtLink :to="listLocation" class="crumb-section">{{ section.title }}</NuxtLink>
            <ChevronRight :size="14" />
            <span aria-current="page">{{ editorCrumb }}</span>
          </template>
          <span v-else aria-current="page">{{ section?.title ?? 'Beranda' }}</span>
        </nav>
        <div class="topbar-actions">
          <DashboardThemeToggle />
          <NuxtLink to="/notifikasi" class="icon-btn bell-btn" aria-label="Buka notifikasi"><Bell :size="20" /><i v-if="staff.unread" /></NuxtLink>
          <div class="topbar-divider" />
          <VMenu location="bottom end" :offset="6" :max-height="320" :min-width="190" content-class="staff-menu profile-menu">
            <template #activator="{ props: activator }">
              <VBtn v-bind="activator" variant="text" class="profile-trigger" aria-label="Menu akun">
                <span class="avatar staff-avatar">AS</span>
                <span class="profile-copy"><strong>Admin Skolla</strong><small>Staf Demo</small></span>
                <ChevronDown :size="15" />
              </VBtn>
            </template>
            <VList density="compact" role="menu">
              <VListSubheader>staf@skolla.demo</VListSubheader>
              <VListItem role="menuitem" title="Keluar" @click="signOut"><template #prepend><LogOut :size="16" /></template></VListItem>
            </VList>
          </VMenu>
        </div>
      </header>
      <VMain class="main-content">
        <div v-if="noticePath === route.path" class="success-callout" role="status">
          Data demo berhasil dipulihkan.
          <VBtn icon variant="text" class="icon-btn" aria-label="Tutup pesan" @click="noticePath = undefined"><X :size="16" /></VBtn>
        </div>
        <slot />
      </VMain>
    </div>

    <OverlayPanel v-if="showReset" title="Pulihkan data demo?" compact @close="!resetting && (showReset = false)">
      <div class="drawer-body">
        <p>Perubahan kelas, konten, siswa, dan pilihan berkas di tab ini akan dihapus.</p>
        <p v-if="editorCrumb">Editor akan ditutup dan perubahan yang belum disimpan akan dibuang.</p>
      </div>
      <footer class="drawer-footer">
        <VBtn class="btn" :disabled="resetting" @click="showReset = false">Batal</VBtn>
        <VBtn class="btn danger" :disabled="resetting" @click="reset">Reset Demo</VBtn>
      </footer>
    </OverlayPanel>
  </div>
</template>
