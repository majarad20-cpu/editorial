import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// base relativa: la carpeta dist funciona en cualquier hosting, también en un subdirectorio.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { rollupOptions: { input: ['index.html', 'maqueta.html'] }, chunkSizeWarningLimit: 1500 },
  test: { environment: 'jsdom', include: ['pruebas/**/*.test.ts'] },
})
