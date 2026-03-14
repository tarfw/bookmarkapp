import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/queryClient'
import { router } from './router'
import { initDB } from './lib/db'
import { initEmbeddingModel } from './lib/embedding'
import './index.css'

// Initialize once at module load
initDB()
initEmbeddingModel().catch((err) => {
  console.error('Failed to initialize embedding model:', err)
})

// Render app
const rootElement = document.getElementById('root')!
const root = ReactDOM.createRoot(rootElement)
root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
)
