import type { DashboardTheme } from '~/domain/theme'

export function useDashboardTheme() {
  return useState<DashboardTheme>('dashboard-theme', () =>
    import.meta.client && document.documentElement.dataset.dashboardTheme === 'light' ? 'light' : 'dark',
  )
}
