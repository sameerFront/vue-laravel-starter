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
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      // Behind nginx the browser talks to the public port, not 5173.
      hmr: env.VITE_HMR_CLIENT_PORT ? { clientPort: Number(env.VITE_HMR_CLIENT_PORT) } : undefined,
      // Bind-mounted sources on Windows/macOS don't emit file events inside Docker.
      watch: env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
      proxy,
    },
  }
})
