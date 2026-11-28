import { sections } from './app/domain/sections'
import { authoringSection } from './app/domain/authoring'
import { dashboardThemeKey } from './app/domain/theme'

const authoringRoutes = sections.filter(section => authoringSection(section.id, 'create')).map(section => '/' + section.id + '/baru')

const outlinedField = { variant: 'outlined', density: 'compact', hideDetails: true }
const selectField = {
  ...outlinedField,
  itemColor: 'primary',
  menuProps: { maxHeight: 320, offset: 6, contentClass: 'staff-menu' },
  listProps: { density: 'compact' },
}

export default defineNuxtConfig({
  compatibilityDate: '2025-08-01',
  ssr: false,
  devtools: { enabled: false },
  modules: ['@pinia/nuxt', 'vuetify-nuxt-module'],
  vuetify: {
    moduleOptions: { importComposables: false },
    vuetifyOptions: {
      icons: false,
      theme: {
        defaultTheme: 'skollaDark',
        themes: {
          skollaDark: {
            dark: true,
            colors: {
              primary: '#5cdaef', 'on-primary': '#082333', secondary: '#b1c7e0',
              background: '#0e1622', surface: '#151f2e', 'on-surface': '#d6e1ee',
              error: '#ff9ca7', success: '#82e3bb',
            },
          },
          skollaLight: {
            dark: false,
            colors: {
              primary: '#066da4', secondary: '#122449', background: '#f4f7fb',
              surface: '#ffffff', error: '#ba3039', success: '#126e51',
            },
          },
        },
      },
      defaults: {
        VBtn: { variant: 'flat', ripple: false },
        VCard: { elevation: 0 },
        VTextField: outlinedField,
        VTextarea: outlinedField,
        VSelect: selectField,
        VAutocomplete: selectField,
        VFileInput: outlinedField,
        VCheckbox: { density: 'compact', color: 'primary', hideDetails: true },
        VRadioGroup: { density: 'compact', color: 'primary', hideDetails: true },
      },
    },
  },
  css: ['~/assets/dashboard.css', '~/assets/auth.css'],
  app: {
    head: {
      title: 'Skolla | Dashboard Internal',
      htmlAttrs: { lang: 'id' },
      meta: [
        { name: 'description', content: 'Kelola kelas dan konten belajar Skolla.' },
        { name: 'theme-color', content: '#0e1622' },
      ],
      script: [{
        innerHTML: "try{document.documentElement.dataset.dashboardTheme=sessionStorage.getItem('" + dashboardThemeKey + "')==='light'?'light':'dark'}catch{}",
      }],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg', sizes: 'any' }],
    },
  },
  nitro: {
    prerender: {
      routes: [
        ...authoringRoutes,
        '/', '/masuk', '/kelas', '/mata-pelajaran', '/topik', '/siswa', '/jadwal', '/modul',
        '/bank-soal', '/kuis', '/tryout', '/kelas-live', '/paket', '/voucher', '/notifikasi', '/laporan',
      ],
    },
  },
})
