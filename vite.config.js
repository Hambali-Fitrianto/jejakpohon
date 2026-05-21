import { defineConfig } from 'vite'
import laravel from 'laravel-vite-plugin'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    laravel({
      input: ['resources/js/app.jsx'],
      refresh: true,
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
      // 'ziggy': fileURLToPath(new URL('./vendor/tightenco/ziggy/dist/index.es.js', import.meta.url)),
    },
  },
  build: {
    // pecah vendor agar app-*.js tidak gemuk
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-inertia': ['@inertiajs/react', '@inertiajs/core'],
          // kalau kamu import sweetalert2 normal (bukan dynamic), ini bantu split:
          'sweetalert2': ['sweetalert2'],
        },
      },
    },
    chunkSizeWarningLimit: 1024, // opsional: naikkan ambang warning jadi 1MB
  },
  // buang console/debugger di produksi (kecilkan bundle)
  esbuild: { drop: ['console', 'debugger'] },

  // Opsional: matikan overlay error
  // server: { hmr: { overlay: false } },
})
