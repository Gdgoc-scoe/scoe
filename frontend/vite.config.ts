/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  // In development the API is proxied, so the session cookie stays same-origin.
  const target = env.API_PROXY_TARGET || 'http://127.0.0.1:8000'
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      // "@/..." points at src/ (used by shadcn / React Bits Pro components)
      alias: { '@': '/src' },
    },
    server: {
      proxy: {
        '/api': { target, changeOrigin: false },
        '/media': { target, changeOrigin: false },
      },
    },
    preview: {
      proxy: {
        '/api': { target, changeOrigin: false },
        '/media': { target, changeOrigin: false },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  }
})
