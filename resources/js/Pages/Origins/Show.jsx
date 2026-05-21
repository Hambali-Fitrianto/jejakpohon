import React from 'react'
import { Link, router } from '@inertiajs/react'
import Layout from '../Layout'

export default function OriginsShow({ item }) {
  if (!item) {
    return (
      <Layout title="Origin">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
          <p className="text-sm text-red-600">
            Data origin tidak ditemukan.
          </p>
          <div className="mt-3">
            <Link
              href={route('origins.index')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
            >
              ← Kembali ke daftar Origin
            </Link>
          </div>
        </div>
      </Layout>
    )
  }

  const handleDelete = () => {
    if (!window.confirm('Hapus origin ini? Data ini mungkin digunakan oleh beberapa pohon.')) {
      return
    }

    router.delete(route('origins.destroy', item.id))
  }

  return (
    <Layout title={`Origin: ${item.name}`}>
      <div className="max-w-3xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold truncate">
              Origin: {item.name}
            </h1>
            {item.code && (
              <p className="mt-0.5 text-xs sm:text-sm text-gray-500">
                Kode: <span className="font-mono">{item.code}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={route('origins.index')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
            >
              ← Daftar
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5 md:p-6 space-y-4">
          {/* Detail */}
          <div className="space-y-3 text-sm sm:text-base">
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Nama Origin
              </div>
              <div className="mt-0.5 text-gray-900 font-medium">
                {item.name}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Kode
              </div>
              <div className="mt-0.5 text-gray-900 font-mono">
                {item.code || '—'}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Deskripsi
              </div>
              <div className="mt-0.5 text-gray-800 whitespace-pre-line">
                {item.description && item.description.trim() !== ''
                  ? item.description
                  : '—'}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t flex flex-col sm:flex-row gap-2">
            <Link
              href={route('origins.edit', item.id)}
              className="w-full sm:w-auto inline-flex justify-center px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
            >
              Edit
            </Link>

            <button
              type="button"
              onClick={handleDelete}
              className="w-full sm:w-auto inline-flex justify-center px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
            >
              Hapus
            </button>

            <Link
              href={route('origins.index')}
              className="w-full sm:w-auto inline-flex justify-center px-4 py-2 rounded-lg bg-gray-200 text-sm font-medium text-gray-800 hover:bg-gray-300"
            >
              Kembali
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  )
}
