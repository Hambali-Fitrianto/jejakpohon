import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

// URL builder untuk thumbnail
function buildImgUrl(r) {
  if (r?.photo_url) return r.photo_url
  if (r?.photo_path) {
    const clean = String(r.photo_path).replace(/^\/?storage\//, '')
    return `/storage/${clean}`
  }
  return null
}

// helper untuk koordinat posisi
function buildPositionLabel(r) {
  if (r?.position_label) return r.position_label

  if (r?.gps_lat != null && r?.gps_lng != null) {
    const lat = Number(r.gps_lat)
    const lng = Number(r.gps_lng)
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      return `${lat.toFixed(7)}, ${lng.toFixed(7)}`
    }
  }
  return null
}

function buildMapsUrl(r) {
  if (r?.gps_lat == null || r?.gps_lng == null) return null
  const lat = Number(r.gps_lat)
  const lng = Number(r.gps_lng)
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null
  return `https://www.google.com/maps?q=${lat},${lng}`
}

function TreeCard({
  r,
  isAdmin,
  isTrash = false,
  onDelete,
  onRestore,
  onForceDelete,
  onImageClick,
  returnUrl, // ✅ return_url untuk semua link keluar dari list
}) {
  const local = r.local_name || '-'
  const img = buildImgUrl(r)
  const positionLabel = buildPositionLabel(r)
  const mapsUrl = buildMapsUrl(r)

  // ✅ ubah: pakai Site/Area, bukan lokasi_desc
  const siteName = r.site_name || ''

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm hover:shadow-md transition">
      {/* dekor */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="absolute -bottom-12 -left-8 w-40 h-40 rounded-full bg-emerald-300/30 blur-3xl" />
      </div>

      {/* thumbnail */}
      {img ? (
        <div className="relative z-10">
          <button
            type="button"
            className="block w-full h-40"
            onClick={() => onImageClick && onImageClick(img)}
          >
            <img
              src={img}
              alt={`Foto ${r.code}`}
              className="w-full h-40 object-cover block rounded-t-2xl"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </button>
        </div>
      ) : (
        <div className="relative z-10 w-full h-10" />
      )}

      {/* konten */}
      <div className="relative z-10 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-zinc-500">ID Number</div>
            <div className="text-lg font-semibold text-emerald-900">{r.code}</div>
          </div>
        </div>

        <div className="mt-3 space-y-3">
          <div className="border rounded-lg p-3 bg-zinc-50/50">
            <div className="text-xs text-zinc-500">Nama Lokal</div>
            <div className="font-medium text-sm">{local}</div>

            <div className="mt-3 rounded-md border bg-white px-2 py-1.5">
              <div className="text-[11px] text-zinc-500">Position</div>
              {positionLabel ? (
                <div className="text-xs mt-0.5 space-y-1">
                  <div className="font-medium">{positionLabel}</div>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline"
                    >
                      Buka di Maps <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className="text-xs text-zinc-400 mt-0.5">
                  Koordinat belum diisi
                </div>
              )}
            </div>

            {/* ✅ ubah label & isi: Site/Area */}
            <div className="mt-3 rounded-md border bg-white px-2 py-1.5">
              <div className="text-[11px] text-zinc-500">Site/Area</div>
              {siteName ? (
                <div className="text-xs mt-0.5">{siteName}</div>
              ) : (
                <div className="text-xs text-zinc-400 mt-0.5">
                  Area belum diisi
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          {/* Di trash, detail mungkin tidak bisa diakses (binding Laravel exclude trashed),
              jadi tombol detail hanya ditampilkan di data aktif */}
          {!isTrash && (
            <Link
              href={route('trees.show', { tree: r.id, return_url: returnUrl })}
              className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
            >
              Lihat detail →
            </Link>
          )}

          {isAdmin && (
            <div className="flex items-center gap-2 ml-auto">
              {!isTrash ? (
                <>
                  <Link
                    href={route('trees.edit', { tree: r.id, return_url: returnUrl })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border hover:bg-zinc-50"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDelete?.(r.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border text-rose-600 hover:bg-rose-50"
                  >
                    Hapus
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onRestore?.(r.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border text-emerald-700 hover:bg-emerald-50"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onForceDelete?.(r.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border text-rose-700 hover:bg-rose-50"
                  >
                    Hapus permanen
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Index({
  rows,
  filters,
  siteOptions,
  localNameOptions = [],
  summary,
}) {
  const { auth } = usePage().props
  const role = String(auth?.user?.role || '').toLowerCase()
  const canManage = ['admin', 'administrator', 'superadmin'].includes(role)
  const canExport = ['admin', 'superadmin', 'viewer'].includes(role)
  const isTrashPage = !!summary?.is_trash
  const baseRouteName = isTrashPage ? 'trees.trash' : 'trees.index'

  const [q, setQ] = useState(filters?.q ?? '')
  const [siteId, setSiteId] = useState(filters?.site_id ?? '')
  const [localName, setLocalName] = useState(filters?.local_name ?? '')
  const [plantedFrom, setPlantedFrom] = useState(filters?.planted_from ?? '')
  const [plantedTo, setPlantedTo] = useState(filters?.planted_to ?? '')
  const [loading, setLoading] = useState(false)

  const [previewSrc, setPreviewSrc] = useState(null)

  const firstRun = useRef(true)
  const initial = useRef({
    q: filters?.q ?? '',
    site_id: filters?.site_id ?? '',
    local_name: filters?.local_name ?? '',
    planted_from: filters?.planted_from ?? '',
    planted_to: filters?.planted_to ?? '',
  })

  // ✅ return_url = URL list saat ini (server-state)
  const currentPage = Number((rows?.meta ?? rows)?.current_page ?? 1)

  const returnUrl = window.location.href
  
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      const same =
        (q ?? '').trim() === (initial.current.q ?? '').trim() &&
        String(siteId ?? '') === String(initial.current.site_id ?? '') &&
        String(localName ?? '') === String(initial.current.local_name ?? '') &&
        String(plantedFrom ?? '') === String(initial.current.planted_from ?? '') &&
        String(plantedTo ?? '') === String(initial.current.planted_to ?? '')
      if (same) return
    }

    const handle = setTimeout(() => {
      setLoading(true)
      const params = {
        q: (q || '').trim() || undefined,
        site_id: siteId || undefined,
        local_name: localName || undefined,
        planted_from: plantedFrom || undefined,
        planted_to: plantedTo || undefined,
        page: 1,
      }
      router.get(route(baseRouteName), params, {
        preserveState: true,
        replace: true,
        preserveScroll: true,
        only: ['rows', 'filters', 'siteOptions', 'localNameOptions', 'summary'],
        onFinish: () => setLoading(false),
      })
    }, 300)

    return () => clearTimeout(handle)
  }, [q, siteId, localName, plantedFrom, plantedTo, baseRouteName])

  const clearFilters = () => {
    setQ('')
    setSiteId('')
    setLocalName('')
    setPlantedFrom('')
    setPlantedTo('')
    router.get(
      route(baseRouteName, { return_url: returnUrl }),
      { page: 1 },
      {
        preserveState: false,
        replace: true,
        preserveScroll: true,
        only: ['rows', 'filters', 'siteOptions', 'localNameOptions', 'summary'],
      },
    )
  }

  // helper get Swal (biar nggak copy-paste logic)
  const getSwalInstance = async () => {
    let Swal = window.Swal
    if (!Swal) {
      try {
        const mod = await import('sweetalert2')
        Swal = mod.default
      } catch (e) {
        console.error('Gagal load SweetAlert2:', e)
        Swal = null
      }
    }
    return Swal
  }

  // ====== HAPUS (soft delete) ======
  const del = async (id) => {
    if (!canManage) return

    const Swal = await getSwalInstance()

    if (!Swal) {
      if (confirm('Hapus pohon ini? Data akan dipindah ke Trash.')) {
        router.delete(route('trees.destroy', { tree: id }), { preserveScroll: true })
      }
      return
    }

    const result = await Swal.fire({
      title: 'Hapus pohon ini?',
      text: 'Data akan dipindah ke Trash dan bisa direstore dari sana.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
    })
    if (!result.isConfirmed) return

    Swal.fire({
      title: 'Menghapus…',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
    })

    router.delete(route('trees.destroy', { tree: id }), {
      preserveScroll: true,
      onError: () => {
        Swal.close()
        Swal.fire({
          icon: 'error',
          title: 'Gagal menghapus',
          text: 'Terjadi kesalahan saat menghapus pohon.',
        })
      },
      onFinish: () => Swal.close(),
    })
  }

  // ====== RESTORE dari Trash ======
  const restore = async (id) => {
    if (!canManage) return

    const Swal = await getSwalInstance()

    if (!Swal) {
      if (confirm('Restore pohon ini? Pohon akan kembali ke data aktif.')) {
        router.post(route('trees.restore', { tree: id }), {}, { preserveScroll: true })
      }
      return
    }

    const result = await Swal.fire({
      title: 'Restore pohon ini?',
      text: 'Pohon akan dikembalikan ke data aktif.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, restore',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#6b7280',
    })
    if (!result.isConfirmed) return

    Swal.fire({
      title: 'Merestore…',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
    })

    router.post(route('trees.restore', { tree: id }), {}, {
      preserveScroll: true,
      onError: () => {
        Swal.close()
        Swal.fire({
          icon: 'error',
          title: 'Gagal restore',
          text: 'Terjadi kesalahan saat merestore pohon.',
        })
      },
      onFinish: () => Swal.close(),
    })
  }

  // ====== HAPUS PERMANEN (force delete) dari Trash ======
  const forceDelete = async (id) => {
    if (!canManage) return

    const Swal = await getSwalInstance()

    if (!Swal) {
      if (confirm('Hapus PERMANEN pohon ini? Data tidak bisa dikembalikan.')) {
        router.delete(route('trees.force-delete', { tree: id }), { preserveScroll: true })
      }
      return
    }

    const result = await Swal.fire({
      title: 'Hapus permanen pohon ini?',
      text: 'Data akan dihapus permanen dan tidak bisa dikembalikan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, hapus permanen',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b7280',
    })
    if (!result.isConfirmed) return

    Swal.fire({
      title: 'Menghapus permanen…',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
    })

    router.delete(route('trees.force-delete', { tree: id }), {
      preserveScroll: true,
      onError: () => {
        Swal.close()
        Swal.fire({
          icon: 'error',
          title: 'Gagal menghapus permanen',
          text: 'Terjadi kesalahan saat menghapus permanen pohon.',
        })
      },
      onFinish: () => Swal.close(),
    })
  }

  // ====== EXPORT EXCEL ======
  const handleExport = async () => {
    const total = summary?.current_total ?? rows?.total ?? 0

    const Swal = await getSwalInstance()
    if (!Swal) return

    const result = await Swal.fire({
      title: 'Export data pohon?',
      html: `
        <div class="text-sm text-gray-600">
          Jumlah data yang akan diexport:
          <b class="text-emerald-700">${total}</b> pohon
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, export',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#059669',
      cancelButtonColor: '#6b7280',
    })

    if (!result.isConfirmed) return

    const url = route('trees.export.excel', {
      q: filters?.q || undefined,
      status: filters?.status || undefined,
      site_id: filters?.site_id || undefined,
      local_name: filters?.local_name || undefined,
      planted_from: filters?.planted_from || undefined,
      planted_to: filters?.planted_to || undefined,
    })

    // 🔥 trigger download
    window.location.href = url
  }

  const closePreview = () => setPreviewSrc(null)

  const totalAll = summary?.total_all ?? rows?.total ?? 0
  const currentTotal = summary?.current_total ?? rows?.total ?? 0

  const searchTermFromServer = (filters?.q ?? '').trim()
  const selectedLocalFromServer = filters?.local_name ?? ''
  const selectedSiteIdFromServer = filters?.site_id ?? ''

  const hasSearchFilter = searchTermFromServer !== ''
  const hasSiteFilter = !!selectedSiteIdFromServer
  const hasLocalFilter = !!selectedLocalFromServer

  const hasDateFilter =
  !!filters?.planted_from || !!filters?.planted_to

  const activeSite = (siteOptions || []).find(
    (s) => String(s.id) === String(selectedSiteIdFromServer),
  )
  const activeSiteName = activeSite?.name ?? null

  const pageTitle = isTrashPage ? 'Trash Pohon' : 'Trees'
  const totalLabel = isTrashPage ? 'Total pohon di Trash' : 'Total pohon terdata'
  const totalAllLabel = isTrashPage ? 'Total di Trash' : 'Total semua pohon terdata'

  return (
    <Layout title={pageTitle}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">{pageTitle}</h1>

          {isAdmin && (
            <div className="flex items-center gap-2">
              {!isTrashPage && (
                <Link
                  href={route('trees.create', { return_url: returnUrl })}
                  className="shrink-0 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                  preserveScroll
                  preserveState
                >
                  + Tambah Pohon
                </Link>
              )}

              <Link
                href={route(isTrashPage ? 'trees.index' : 'trees.trash', { return_url: returnUrl })}
                className={`shrink-0 px-3 py-2 rounded-lg border text-sm ${
                  isTrashPage
                    ? 'bg-white text-gray-700 hover:bg-zinc-50'
                    : 'bg-zinc-100 text-gray-800 hover:bg-zinc-200'
                }`}
                preserveScroll
                preserveState
              >
                {isTrashPage ? '← Data aktif' : 'Trash'}
              </Link>
            </div>
          )}
        </div> */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">{pageTitle}</h1>

          {(canManage || canExport) && (
            <div className="flex items-center gap-2">
              {canManage && !isTrashPage && (
                <Link
                  href={route('trees.create', { return_url: returnUrl })}
                  className="shrink-0 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  + Tambah Pohon
                </Link>
              )}

              {/* ✅ EXPORT EXCEL */}
              {canExport && !isTrashPage && (
                <button
                  type="button"
                  onClick={handleExport}
                  className="shrink-0 px-3 py-2 rounded-lg border text-sm bg-white hover:bg-zinc-50"
                >
                  Export Excel
                </button>
              )}

              <Link
                href={route(isTrashPage ? 'trees.index' : 'trees.trash', { return_url: returnUrl })}
                className={`shrink-0 px-3 py-2 rounded-lg border text-sm ${
                  isTrashPage
                    ? 'bg-white text-gray-700 hover:bg-zinc-50'
                    : 'bg-zinc-100 text-gray-800 hover:bg-zinc-200'
                }`}
              >
                {isTrashPage ? '← Data aktif' : 'Trash'}
              </Link>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm">
          {/* Toolbar */}
          <div className="p-4 border-b space-y-3">
            <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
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
                  className="block w-full pl-10 pr-12 py-2 text-sm rounded-lg bg-white text-zinc-900 placeholder-zinc-400
                             border-2 border-zinc-300 shadow-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none transition"
                  placeholder="Cari: kode / RFID / nama"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Cari pohon"
                />
                {loading && (
                  <div
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-zinc-400 border-t-transparent animate-spin"
                    aria-hidden
                  />
                )}
              </div>

              {/* <div className="flex flex-col md:flex-row gap-2">
                <label className="sr-only">Area</label>
                <select
                  className="w-full md:w-44 border-2 border-zinc-300 rounded-lg px-3 py-2 text-sm
                             focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none"
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  aria-label="Filter area"
                >
                  <option value="">(semua area)</option>
                  {(siteOptions || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <label className="sr-only">Nama Lokal</label>
                <select
                  className="w-full md:w-52 border-2 border-zinc-300 rounded-lg px-3 py-2 text-sm
                             focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  aria-label="Filter nama lokal"
                >
                  <option value="">(semua nama lokal)</option>
                  {(localNameOptions || []).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-zinc-500">Ditanam dari</label>
                  <input
                    type="date"
                    className="w-full md:w-40 border-2 border-zinc-300 rounded-lg px-3 py-2 text-sm
                              focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none"
                    value={plantedFrom}
                    onChange={(e) => setPlantedFrom(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-zinc-500">Sampai</label>
                  <input
                    type="date"
                    className="w-full md:w-40 border-2 border-zinc-300 rounded-lg px-3 py-2 text-sm
                              focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none"
                    value={plantedTo}
                    onChange={(e) => setPlantedTo(e.target.value)}
                  />
                </div>

              </div> */}
              <div className="flex flex-col md:flex-row gap-2 items-end">
                {/* Area */}
                <label className="sr-only">Area</label>
                <select
                  className="w-full md:w-44 h-10 px-3 text-sm rounded-lg
                            border border-zinc-300 bg-white
                            focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30
                            outline-none transition"
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  aria-label="Filter area"
                >
                  <option value="">Semua area</option>
                  {(siteOptions || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                {/* Nama Lokal */}
                <label className="sr-only">Nama Lokal</label>
                <select
                  className="w-full md:w-52 h-10 px-3 text-sm rounded-lg
                            border border-zinc-300 bg-white
                            focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30
                            outline-none transition"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  aria-label="Filter nama lokal"
                >
                  <option value="">Semua nama lokal</option>
                  {(localNameOptions || []).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>

                {/* Filter tanggal tanam (digabung) */}
                <div className="flex flex-col">
                  <span className="text-[11px] text-zinc-500 mb-1">Tanggal tanam/Inventory</span>

                  <div
                    className="flex items-center gap-2 h-10 px-3 rounded-lg
                              border border-zinc-300 bg-white
                              focus-within:border-emerald-500
                              focus-within:ring-2 focus-within:ring-emerald-500/30"
                  >
                    <input
                      type="date"
                      className="text-sm outline-none border-none bg-transparent w-[130px]"
                      value={plantedFrom}
                      onChange={(e) => setPlantedFrom(e.target.value)}
                    />

                    <span className="text-zinc-400 text-sm">–</span>

                    <input
                      type="date"
                      className="text-sm outline-none border-none bg-transparent w-[130px]"
                      value={plantedTo}
                      onChange={(e) => setPlantedTo(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-10 px-4 rounded-lg border bg-white text-gray-700"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Ringkasan jumlah pohon */}
            <div className="text-xs sm:text-sm text-zinc-600 flex flex-wrap items-center gap-2">
              {hasSearchFilter || hasSiteFilter || hasLocalFilter || hasDateFilter ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-100">
                    Menampilkan <b className="mx-1">{currentTotal}</b> pohon
                    {hasSearchFilter && (
                      <>
                        {' '}
                        untuk pencarian
                        <span className="mx-1 font-semibold">
                          &quot;{searchTermFromServer}&quot;
                        </span>
                      </>
                    )}
                    {hasSiteFilter && activeSiteName && (
                      <>
                        {' '}
                        di area
                        <span className="mx-1 font-semibold">{activeSiteName}</span>
                      </>
                    )}
                    {hasLocalFilter && (
                      <>
                        {' '}
                        dengan nama lokal
                        <span className="mx-1 font-semibold">
                          &quot;{selectedLocalFromServer}&quot;
                        </span>
                      </>
                    )}
                    {hasDateFilter && (
                      <>
                        {' '}
                        dengan tanggal
                        <span className="mx-1 font-semibold">
                          {filters?.planted_from || '…'} – {filters?.planted_to || '…'}
                        </span>
                      </>
                    )}
                  </span>
                  <span className="text-xs text-zinc-500">
                    ({totalAllLabel}: <b>{totalAll}</b>)
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-50 text-zinc-700 border border-zinc-200">
                  {totalLabel}: <b className="ml-1">{totalAll}</b> pohon
                </span>
              )}
            </div>
          </div>

          {/* List */}
          <div className="p-4">
            {rows?.data?.length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {rows.data.map((r) => (
                  <TreeCard
                    key={r.id}
                    r={r}
                    isAdmin={canManage}
                    isTrash={isTrashPage}
                    onDelete={del}
                    onRestore={restore}
                    onForceDelete={forceDelete}
                    onImageClick={(src) => setPreviewSrc(src)}
                    returnUrl={returnUrl}
                  />
                ))}
              </div>
            ) : (
              <div className="py-14 text-center text-zinc-500">
                <div className="text-4xl mb-2">🌳</div>
                Tidak ada data.
              </div>
            )}
          </div>

          {/* Pagination */}
          {(() => {
            const current = Number((rows?.meta ?? rows)?.current_page ?? 1)
            const last = Number(
              (rows?.meta ?? rows)?.last_page ??
                (rows?.links?.length ? rows.links.length - 2 : 1),
            )

            const links = rows?.links ?? []
            const prevLink =
              links.find(
                (l) =>
                  typeof l.label === 'string' &&
                  l.label.toLowerCase().includes('previous'),
              ) || links[0]
            const nextLink =
              links.find(
                (l) =>
                  typeof l.label === 'string' &&
                  l.label.toLowerCase().includes('next'),
              ) || links[links.length - 1]

            return (
              <nav className="border-t bg-zinc-50/50 rounded-b-2xl">
                {/* MOBILE */}
                <div className="sm:hidden px-3 py-2 flex items-center justify-between gap-2">
                  {prevLink?.url ? (
                    <Link
                      href={prevLink.url}
                      preserveScroll
                      preserveState
                      replace
                      only={['rows', 'filters', 'siteOptions', 'localNameOptions', 'summary']}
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
                      only={['rows', 'filters', 'siteOptions', 'localNameOptions', 'summary']}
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

                {/* DESKTOP */}
                <div className="hidden sm:flex flex-wrap gap-2 px-3 py-3">
                  {(rows?.links ?? []).map((l, i) =>
                    l.url ? (
                      <Link
                        key={`${i}-${String(l.label)}`}
                        href={l.url}
                        preserveScroll
                        preserveState
                        replace
                        only={['rows', 'filters', 'siteOptions', 'localNameOptions', 'summary']}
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
                        key={`${i}-${String(l.label)}-disabled`}
                        className="px-3 py-1.5 rounded border text-sm min-w-[40px] text-center opacity-50 pointer-events-none bg-white text-gray-700"
                        dangerouslySetInnerHTML={{ __html: l.label }}
                      />
                    ),
                  )}
                </div>
              </nav>
            )
          })()}
        </div>
      </div>

      {/* MODAL PREVIEW FOTO */}
      {previewSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          onClick={closePreview}
        >
          <div
            className="relative bg-transparent max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closePreview}
              className="absolute -top-8 right-0 text-white text-2xl font-semibold"
            >
              ×
            </button>
            <img
              src={previewSrc}
              alt="Preview"
              className="max-h-[80vh] w-auto mx-auto rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </Layout>
  )
}
