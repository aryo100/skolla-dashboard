import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import {
  changeStatus, duplicateEntity, freshData, removeEntity, restoreData, saveEntity, serializeData,
} from '../domain/admin'
import type { AssetKind, EditorRow, Entity, PublishedEntity, Status } from '../domain/types'

const dataKey = 'skolla-admin-data-v1'
const authKey = 'skolla-admin-staff-v1'

function read(key: string): string | null {
  try { return sessionStorage.getItem(key) } catch { return null }
}
function persist(key: string, value: string) {
  try { sessionStorage.setItem(key, value) } catch { /* The current tab can still operate in memory. */ }
}

export const useDashboard = defineStore('dashboard', () => {
  const data = ref(restoreData(read(dataKey)))
  const signedIn = ref(read(authKey) === 'true')
  const fileUrls = reactive<Record<string, string>>({})
  const unread = computed(() => data.value.notifications.filter(item => !item.read).length)

  watch(data, value => persist(dataKey, serializeData(value)), { deep: true, flush: 'post' })
  watch(signedIn, value => persist(authKey, String(value)), { flush: 'sync' })

  function signIn(email: string, password: string) {
    if (email.trim().toLowerCase() !== 'staf@skolla.demo' || password !== 'skolla-demo') return false
    signedIn.value = true
    return true
  }
  function signOut() { signedIn.value = false }
  function fileUrl(id: string, kind: AssetKind) { return fileUrls[id + ':' + kind] }
  function clearFile(id: string, kind: AssetKind) {
    const key = id + ':' + kind
    if (fileUrls[key]) URL.revokeObjectURL(fileUrls[key])
    delete fileUrls[key]
  }
  function rememberFile(id: string, kind: AssetKind, file: File) {
    clearFile(id, kind)
    fileUrls[id + ':' + kind] = URL.createObjectURL(file)
  }
  function remove(entity: Entity, id: string) {
    const result = removeEntity(data.value, entity, id)
    if (result.ok) {
      clearFile(id, 'video')
      clearFile(id, 'document')
    }
    return result
  }
  function reset() {
    for (const key of Object.keys(fileUrls)) {
      const url = fileUrls[key]
      if (url) URL.revokeObjectURL(url)
      delete fileUrls[key]
    }
    data.value = freshData()
    persist(dataKey, serializeData(data.value))
  }
  function markRead(id: string) {
    const row = data.value.notifications.find(item => item.id === id)
    if (row) row.read = true
  }
  function markAllRead() { data.value.notifications.forEach(item => { item.read = true }) }

  return {
    data, signedIn, unread, signIn, signOut, reset, fileUrl, rememberFile, clearFile, markRead, markAllRead,
    save: (entity: Entity, input: EditorRow) => saveEntity(data.value, entity, input),
    remove,
    publish: (entity: PublishedEntity, id: string, status: Status) => changeStatus(data.value, entity, id, status),
    duplicate: (entity: 'quizzes' | 'exams', id: string) => duplicateEntity(data.value, entity, id),
  }
})

