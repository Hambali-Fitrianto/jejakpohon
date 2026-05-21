import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function Edit({ item }) {
  const { errors = {} } = usePage().props
  const [form, setForm] = useState({
    name: item.name || '',
    code: item.code || '',
    description: item.description || '',
  })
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
    router.put(route('sites.update', item.id), payload, {
      preserveScroll: true,
      onFinish: () => setPending(false),
    })
  }

  const del = async () => {
    try {
      const Swal = (await import('sweetalert2')).default

      const res = await Swal.fire({
        title: 'Hapus site ini?',
        text: 'Data yang dihapus tidak bisa dikembalikan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
      })
      if (!res.isConfirmed) return

      Swal.fire({
        title: 'Menghapus…',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => Swal.showLoading(),
      })

      router.delete(route('sites.destroy', item.id), {
        onFinish: () => Swal.close(),
      })
    } catch {
      if (confirm('Hapus site ini?')) router.delete(route('sites.destroy', item.id))
    }
  }

  return (
    <Layout title={`Edit Site: ${item.name}`}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Edit Site</h1>
          <div className="flex items-center gap-2">
            <Link href={route('sites.index')} className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50">
              ← Kembali
            </Link>
            <button onClick={del} className="px-3 py-2 rounded-lg border text-rose-600 hover:bg-rose-50">
              Hapus
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 text-sm bg-emerald-50/70 text-emerald-900 border-b font-medium">
            Perbarui Informasi Site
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
                placeholder="Nama site"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                aria-invalid={!!errors.name}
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
                placeholder="Keterangan tambahan…"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                aria-invalid={!!errors.description}
              />
              {errors.description && <p className="mt-1 text-sm text-rose-600">{errors.description}</p>}
            </div>

            {/* Aksi */}
            <div className="pt-2 flex items-center gap-2">
              <Link
                href={route('sites.show', item.id)}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={pending || !form.name.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60"
              >
                {pending && <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden />}
                Update
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}
