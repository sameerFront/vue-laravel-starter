import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig((env) =>
  mergeConfig(
    viteConfig(env),
    defineConfig({
      test: {
        environment: 'jsdom',
        exclude: [...configDefaults.exclude, 'e2e/**'],
        root: fileURLToPath(new URL('./', import.meta.url)),
        restoreMocks: true,
        setupFiles: ['./src/__tests__/setup.ts'],
        coverage: {
          provider: 'v8',
          include: ['src/**/*.{ts,vue}', 'scripts/**/*.ts'],
          exclude: [
            'src/main.ts',
            'src/router/index.ts',
            // Vendored shadcn-vue primitives (generated); our RTL/variant behaviour is still tested.
            'src/components/ui/**',
            '**/__tests__/**',
            '**/*.d.ts',
          ],
          reporter: ['text', 'html', 'lcov'],
          thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
        },
      },
    }),
  ),
)
