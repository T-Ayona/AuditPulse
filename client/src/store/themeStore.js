import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const applyTheme = (theme) => {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme)
  }
}

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'dark',
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark'
        applyTheme(next)
        set({ theme: next })
      },
    }),
    {
      name: 'audit-capa-theme',
      onRehydrateStorage: () => (state) => {
        applyTheme(state?.theme || 'dark')
      },
    }
  )
)

// Apply immediately on module load to avoid theme flash
try {
  const saved = JSON.parse(localStorage.getItem('audit-capa-theme') || '{}')
  applyTheme(saved?.state?.theme || 'dark')
} catch (_) {
  applyTheme('dark')
}
