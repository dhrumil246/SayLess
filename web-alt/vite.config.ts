import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In dev, /api is proxied to B's FastAPI service (default http://localhost:8000).
// Override with API_PROXY_TARGET=... npm run dev
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174, // web/ uses 5173, so both apps can run at once
    proxy: {
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:8000',
    },
  },
})
