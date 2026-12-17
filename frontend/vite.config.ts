import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // When the dev server runs outside Docker, proxy backend paths to it so the
  // SPA and the API stay on one origin (required by Sanctum cookie auth).
  const proxyTarget = env.VITE_PROXY_TARGET
  const proxy = proxyTarget
    ? Object.fromEntries(
        ['/api', '/sanctum', '/storage'].map((path) => [path, { target: proxyTarget, changeOrigin: false }]),
      )
    : undefined

  return {
    plugins: [vue(), tailwindcss(), vueDevTools()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      // ApexCharts is one ~670 kB (≈195 kB gzip) module that can't be split
      // further. It's already its own chunk, loaded only when the dashboard
      // renders a chart (components/dashboard/LazyApexChart.ts), so it never
      // blocks first paint. 700 kB clears it while still flagging any other
      // chunk that grows past it (the main entry is ~310 kB today).
      chunkSizeWarningLimit: 700,
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      // Compile the shell and pages at startup, so the first visit to each
      // page doesn't sit on a blank screen while Vite transforms it on demand.
      warmup: {
        clientFiles: ['./src/main.ts', './src/layouts/*.vue', './src/pages/**/*.vue'],
      },
      // Behind nginx the browser talks to the public port, not 5173.
      hmr: env.VITE_HMR_CLIENT_PORT ? { clientPort: Number(env.VITE_HMR_CLIENT_PORT) } : undefined,
      // Bind-mounted sources on Windows/macOS don't emit file events inside Docker.
      watch: env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
      proxy,
    },
  }
})
