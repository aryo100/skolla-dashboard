export default defineNuxtRouteMiddleware(to => {
  if (import.meta.server) return
  const staff = useDashboard()
  if (['/masuk', '/login'].includes(to.path.replace(/\/+$/, ''))) {
    if (staff.signedIn) return navigateTo('/')
  } else if (!staff.signedIn) {
    return navigateTo({ path: '/masuk', query: to.path === '/' ? {} : { lanjut: to.fullPath } })
  }
})

