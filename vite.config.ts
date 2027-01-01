import { defineConfig } from 'vitest/config'

// Relative base: the built files work from any folder, such as a GitHub Pages sub-path.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  test: { include: ['tests/**/*.test.ts'] },
})
