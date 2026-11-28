import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import { id } from 'vuetify/locale'

export default defineNuxtPlugin({
  name: 'dashboard-vuetify',
  order: 0,
  setup(nuxtApp) {
    nuxtApp.hook('vuetify:before-create', ({ vuetifyOptions }) => {
      vuetifyOptions.icons = { defaultSet: 'svg', aliases, sets: { svg: mdi } }
      vuetifyOptions.locale = { locale: 'id', fallback: 'en', messages: { id } }
    })
  },
})
