import { defineConfig } from 'vitest/config'
import { geometry } from './scripts/geometry.ts'

// Relative base: the built files work from any folder, such as a GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: process.env['VITEST'] ? [] : [geometry()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, rolldownOptions: { checks: { pluginTimings: false } } },
  test: { include: ['tests/**/*.test.ts'], globalSetup: 'tests/setup.ts' },
})
