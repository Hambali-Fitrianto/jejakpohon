import React from 'react'
import { createRoot } from 'react-dom/client'
import { createInertiaApp } from '@inertiajs/react'
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers'

// ---------- Ziggy (agar bisa pakai route() di React) ----------
import { route as ziggyRoute } from 'ziggy-js'
if (typeof window !== 'undefined') {
  window.route = (name, params, absolute) =>
    ziggyRoute(name, params, absolute, window.Ziggy) // pastikan @routes ada di layout blade
}
// ---------------------------------------------------------------

createInertiaApp({
  title: (title) => (title ? `${title} — RFID Pohon` : 'RFID Pohon'),

  progress: {
    color: '#10b981',
    includeCSS: true,
    showSpinner: false,
  },

  // ⬇️ penting: JANGAN eager. Ini yang bikin code-splitting per halaman.
  resolve: (name) =>
    resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),

  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />)
  },
})
