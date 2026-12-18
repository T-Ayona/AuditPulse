import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import { useThemeStore } from './store/themeStore'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
})

function ThemedToaster() {
  const theme = useThemeStore((s) => s.theme)
  const isLight = theme === 'light'
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: isLight ? '#ffffff' : '#0f1930',
          color: isLight ? '#0f172a' : '#f1f5f9',
          border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(148,163,184,0.22)',
          borderRadius: '10px',
          fontSize: '13.5px',
          boxShadow: isLight ? '0 10px 30px rgba(15,23,42,0.12)' : '0 10px 30px rgba(0,0,0,0.45)',
        },
        success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
        error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
      }}
    />
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ThemedToaster />
    </QueryClientProvider>
  </React.StrictMode>,
)
