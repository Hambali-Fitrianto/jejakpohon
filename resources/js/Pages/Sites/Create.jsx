import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function Create() {
  const { errors = {} } = usePage().props
  const [form, setForm] = useState({ name: '', code: '', description: '' })
  const [pending, setPending] = useState(false)

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setPending(true)
    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      description: form.description.trim() || null,
    }
    router.post(route('sites.store'), payload, {
      preserveScroll: true,
      onFinish: () => setPending(false),
    })
  }

  const reset = () => setForm({ name: '', code: '', description: '' })

  return (
    <Layout title="Tambah Site">
      <div className="max-w-3xl mx-auto">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Tambah Site</h1>
          <Link href={route('sites.index')} className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50">
            ← Kembali
          </Link>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 text-sm bg-emerald-50/70 text-emerald-900 border-b font-medium">
            Form Site Baru
          </div>

          <form onSubmit={submit} className="p-5 grid gap-4">
            {/* Nama */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-emerald-900">
                Nama <span className="text-rose-600">*</span>
              </label>
              <input
                id="name"
                type="text"
                maxLength={191}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${errors.name ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                                 : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'}`}
                placeholder="Contoh: Area Utama"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                aria-invalid={!!errors.name}
                autoFocus
                required
              />
              <div className="mt-1 text-xs text-zinc-500">{form.name.length}/191</div>
              {errors.name && <p className="mt-1 text-sm text-rose-600">{errors.name}</p>}
            </div>

            {/* Kode */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="code" className="block text-sm font-medium text-emerald-900">Kode</label>
                <div className="text-xs text-zinc-500">{(form.code || '').length}/50</div>
              </div>
              <input
                id="code"
                type="text"
                maxLength={50}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${errors.code ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                                 : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'}`}
                placeholder="Opsional (mis. A-01)"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                aria-invalid={!!errors.code}
              />
              {errors.code && <p className="mt-1 text-sm text-rose-600">{errors.code}</p>}
            </div>

            {/* Deskripsi */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="description" className="block text-sm font-medium text-emerald-900">Deskripsi</label>
                <div className="text-xs text-zinc-500">{(form.description || '').length}</div>
              </div>
              <textarea
                id="description"
                rows={4}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${errors.description ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                                       : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'}`}
                placeholder="Keterangan lokasi, akses, catatan khusus, dll."
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                aria-invalid={!!errors.description}
              />
              {errors.description && <p className="mt-1 text-sm text-rose-600">{errors.description}</p>}
            </div>

            {/* Aksi */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={reset}
                disabled={pending}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={pending || !form.name.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60"
              >
                {pending && <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden />}
                Simpan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}
