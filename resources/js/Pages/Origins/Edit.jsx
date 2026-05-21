import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function OriginsEdit({ item }) {
  const { errors } = usePage().props
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [form, setForm] = useState({
    name: item?.name ?? '',
    code: item?.code ?? '',
    description: item?.description ?? '',
  })

  const set = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }))

  const inputCls = (name) =>
    `mt-1 w-full max-w-full border rounded-lg px-3 py-2 text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
      errors?.[name]
        ? 'border-red-300 focus:ring-red-200'
        : 'border-zinc-300'
    }`

  const submit = (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    router.post(
      route('origins.update', item.id),
      {
        _method: 'put',
        ...form,
      },
      {
        onFinish: () => setIsSubmitting(false),
      },
    )
  }

  return (
    <Layout title={`Edit Origin: ${item?.name ?? ''}`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-semibold">
            Edit Origin: {item?.name}
          </h1>
          <Link
            href={route('origins.index')}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
          >
            ← Kembali
          </Link>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5 md:p-6">
          <form
            onSubmit={submit}
            className="space-y-4 md:space-y-5 max-w-xl"
          >
            {/* Name */}
            <div>
              <label className="text-sm font-medium text-gray-700">
                Nama Origin *
              </label>
              <input
                type="text"
                className={inputCls('name')}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                required
              />
              {errors?.name && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Code */}
            <div>
              <label className="text-sm font-medium text-gray-700">
                Kode (opsional)
              </label>
              <input
                type="text"
                className={inputCls('code')}
                value={form.code}
                onChange={(e) => set('code', e.target.value)}
                placeholder="Mis. PLT / NAT / DON"
              />
              {errors?.code && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.code}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Boleh dikosongkan. Dipakai kalau mau kode singkat
                konsisten.
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium text-gray-700">
                Deskripsi (opsional)
              </label>
              <textarea
                className={`${inputCls(
                  'description',
                )} min-h-[96px]`}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Catatan tambahan mengenai origin ini…"
              />
              {errors?.description && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.description}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-60"
              >
                {isSubmitting ? 'Menyimpan…' : 'Update'}
              </button>
              <Link
                href={route('origins.index')}
                className="w-full sm:w-auto px-4 py-2 bg-gray-200 rounded-lg text-center text-sm"
              >
                Batal
              </Link>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}
