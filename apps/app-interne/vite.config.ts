import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_ERP_')

  return {
    plugins: [react()],
    server: {
      port: 5180,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.VITE_ERP_API_ORIGIN || 'http://localhost:3005',
          changeOrigin: true,
        },
      },
    },
  }
})
