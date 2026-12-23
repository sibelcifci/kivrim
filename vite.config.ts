import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // GitHub Pages alt klasöründe de çalışsın
  plugins: [react()],
  test: { include: ['tests/*.test.ts'] },
})
