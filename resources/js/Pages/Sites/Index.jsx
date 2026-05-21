// resources/js/Pages/Sites/Index.jsx
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'
import React, { useEffect, useRef, useState } from 'react'

function CodeBadge({ children }) {
  if (!children) return null
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200">
      {children}
    </span>
  )
}

export default function Index({ rows, filters }) {
  const { auth } = usePage().props
  const [q, setQ] = useState(filters?.q || '')

  // ====== auto search (debounce) hanya untuk q ======
  const debRef = useRef(null)
  useEffect(() => {
    if (debRef.current) clearTimeout(debRef.current)
    debRef.current = setTimeout(() => {
      router.get(
        route('sites.index'),
        { q: (q || '').trim() || undefined },
        {
          preserveState: true,
          preserveScroll: true,
          replace: true,
          only: ['rows', 'filters'],
        }
      )
    }, 400)
    return () => clearTimeout(debRef.current)
  }, [q])

  const submitSearch = (e) => {
    e.preventDefault()
    router.get(
      route('sites.index'),
      { q: (q || '').trim() || undefined },
      {
        preserveState: true,
        replace: true,
        preserveScroll: true,
        only: ['rows','filters'],
      }
    )
  }

  const clearSearch = () => {
    setQ('')
    router.get(
      route('sites.index'),
      {},
      { preserveState: false, replace: true, preserveScroll: true, only: ['rows','filters'] }
    )
  }

  const del = async (id) => {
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

      router.delete(route('sites.destroy', id), {
        preserveScroll: true,
        onFinish: () => Swal.close(),
      })
    } catch {
      if (confirm('Hapus site ini?')) {
        router.delete(route('sites.destroy', id), { preserveScroll: true })
      }
    }
  }

  // meta paginator (kalau ada)
  const meta = rows?.meta ?? {
    current_page: rows?.current_page,
    last_page: rows?.last_page,
  }

  return (
    <Layout title="Sites">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">Sites</h1>
          <Link
            href={route('sites.create')}
            className="shrink-0 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            + Tambah Site
          </Link>
        </div>

        {/* Pencarian */}
        <form onSubmit={submitSearch} className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2">
          <div className="relative w-full sm:max-w-xl">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              className="w-full border-2 border-zinc-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none"
              placeholder="Cari nama / kode / deskripsi…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Cari site"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={clearSearch} className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 w-full sm:w-auto">
              Clear
            </button>
            <button className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 w-full sm:w-auto">
              Cari
            </button>
          </div>
        </form>

        {/* Grid Cards */}
        {rows?.data?.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rows.data.map((s) => (
              <div key={s.id} className="relative rounded-2xl border border-emerald-100 bg-white shadow-sm hover:shadow-md transition">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-emerald-200/40 blur-3xl pointer-events-none" />
                <div className="relative p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm text-emerald-700/80">Nama Site</div>
                      <div className="font-semibold text-emerald-900 truncate">{s.name}</div>
                    </div>
                    <CodeBadge>{s.code}</CodeBadge>
                  </div>

                  <div className="mt-3">
                    <div className="text-xs text-zinc-500 mb-1">Deskripsi</div>
                    <div className="text-sm text-zinc-800">
                      {s.description?.trim() ? s.description : <span className="text-zinc-400">-</span>}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      href={route('sites.show', s.id)}
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
                    >
                      Lihat detail →
                    </Link>
                    <div className="flex items-center gap-2">
                      <Link
                        href={route('sites.edit', s.id)}
                        className="px-2 py-1 rounded border hover:bg-zinc-50"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => del(s.id)}
                        className="px-2 py-1 rounded border text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-14 text-center text-zinc-500">
            <div className="text-4xl mb-2">🗺️</div>
            Belum ada data.
          </div>
        )}

        {/* Pagination (RESPONSIVE) */}
        {(() => {
          const current = Number(meta?.current_page ?? 1)
          const last = Number(
            meta?.last_page ??
            (rows?.links?.length ? rows.links.length - 2 : 1)
          )

          const links = rows?.links ?? []
          const prevLink =
            links.find(l => typeof l.label === 'string' && l.label.toLowerCase().includes('previous')) || links[0]
          const nextLink =
            links.find(l => typeof l.label === 'string' && l.label.toLowerCase().includes('next')) || links[links.length - 1]

          return (
            <nav className="mt-4 sm:mt-6 border-t bg-zinc-50/50 rounded-b-2xl">
              {/* MOBILE: Prev / Page X/Y / Next */}
              <div className="sm:hidden px-3 py-2 flex items-center justify-between gap-2">
                {prevLink?.url ? (
                  <Link
                    href={prevLink.url}
                    preserveScroll
                    preserveState
                    replace
                    only={['rows','filters']}
                    rel="prev"
                    className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-700"
                  >
                    ‹ Prev
                  </Link>
                ) : (
                  <span className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-400 opacity-60 select-none">
                    ‹ Prev
                  </span>
                )}

                <span className="text-sm text-gray-600">
                  Page <b>{isNaN(current) ? 1 : current}</b> / {isNaN(last) ? 1 : last}
                </span>

                {nextLink?.url ? (
                  <Link
                    href={nextLink.url}
                    preserveScroll
                    preserveState
                    replace
                    only={['rows','filters']}
                    rel="next"
                    className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-700"
                  >
                    Next ›
                  </Link>
                ) : (
                  <span className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-400 opacity-60 select-none">
                    Next ›
                  </span>
                )}
              </div>

              {/* DESKTOP: semua link angka */}
              <div className="hidden sm:flex flex-wrap gap-2 px-3 py-3">
                {(rows?.links ?? []).map((l, i) =>
                  l.url ? (
                    <Link
                      key={`${i}-${l.label}`}
                      href={l.url}
                      preserveScroll
                      preserveState
                      replace
                      only={['rows','filters']}
                      className={`px-3 py-1.5 rounded border text-sm min-w-[40px] text-center ${
                        l.active
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-gray-700 hover:bg-zinc-50'
                      }`}
                      dangerouslySetInnerHTML={{ __html: l.label }}
                      aria-current={l.active ? 'page' : undefined}
                    />
                  ) : (
                    <span
                      key={`${i}-${l.label}-disabled`}
                      className="px-3 py-1.5 rounded border text-sm min-w-[40px] text-center opacity-50 pointer-events-none bg-white text-gray-700"
                      dangerouslySetInnerHTML={{ __html: l.label }}
                    />
                  )
                )}
              </div>
            </nav>
          )
        })()}
      </div>
    </Layout>
  )
}
