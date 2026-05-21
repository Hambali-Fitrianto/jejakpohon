import React, { useEffect, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

function Pagination({ meta, links }) {
  if (!links || links.length <= 3) return null

  return (
    <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
      <div className="text-gray-600">
        Menampilkan{' '}
        <span className="font-semibold">
          {meta.from ?? 0}–{meta.to ?? 0}
        </span>{' '}
        dari{' '}
        <span className="font-semibold">
          {meta.total ?? 0}
        </span>{' '}
        origin
      </div>

      <div className="inline-flex flex-wrap gap-1">
        {links.map((link, i) => {
          if (!link.url) {
            return (
              <span
                key={i}
                className="px-2.5 py-1.5 rounded border text-gray-400 text-xs"
                dangerouslySetInnerHTML={{ __html: link.label }}
              />
            )
          }

          return (
            <Link
              key={i}
              href={link.url}
              preserveScroll
              className={`px-2.5 py-1.5 rounded border text-xs ${
                link.active
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
              dangerouslySetInnerHTML={{ __html: link.label }}
            />
          )
        })}
      </div>
    </div>
  )
}

export default function OriginsIndex() {
  const { rows, filters, errors } = usePage().props

  const [search, setSearch] = useState(filters?.q ?? '')

  // submit search
  const submitSearch = (e) => {
    e?.preventDefault?.()

    router.get(
      route('origins.index'),
      { q: search || '' },
      {
        preserveState: true,
        preserveScroll: true,
        replace: true,
      },
    )
  }

  // ENTER pada input juga jalanin search
  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      submitSearch(e)
    }
  }

  const handleDelete = (origin) => {
    const confirmSwal = async () => {
      try {
        const Swal = (await import('sweetalert2')).default
        const res = await Swal.fire({
          title: 'Hapus origin?',
          text: `Origin "${origin.name}" akan dihapus.`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Ya, hapus',
          cancelButtonText: 'Batal',
          confirmButtonColor: '#dc2626',
          cancelButtonColor: '#6b7280',
        })
        if (res.isConfirmed) {
          router.delete(route('origins.destroy', origin.id), {
            preserveScroll: true,
          })
        }
      } catch {
        if (window.confirm(`Hapus origin "${origin.name}"?`)) {
          router.delete(route('origins.destroy', origin.id), {
            preserveScroll: true,
          })
        }
      }
    }

    confirmSwal()
  }

  const inputCls = (invalid) =>
    `w-full border rounded-lg px-3 py-2 text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
      invalid ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300'
    }`

  const items = rows?.data ?? []

  return (
    <Layout title="Origins (Master Asal)">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold">
              Origins (Master Asal)
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Master daftar asal pohon (Planted / Natural / Donation, dll).
            </p>
          </div>

          <Link
            href={route('origins.create')}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium shadow-sm hover:bg-emerald-700"
          >
            + Tambah Origin
          </Link>
        </div>

        {/* Card utama */}
        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5 md:p-6">
          {/* Filter/search bar */}
          <form
            onSubmit={submitSearch}
            className="mb-4 flex flex-col sm:flex-row gap-3 sm:items-end"
          >
            <div className="flex-1 min-w-0">
              <label className="text-xs font-medium text-gray-600">
                Pencarian
              </label>
              <input
                type="text"
                className={inputCls(errors?.q)}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Cari berdasarkan nama, kode, atau deskripsi…"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
              >
                Cari
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  router.get(
                    route('origins.index'),
                    {},
                    {
                      preserveState: false,
                      preserveScroll: true,
                      replace: true,
                    },
                  )
                }}
                className="px-4 py-2 rounded-lg border text-sm text-gray-700 bg-white hover:bg-gray-50"
              >
                Reset
              </button>
            </div>
          </form>

          {/* Tabel */}
          <div className="overflow-x-auto rounded-lg border">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700 w-16">
                    #
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">
                    Nama
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700 w-32">
                    Kode
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">
                    Deskripsi
                  </th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700 w-32">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-6 text-center text-gray-500 text-sm"
                    >
                      Belum ada origin yang tercatat.
                    </td>
                  </tr>
                )}

                {items.map((origin, idx) => (
                  <tr
                    key={origin.id}
                    className={
                      idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'
                    }
                  >
                    <td className="px-3 py-2 align-top text-gray-500">
                      {(rows.from ?? 1) + idx}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="font-medium text-gray-900">
                        {origin.name}
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top text-gray-700">
                      {origin.code || '—'}
                    </td>
                    <td className="px-3 py-2 align-top text-gray-600">
                      {origin.description ? (
                        <span className="line-clamp-2">
                          {origin.description}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={route('origins.edit', origin.id)}
                          className="px-2 py-1 rounded border text-xs text-gray-700 bg-white hover:bg-gray-50"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="px-2 py-1 rounded border text-xs text-red-700 bg-white hover:bg-red-50"
                          onClick={() => handleDelete(origin)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {rows && (
            <Pagination
              meta={{
                from: rows.from,
                to: rows.to,
                total: rows.total,
              }}
              links={rows.links}
            />
          )}
        </div>
      </div>
    </Layout>
  )
}
