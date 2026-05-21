// resources/js/Pages/Inspectors/Index.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, router } from '@inertiajs/react'
import Layout from '../Layout'

function classNames(...a) {
  return a.filter(Boolean).join(' ')
}

function formatDateish(v) {
  if (!v) return '-'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString()
}

const GRADIENTS = [
  'from-emerald-500 to-emerald-700',
  'from-sky-500 to-sky-700',
  'from-violet-500 to-violet-700',
  'from-amber-500 to-amber-700',
  'from-rose-500 to-rose-700',
  'from-cyan-500 to-cyan-700',
  'from-indigo-500 to-indigo-700',
  'from-teal-500 to-teal-700',
]

function Avatar({ user, size = 48 }) {
  const idx = useMemo(() => {
    const basis = Number(user?.id ?? 0) || (user?.name?.length ?? 1)
    return Math.abs(basis) % GRADIENTS.length
  }, [user?.id, user?.name])

  const initials = (user?.name || user?.username || '?')
    .split(' ')
    .map(s => s[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className={[
        'grid place-items-center rounded-xl text-white font-semibold',
        'bg-gradient-to-br shadow-inner',
        GRADIENTS[idx],
      ].join(' ')}
      style={{ width: size, height: size }}
    >
      {initials}
    </div>
  )
}

function UserCard({ u, onDelete }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm hover:shadow-md transition">
      <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-8 w-36 h-36 rounded-full bg-emerald-300/30 blur-3xl" />

      <div className="relative p-4">
        {/* header: avatar + nama (klik ke detail) */}
        <div className="flex items-center gap-3">
          <Avatar user={u} />
          <div className="min-w-0">
            <Link
              href={route('inspectors.show', { user: u.id })}
              className="font-semibold text-zinc-900 truncate hover:underline"
              preserveScroll
            >
              {u.name}
            </Link>
            <Link
              href={route('inspectors.show', { user: u.id })}
              className="text-xs text-zinc-500 truncate hover:underline"
              preserveScroll
            >
              @{u.username}
            </Link>
          </div>
        </div>

        {/* info */}
        <div className="mt-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Email:</span>
            {u.email ? (
              <a
                href={`mailto:${u.email}`}
                className="text-emerald-700 hover:underline truncate"
              >
                {u.email}
              </a>
            ) : (
              <span className="text-zinc-400">-</span>
            )}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Created: {formatDateish(u.created_at)}
          </div>
        </div>

        {/* actions: Lihat detail kiri, Edit/Hapus kanan */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <Link
            href={route('inspectors.show', { user: u.id })}
            className="text-emerald-700 text-sm hover:underline"
            preserveScroll
          >
            Lihat detail →
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href={route('inspectors.edit', { user: u.id })}
              className="px-3 py-1.5 rounded-lg border text-sm hover:bg-zinc-50"
              preserveScroll
              preserveState
            >
              Edit
            </Link>
            <button
              onClick={() => onDelete?.(u.id, u.name)}
              className="px-3 py-1.5 rounded-lg border text-sm text-rose-700 hover:bg-rose-50"
            >
              Hapus
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Index({ rows, filters }) {
  const [q, setQ] = useState(filters?.q ?? '')
  const [loading, setLoading] = useState(false)

  // Hindari request pertama jika nilai sama dgn server-props
  const firstRun = useRef(true)
  const initialQ = useRef(filters?.q ?? '')

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      if ((q ?? '').trim() === (initialQ.current ?? '').trim()) return
    }

    const handle = setTimeout(() => {
      setLoading(true)
      router.get(
        route('inspectors.index'),
        { q: q.trim() || undefined, page: 1 },
        {
          preserveState: true,
          replace: true,
          preserveScroll: true,
          only: ['rows', 'filters'],
          onFinish: () => setLoading(false),
        }
      )
    }, 300)

    return () => clearTimeout(handle)
  }, [q])

  const clearQ = () => {
    setQ('')
    router.get(route('inspectors.index'), { page: 1 }, {
      preserveState: false,
      replace: true,
      preserveScroll: true,
      only: ['rows', 'filters'],
    })
  }

  const sortedData = useMemo(() => {
    const arr = [...(rows?.data ?? [])]
    return arr.sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime()
      const tb = new Date(b.created_at || 0).getTime()
      return (isNaN(ta) ? Infinity : ta) - (isNaN(tb) ? Infinity : tb)
    })
  }, [rows?.data])

  // Hapus inspector dengan SweetAlert2
  const del = async (id, name = '') => {
    try {
      const Swal = (await import('sweetalert2')).default

      const res = await Swal.fire({
        title: 'Hapus inspector ini?',
        text: name
          ? `Akun "${name}" akan dihapus permanen.`
          : 'Data yang dihapus tidak bisa dikembalikan.',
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

      router.delete(route('inspectors.destroy', { user: id }), {
        preserveScroll: true,
        only: ['rows', 'filters'],
        onFinish: () => Swal.close(),
      })
    } catch {
      if (confirm('Hapus inspector ini?')) {
        router.delete(route('inspectors.destroy', { user: id }), {
          preserveScroll: true,
          only: ['rows', 'filters'],
        })
      }
    }
  }

  // meta paginator (kalau ada)
  const meta = rows?.meta ?? {
    current_page: rows?.current_page,
    last_page: rows?.last_page,
  }

  return (
    <Layout title="Inspectors">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          {/* HEADER */}
          <div className="px-4 py-3 border-b">
            {/* Judul */}
            <div className="font-medium text-zinc-800">
              Inspectors{' '}
              <span className="text-zinc-400 font-normal">
                ({rows?.total ?? sortedData.length})
              </span>
            </div>

            {/* Toolbar sejajar: Kembali kiri, Invite kanan */}
            <div className="mt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                ← Kembali
              </button>

              <Link
                href={route('inspectors.create')}
                className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm shadow hover:opacity-95"
                preserveScroll
                preserveState
              >
                + Invite Inspector
              </Link>
            </div>

            {/* Search di baris bawah (full width, tetap responsif) */}
            <div className="mt-3 flex items-center gap-2">
              <div className="relative w-full">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>

                <input
                  className="
                    block w-full pl-10 pr-20 py-2 text-sm rounded-lg
                    bg-white text-zinc-900 placeholder-zinc-400
                    border-2 border-zinc-300 shadow-sm
                    focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40
                    outline-none transition
                  "
                  placeholder="Search name / username / email"
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      clearQ()
                    }
                  }}
                  aria-label="Search inspectors"
                />

                {loading && (
                  <div
                    className="absolute right-10 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-zinc-400 border-t-transparent animate-spin"
                    aria-hidden
                  />
                )}

                {!!q && !loading && (
                  <button
                    type="button"
                    onClick={clearQ}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
                    aria-label="Clear search"
                    title="Clear"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* grid of users */}
          <div className="p-4">
            {sortedData.length === 0 ? (
              <div className="py-14 text-center text-zinc-500">
                <div className="text-4xl mb-2">🕵️</div>
                No inspectors found.
                <Link
                  href={route('inspectors.create')}
                  className="ml-2 text-emerald-700 hover:underline"
                  preserveScroll
                  preserveState
                >
                  Invite one →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {sortedData.map(u => (
                  <UserCard key={u.id} u={u} onDelete={del} />
                ))}
              </div>
            )}
          </div>

          {/* pagination (RESPONSIVE) */}
          {(() => {
            const current = Number(meta?.current_page ?? 1)
            const last = Number(
              meta?.last_page ??
                (rows?.links?.length ? rows.links.length - 2 : 1)
            )

            const links = rows?.links ?? []
            const prevLink =
              links.find(
                l =>
                  typeof l.label === 'string' &&
                  l.label.toLowerCase().includes('previous')
              ) || links[0]
            const nextLink =
              links.find(
                l =>
                  typeof l.label === 'string' &&
                  l.label.toLowerCase().includes('next')
              ) || links[links.length - 1]

            return (
              <nav className="border-t bg-zinc-50/50">
                {/* MOBILE: Prev / Page X/Y / Next */}
                <div className="sm:hidden px-3 py-2 flex items-center justify-between gap-2">
                  {prevLink?.url ? (
                    <Link
                      href={prevLink.url}
                      preserveScroll
                      preserveState
                      replace
                      only={['rows', 'filters']}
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
                    Page <b>{isNaN(current) ? 1 : current}</b> /{' '}
                    {isNaN(last) ? 1 : last}
                  </span>

                  {nextLink?.url ? (
                    <Link
                      href={nextLink.url}
                      preserveScroll
                      preserveState
                      replace
                      only={['rows', 'filters']}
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
                <div className="hidden sm:flex flex-wrap gap-2 px-3 py-3 rounded-b-2xl">
                  {(rows?.links ?? []).map((l, i) =>
                    l.url ? (
                      <Link
                        key={`${i}-${l.label}`}
                        href={l.url}
                        preserveScroll
                        preserveState
                        replace
                        only={['rows', 'filters']}
                        className={classNames(
                          'px-3 py-1.5 rounded border text-sm min-w-[40px] text-center',
                          l.active
                            ? 'bg-zinc-800 text-white border-zinc-800'
                            : 'bg-white text-gray-700 hover:bg-zinc-50'
                        )}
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
      </div>
    </Layout>
  )
}
