// resources/js/Pages/Trees/Show.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { usePage, Link } from '@inertiajs/react'
import Layout from '../Layout'

/** Format tanggal-time aman */
const fmtDT = (iso) => {
  if (!iso) return '–'
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return String(iso)
  }
}

/** fixed number (2 desimal) + fallback '-' */
const fmtNum = (n, digits = 2) => {
  if (n === null || n === undefined || n === '') return '–'
  const v = Number(n)
  if (Number.isNaN(v)) return '–'
  return v.toFixed(digits)
}

/** Build URL gambar dari field *_url atau *_path (relative) */
const buildImgUrl = (url, path) => {
  if (url) return url
  if (path) return `/storage/${String(path).replace(/^\/?storage\//, '')}`
  return null
}

/** Mapping TLI → label & warna (badge) */
const tliInfo = (val) => {
  if (val === null || val === undefined || val === '') {
    return {
      label: 'Tidak dihitung',
      className: 'bg-gray-50 text-gray-600 border-gray-200',
    }
  }
  const n = Number(val)
  if (Number.isNaN(n)) {
    return {
      label: 'Tidak dihitung',
      className: 'bg-gray-50 text-gray-600 border-gray-200',
    }
  }

  if (n < 5) {
    return {
      label: 'Sehat',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }
  }
  if (n < 10) {
    return {
      label: 'Kerusakan ringan',
      className: 'bg-sky-50 text-sky-700 border-sky-200',
    }
  }
  if (n < 15) {
    return {
      label: 'Kerusakan sedang',
      className: 'bg-amber-50 text-amber-700 border-amber-200',
    }
  }
  return {
    label: 'Kerusakan berat',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  }
}

/** Ambil query param */
const getQueryParam = (key) => {
  try {
    return new URLSearchParams(window.location.search).get(key)
  } catch {
    return null
  }
}

export default function Show({ item }) {
  const page = usePage()
  const { auth } = page.props
  const role = String(auth?.user?.role || '').toLowerCase()
  const isAdmin = role === 'admin'
  const isInspector = role === 'inspector'

  const meta = item?.meta || {}
  const canEdit = !!meta.can_edit
  const canLog = !!meta.can_log
  const canManageTasks = !!meta.can_manage_tasks

  // ✅ return_url: prioritas query param, lalu meta, lalu fallback
  const returnUrl = useMemo(() => {
    const q = getQueryParam('return_url')
    const fromMeta = meta?.return_url || meta?.returnUrl
    return q || fromMeta || null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta?.return_url, meta?.returnUrl])

  const backHref = returnUrl || route('trees.index')

  const logs = Array.isArray(item?.logs) ? item.logs : []
  // latest_log dikirim dari controller; fallback ke logs[0] kalau perlu
  const latestLog = item?.latest_log || logs[0] || null

  // Biomassa terakhir (bisa dari log / master) dari controller
  const biomassLatest = item?.biomass_latest || null
  const biomassSourceLabel = biomassLatest
    ? biomassLatest.source === 'log'
      ? 'log terakhir'
      : 'data master pohon'
    : null

  // Foto utama pohon (jika ada)
  const photoSrc = buildImgUrl(item?.photo_url, item?.photo_path)

  // Task aktif (semua & milik user)
  const activeTasks = Array.isArray(item?.active_tasks) ? item.active_tasks : []
  const myActiveTasks = Array.isArray(item?.my_active_tasks)
    ? item.my_active_tasks
    : []

  // ===== Lightbox (untuk semua gambar di halaman ini) =====
  const [lightboxSrc, setLightboxSrc] = useState(null)
  const lightboxOpen = !!lightboxSrc
  useEffect(() => {
    const prev = document.body.style.overflow
    const onKey = (e) => e.key === 'Escape' && setLightboxSrc(null)
    if (lightboxOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKey)
    }
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [lightboxOpen])

  // ===== Modal detail IK (multi kombinasi per log) =====
  const [ikDetail, setIkDetail] = useState({
    open: false,
    items: [],
    logId: null,
  })

  return (
    <Layout title={`Detail Pohon: ${item?.code || '-'}`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header – selalu sejajar */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-lg sm:text-xl md:text-2xl font-semibold truncate">
            Detail Pohon: {item?.code || '-'}
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            {(canLog || isInspector) && (
              <Link
                href={route('my.tasks')}
                data={{ return_url: backHref }}
                className="inline-flex items-center px-3 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Task Saya
              </Link>
            )}

            {canEdit && (
              <Link
                href={route('trees.edit', { tree: item?.id })}
                data={{ return_url: backHref }}
                className="inline-flex items-center px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50"
              >
                Edit
              </Link>
            )}

            <Link
              href={backHref}
              className="inline-flex items-center px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50"
            >
              Kembali
            </Link>
          </div>
        </div>

        {/* Dua kolom responsif */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
          {/* Info utama */}
          <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
            <div className="text-sm text-gray-500">Kode</div>
            <div className="font-semibold text-base sm:text-lg break-words">
              {item?.code || '-'}
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">RFID:</span>{' '}
                {item?.rfid_tag || '-'}
              </div>
              <div>
                <span className="text-gray-500">Status:</span>{' '}
                {item?.status_label || item?.status || '-'}
              </div>

              <div>
                <span className="text-gray-500">Nama Lokal:</span>{' '}
                {item?.local_name || '-'}
              </div>
              <div className="italic">
                <span className="text-gray-500 not-italic">Ilmiah:</span>{' '}
                {item?.scientific_name || '-'}
              </div>

              <div>
                <span className="text-gray-500">Family:</span>{' '}
                {item?.family || '-'}
              </div>
              <div>
                <span className="text-gray-500">Genus:</span>{' '}
                {item?.genus || '-'}
              </div>

              <div>
                <span className="text-gray-500">Lat:</span>{' '}
                {item?.gps_lat ?? '-'}
              </div>
              <div>
                <span className="text-gray-500">Lng:</span>{' '}
                {item?.gps_lng ?? '-'}
              </div>

              <div>
                <span className="text-gray-500">Elevasi:</span>{' '}
                {item?.elevation_mdpl != null && item?.elevation_mdpl !== ''
                  ? `${fmtNum(item.elevation_mdpl, 0)} mdpl`
                  : '–'}
              </div>

              <div className="sm:col-span-2">
                <span className="text-gray-500">Site/Area:</span>{' '}
                {item?.site_name || '-'}
              </div>

              <div>
                <span className="text-gray-500">Asal:</span>{' '}
                {item?.origin || '-'}
              </div>
              <div>
                <span className="text-gray-500">Ditanam/Inventory:</span>{' '}
                {item?.planted_at || '-'}
              </div>

              {/* ======= DBH & Tinggi (master di tree) ======= */}
              <div>
                <span className="text-gray-500">Diameter DBH:</span>{' '}
                {fmtNum(item?.diameter_dbh_cm)}{' '}
                <span className="text-gray-500">cm</span>
              </div>
              <div>
                <span className="text-gray-500">Tinggi (estimasi):</span>{' '}
                {fmtNum(item?.height_est_m)}{' '}
                <span className="text-gray-500">m</span>
              </div>

              {/* ======= Faktor biomassa (input master pohon) ======= */}
              <div className="sm:col-span-2 mt-2">
                <div className="text-xs text-gray-500 mb-1">
                  Faktor biomassa (master pohon)
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-slate-50">
                    BJ (berat jenis): {fmtNum(item?.berat_jenis, 3)}
                  </span>
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-slate-50">
                    BEF pohon: {fmtNum(item?.bef_pohon, 3)}
                  </span>
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-slate-50">
                    f (angka bentuk): {fmtNum(item?.angka_bentuk, 3)}
                  </span>
                </div>
              </div>

              {/* ======= Ringkasan biomassa (log/master) ======= */}
              {biomassLatest && (
                <div className="sm:col-span-2 mt-2">
                  <div className="text-xs text-gray-500 mb-1">
                    Perhitungan biomassa ({biomassSourceLabel || 'terakhir'})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="rounded border bg-emerald-50/60 px-2 py-1.5">
                      <div className="text-[11px] text-emerald-700">
                        g (luas basal)
                      </div>
                      <div className="font-mono text-sm">
                        {fmtNum(biomassLatest.g_m2, 4)}{' '}
                        <span className="text-[11px] text-gray-500">m²</span>
                      </div>
                    </div>
                    <div className="rounded border bg-emerald-50/60 px-2 py-1.5">
                      <div className="text-[11px] text-emerald-700">
                        V (volume)
                      </div>
                      <div className="font-mono text-sm">
                        {fmtNum(biomassLatest.volume_m3, 4)}{' '}
                        <span className="text-[11px] text-gray-500">m³</span>
                      </div>
                    </div>
                    <div className="rounded border bg-emerald-50/60 px-2 py-1.5">
                      <div className="text-[11px] text-emerald-700">
                        B (biomassa)
                      </div>
                      <div className="font-mono text-sm">
                        {fmtNum(biomassLatest.biomass_kg, 2)}{' '}
                        <span className="text-[11px] text-gray-500">kg</span>
                      </div>
                    </div>
                  </div>

                  {latestLog?.tli_value != null && (
                    <div className="mt-1 text-[11px] text-gray-500 flex items-center gap-2">
                      <span>TLI terakhir: {fmtNum(latestLog.tli_value, 2)}</span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${
                          tliInfo(latestLog.tli_value).className
                        }`}
                      >
                        {tliInfo(latestLog.tli_value).label}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Ringkasan + Foto */}
          <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
            <div className="font-semibold mb-3">Ringkasan</div>

            {/* Di mobile: stack; di md: grid kanan-kiri */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-start">
              {/* teks ringkasan */}
              <ul className="text-sm list-disc pl-5 space-y-1">
                <li>Kode pohon: {item?.code || '-'}</li>
                <li>Status: {item?.status_label || item?.status || '-'}</li>
                <li>Site: {item?.site_name || '-'}</li>
                <li>
                  Koordinat: {item?.gps_lat ?? '-'}, {item?.gps_lng ?? '-'}
                </li>
                <li>DBH (master): {fmtNum(item?.diameter_dbh_cm)} cm</li>
                <li>Tinggi (master): {fmtNum(item?.height_est_m)} m</li>

                {latestLog && (
                  <>
                    <li>
                      DBH terakhir log: {fmtNum(latestLog.diameter_dbh_cm)} cm
                    </li>
                    <li>
                      Tinggi terakhir log: {fmtNum(latestLog.height_est_m)} m
                    </li>
                    {latestLog.tli_value != null && (
                      <li>
                        TLI terakhir: {fmtNum(latestLog.tli_value, 2)} (
                        {tliInfo(latestLog.tli_value).label})
                      </li>
                    )}
                  </>
                )}

                {biomassLatest && (
                  <li>
                    Biomassa terakhir: {fmtNum(biomassLatest.biomass_kg, 2)} kg (
                    {biomassSourceLabel || 'terakhir'})
                  </li>
                )}
              </ul>

              {/* foto – klik buka lightbox */}
              <div className="justify-self-start md:justify-self-end md:-mt-8 w-full md:w-auto">
                {photoSrc ? (
                  <button
                    type="button"
                    onClick={() => setLightboxSrc(photoSrc)}
                    title="Lihat foto"
                    className="block"
                  >
                    <img
                      src={photoSrc}
                      alt={`Foto ${item?.code || 'pohon'}`}
                      className="rounded-lg border object-cover w-full max-w-xs h-auto aspect-square md:w-64 md:h-64"
                    />
                  </button>
                ) : (
                  <div className="rounded-lg border w-full max-w-xs aspect-square md:w-64 md:h-64 grid place-items-center text-gray-400 text-sm">
                    Tidak ada foto
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* === Panel Task & Inspeksi (buat inspector) === */}
        {(canLog ||
          canManageTasks ||
          activeTasks.length ||
          myActiveTasks.length) && (
          <div className="mt-4 md:mt-5 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
              <div>
                <div className="font-semibold">Task & Inspeksi</div>
                <div className="text-xs text-gray-500">
                  Task aktif yang terkait dengan pohon ini.
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canManageTasks && (
                  <Link
                    href={route('tasks.index')}
                    data={{ return_url: backHref }}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs hover:bg-sky-700"
                  >
                    Kelola Task
                  </Link>
                )}
                {(canLog || isInspector) && (
                  <Link
                    href={route('my.tasks')}
                    data={{ return_url: backHref }}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg border text-xs bg-white hover:bg-zinc-50"
                  >
                    Lihat Task Saya
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Task saya di pohon ini */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold">Task kamu di pohon ini</div>
                  <div className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                    {myActiveTasks.length} aktif
                  </div>
                </div>

                {myActiveTasks.length ? (
                  <div className="space-y-2">
                    {myActiveTasks.map((t) => (
                      <div
                        key={t.id}
                        className="border rounded-md px-3 py-2 bg-slate-50/60 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {t.title || '-'}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            Status:{' '}
                            <span className="font-semibold">{t.status || '-'}</span>
                            {t.priority && (
                              <>
                                {' '}
                                • Priority:{' '}
                                <span className="font-semibold">{t.priority}</span>
                              </>
                            )}
                          </div>
                          {t.due_date && (
                            <div className="text-xs text-gray-500">Due: {t.due_date}</div>
                          )}
                        </div>

                        <div className="shrink-0">
                          <Link
                            href={route('tasks.show', { task: t.id })}
                            data={{ return_url: backHref }}
                            className="inline-flex items-center px-2.5 py-1 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Buka
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-gray-500">
                    {isInspector || canLog
                      ? 'Belum ada task di pohon ini yang ditugaskan ke kamu.'
                      : 'Tidak ada task yang ditugaskan ke user ini.'}
                  </div>
                )}
              </div>

              {/* Semua task aktif di pohon ini (buat admin/monitoring) */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold">Semua task aktif di pohon ini</div>
                  <div className="text-xs px-2 py-0.5 rounded-full bg-slate-50 text-slate-700 border border-slate-100">
                    {activeTasks.length} aktif
                  </div>
                </div>

                {activeTasks.length ? (
                  <div className="space-y-2">
                    {activeTasks.map((t) => (
                      <div
                        key={t.id}
                        className="border rounded-md px-3 py-2 bg-white flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {t.title || '-'}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            Status:{' '}
                            <span className="font-semibold">{t.status || '-'}</span>
                            {t.priority && (
                              <>
                                {' '}
                                • Priority:{' '}
                                <span className="font-semibold">{t.priority}</span>
                              </>
                            )}
                          </div>
                          {t.due_date && (
                            <div className="text-xs text-gray-500">Due: {t.due_date}</div>
                          )}
                        </div>

                        <div className="shrink-0">
                          <Link
                            href={route('tasks.show', { task: t.id })}
                            data={{ return_url: backHref }}
                            className="inline-flex items-center px-2.5 py-1 text-xs rounded-lg border bg-white hover:bg-zinc-50"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-gray-500">
                    Belum ada task aktif untuk pohon ini.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Riwayat Monitoring (RESPONSIVE) */}
        <div className="mt-4 md:mt-5 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
          <div className="font-semibold mb-2 sm:mb-3">Riwayat Monitoring</div>

          {/* === MOBILE: Cards (< md) === */}
          <div className="space-y-3 md:hidden">
            {logs.length ? (
              logs.map((l) => {
                const photos = Array.isArray(l?.photos) ? l.photos : []
                const legacy = buildImgUrl(l?.photo_url, l?.photo_path)
                const thumbs = photos.length
                  ? photos.map((p) => buildImgUrl(p?.url, p?.path)).filter(Boolean)
                  : legacy
                  ? [legacy]
                  : []

                // IK & TLI info (multi kombinasi)
                const rawIkItems = l.ik_items ?? []
                const ikItems = Array.isArray(rawIkItems)
                  ? rawIkItems.filter((it) => it && it.ik !== null && it.ik !== undefined)
                  : []

                const firstCombo = ikItems[0] || {}

                const firstIkValue =
                  l.ik_value != null && l.ik_value !== undefined
                    ? l.ik_value
                    : firstCombo.ik ?? null

                const firstWeightX = l.weight_x ?? firstCombo.weight_x ?? null
                const firstWeightY = l.weight_y ?? firstCombo.weight_y ?? null
                const firstWeightZ = l.weight_z ?? firstCombo.weight_z ?? null

                const firstDamageX =
                  l.damage_location_code ?? firstCombo.damage_location_code ?? null
                const firstDamageY =
                  l.damage_type_code ?? firstCombo.damage_type_code ?? null
                const firstDamageZ = l.severity_code ?? firstCombo.severity_code ?? null

                const extraCombos = ikItems.length > 1 ? ikItems.length - 1 : 0

                const tliMeta = tliInfo(l.tli_value)

                return (
                  <div key={l.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm text-gray-500">Tanggal</div>
                        <div className="font-medium">{fmtDT(l?.checked_at)}</div>

                        {/* Badge angka hijau (klik ke detail log) */}
                        <div className="mt-2">
                          <Link
                            href={route('trees.logs.show', { tree: item.id, log: l.id })}
                            data={{ return_url: backHref }}
                            role="button"
                            className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold
                                       bg-green-600 text-white shadow-sm
                                       hover:bg-green-700 active:bg-green-800
                                       focus:outline-none focus:ring-2 focus:ring-green-300 font-mono"
                            aria-label={`Lihat detail log ${l?.id}`}
                          >
                            {l?.id ?? '–'}
                          </Link>
                        </div>
                      </div>

                      <div className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 whitespace-nowrap">
                        {l?.officer_name || '–'}
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-500">DBH:</span>{' '}
                        {fmtNum(l?.diameter_dbh_cm)} cm
                      </div>
                      <div>
                        <span className="text-gray-500">Tinggi:</span>{' '}
                        {fmtNum(l?.height_est_m)} m
                      </div>
                      <div>
                        <span className="text-gray-500">g (basal):</span>{' '}
                        {fmtNum(l?.basal_area_m2, 4)} m²
                      </div>
                      <div>
                        <span className="text-gray-500">V (volume):</span>{' '}
                        {fmtNum(l?.volume_m3, 4)} m³
                      </div>
                      <div className="col-span-2">
                        <span className="text-gray-500">B (biomassa):</span>{' '}
                        {fmtNum(l?.biomass_kg, 2)} kg
                      </div>

                      {/* IK + TLI */}
                      <div className="col-span-2 mt-1 text-sm">
                        <div>
                          <span className="text-gray-500">IK:</span>{' '}
                          {firstIkValue != null ? fmtNum(firstIkValue, 2) : '–'}
                        </div>

                        {(firstDamageX !== null && firstDamageX !== undefined) ||
                        (firstDamageY !== null && firstDamageY !== undefined) ||
                        (firstDamageZ !== null && firstDamageZ !== undefined) ? (
                          <div className="text-[11px] text-zinc-500">
                            {/* X/Y/Z: {firstDamageX ?? '-'} / {firstDamageY ?? '-'} /{' '}
                            {firstDamageZ ?? '-'} */}
                            X/Y/Z:{' '}
                            {firstCombo.damage_location_name ?? firstDamageX ?? '-'} /{' '}
                            {firstCombo.damage_type_name ?? firstDamageY ?? '-'} /{' '}
                            {firstCombo.severity_name ?? firstDamageZ ?? '-'}
                          </div>
                        ) : null}

                        {(firstWeightX !== null || firstWeightY !== null || firstWeightZ !== null) && (
                          <div className="text-[11px] text-zinc-500">
                            x={fmtNum(firstWeightX, 1)} · y={fmtNum(firstWeightY, 1)} · z=
                            {fmtNum(firstWeightZ, 1)}
                          </div>
                        )}

                        {extraCombos > 0 && (
                          <button
                            type="button"
                            onClick={() => setIkDetail({ open: true, items: ikItems, logId: l.id })}
                            className="mt-0.5 inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-50"
                            title="Lihat rincian IK lain"
                          >
                            +{extraCombos} kombinasi
                          </button>
                        )}
                      </div>

                      <div className="col-span-2">
                        <span className="text-gray-500">TLI:</span>{' '}
                        {l?.tli_value != null ? fmtNum(l.tli_value, 2) : '–'}
                        {l?.tli_value != null && (
                          <span
                            className={`ml-2 inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${tliMeta.className}`}
                          >
                            {tliMeta.label}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2">
                        <span className="text-gray-500">Kondisi:</span>{' '}
                        {l?.tli_value != null ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${tliMeta.className}`}
                          >
                            {tliMeta.label}
                          </span>
                        ) : (
                          l?.health_condition ?? '–'
                        )}
                      </div>

                      <div className="col-span-2">
                        <span className="text-gray-500">Tindakan:</span>{' '}
                        {l?.maintenance_action ?? '–'}
                      </div>
                    </div>

                    <div className="mt-2">
                      <div className="text-sm text-gray-500 mb-1">Foto</div>
                      {thumbs.length ? (
                        <div className="flex flex-wrap gap-2">
                          {thumbs.map((src, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setLightboxSrc(src)}
                              className="inline-block"
                              title="Lihat foto"
                            >
                              <img
                                src={src}
                                alt={`Foto log ${l.id}-${i + 1}`}
                                className="h-16 w-16 object-cover rounded border"
                              />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">–</div>
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="rounded-lg border p-4 text-center text-gray-500">
                Belum ada log.
              </div>
            )}
          </div>

          {/* === DESKTOP: Table (md+) === */}
          <div className="hidden md:block">
            <div className="overflow-x-auto">
              <table className="min-w-[1220px] w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="p-2 text-left">ID</th>
                    <th className="p-2 text-left">Tanggal</th>
                    <th className="p-2 text-left">Petugas</th>
                    <th className="p-2 text-left">DBH (cm)</th>
                    <th className="p-2 text-left">Tinggi (m)</th>
                    <th className="p-2 text-left">g (m²)</th>
                    <th className="p-2 text-left">V (m³)</th>
                    <th className="p-2 text-left">B (kg)</th>
                    <th className="p-2 text-left">IK (x·y·z)</th>
                    <th className="p-2 text-left">TLI</th>
                    <th className="p-2 text-left">Kondisi</th>
                    <th className="p-2 text-left">Tindakan</th>
                    <th className="p-2 text-left">Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length ? (
                    logs.map((l) => {
                      const photos = Array.isArray(l?.photos) ? l.photos : []
                      const legacy = buildImgUrl(l?.photo_url, l?.photo_path)
                      const thumbs = photos.length
                        ? photos.map((p) => buildImgUrl(p?.url, p?.path)).filter(Boolean)
                        : legacy
                        ? [legacy]
                        : []

                      const rawIkItems = l.ik_items ?? []
                      const ikItems = Array.isArray(rawIkItems)
                        ? rawIkItems.filter((it) => it && it.ik !== null && it.ik !== undefined)
                        : []

                      const firstCombo = ikItems[0] || {}

                      const firstIkValue =
                        l.ik_value != null && l.ik_value !== undefined
                          ? l.ik_value
                          : firstCombo.ik ?? null

                      const firstWeightX = l.weight_x ?? firstCombo.weight_x ?? null
                      const firstWeightY = l.weight_y ?? firstCombo.weight_y ?? null
                      const firstWeightZ = l.weight_z ?? firstCombo.weight_z ?? null

                      const firstDamageX =
                        l.damage_location_code ?? firstCombo.damage_location_code ?? null
                      const firstDamageY =
                        l.damage_type_code ?? firstCombo.damage_type_code ?? null
                      const firstDamageZ =
                        l.severity_code ?? firstCombo.severity_code ?? null

                      const extraCombos = ikItems.length > 1 ? ikItems.length - 1 : 0
                      const tliMeta = tliInfo(l.tli_value)

                      return (
                        <tr key={l.id} className="border-b align-top">
                          <td className="p-2 whitespace-nowrap">
                            <Link
                              href={route('trees.logs.show', { tree: item.id, log: l.id })}
                              data={{ return_url: backHref }}
                              role="button"
                              className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold
                                         bg-green-600 text-white shadow-sm
                                         hover:bg-green-700 active:bg-green-800
                                         focus:outline-none focus:ring-2 focus:ring-green-300 font-mono"
                              title="Lihat detail log"
                            >
                              {l?.id ?? '–'}
                            </Link>
                          </td>

                          <td className="p-2 whitespace-nowrap">{fmtDT(l?.checked_at)}</td>
                          <td className="p-2">{l?.officer_name || '–'}</td>
                          <td className="p-2">{fmtNum(l?.diameter_dbh_cm)}</td>
                          <td className="p-2">{fmtNum(l?.height_est_m)}</td>
                          <td className="p-2">{fmtNum(l?.basal_area_m2, 4)}</td>
                          <td className="p-2">{fmtNum(l?.volume_m3, 4)}</td>
                          <td className="p-2">{fmtNum(l?.biomass_kg, 2)}</td>

                          <td className="p-2">
                            {firstIkValue != null ? (
                              <div>
                                <div className="font-mono">{fmtNum(firstIkValue, 2)}</div>

                                {(firstWeightX !== null ||
                                  firstWeightY !== null ||
                                  firstWeightZ !== null) && (
                                  <div className="text-[11px] text-zinc-500">
                                    x={fmtNum(firstWeightX, 1)} · y={fmtNum(firstWeightY, 1)} · z=
                                    {fmtNum(firstWeightZ, 1)}
                                  </div>
                                )}

                                {(firstDamageX !== null && firstDamageX !== undefined) ||
                                (firstDamageY !== null && firstDamageY !== undefined) ||
                                (firstDamageZ !== null && firstDamageZ !== undefined) ? (
                                  <div className="text-[11px] text-zinc-500">
                                    {/* X/Y/Z: {firstDamageX ?? '-'} / {firstDamageY ?? '-'} /{' '}
                                    {firstDamageZ ?? '-'} */}
                                    X/Y/Z:{' '}
                                    {firstCombo.damage_location_name ?? firstDamageX ?? '-'} /{' '}
                                    {firstCombo.damage_type_name ?? firstDamageY ?? '-'} /{' '}
                                    {firstCombo.severity_name ?? firstDamageZ ?? '-'}
                                  </div>
                                ) : null}

                                {extraCombos > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setIkDetail({ open: true, items: ikItems, logId: l.id })}
                                    className="mt-0.5 inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-50"
                                    title="Lihat rincian IK lain"
                                  >
                                    +{extraCombos}
                                  </button>
                                )}
                              </div>
                            ) : (
                              '–'
                            )}
                          </td>

                          <td className="p-2">
                            {l?.tli_value != null ? (
                              <span className="font-mono">{fmtNum(l.tli_value, 2)}</span>
                            ) : (
                              '–'
                            )}
                          </td>

                          <td className="p-2">
                            {l?.tli_value != null ? (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${tliMeta.className}`}
                              >
                                {tliMeta.label}
                              </span>
                            ) : (
                              l?.health_condition ?? '–'
                            )}
                          </td>

                          <td className="p-2">{l?.maintenance_action ?? '–'}</td>

                          <td className="p-2">
                            {thumbs.length ? (
                              <div className="flex flex-wrap gap-2">
                                {thumbs.map((src, i) => (
                                  <button
                                    key={i}
                                    type="button"
                                    className="inline-block"
                                    onClick={() => setLightboxSrc(src)}
                                    title="Lihat foto"
                                  >
                                    <img
                                      src={src}
                                      alt={`Foto log ${l.id}-${i + 1}`}
                                      className="h-12 w-12 object-cover rounded border"
                                      loading="lazy"
                                    />
                                  </button>
                                ))}
                              </div>
                            ) : (
                              '–'
                            )}
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td className="p-4 text-center text-gray-500" colSpan={13}>
                        Belum ada log.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ===== MODAL DETAIL IK ===== */}
      {ikDetail.open && (
        <div
          className="fixed inset-0 z-[9998] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setIkDetail((prev) => ({ ...prev, open: false }))}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">
                Rincian IK {ikDetail.logId ? `#${ikDetail.logId}` : ''}
              </h2>
              <button
                type="button"
                className="px-2 py-1 text-xs rounded border"
                onClick={() => setIkDetail((prev) => ({ ...prev, open: false }))}
              >
                Tutup
              </button>
            </div>

            {ikDetail.items && ikDetail.items.length ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-2 py-1 text-left">IK</th>
                      <th className="px-2 py-1 text-left">X/Y/Z</th>
                      <th className="px-2 py-1 text-left">x·y·z</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ikDetail.items.map((it, idx) => (
                      <tr key={idx} className="border-b last:border-0 align-top">
                        <td className="px-2 py-1 font-mono">{fmtNum(it.ik, 2)}</td>
                        <td className="px-2 py-1">
                          {/* {it.damage_location_code ?? '-'}/{it.damage_type_code ?? '-'}/
                          {it.severity_code ?? '-'} */}
                          {it.damage_location_name ?? it.damage_location_code ?? '-'}/
                          {it.damage_type_name ?? it.damage_type_code ?? '-'}/
                          {it.severity_name ?? it.severity_code ?? '-'}
                        </td>
                        <td className="px-2 py-1 text-[11px] text-zinc-600">
                          x={fmtNum(it.weight_x, 1)} · y={fmtNum(it.weight_y, 1)} · z=
                          {fmtNum(it.weight_z, 1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-xs text-zinc-500">Tidak ada rincian IK untuk log ini.</div>
            )}
          </div>
        </div>
      )}

      {/* ===== LIGHTBOX MODAL ===== */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-[92vw] max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxSrc || ''}
              alt="Preview"
              className="max-w-[92vw] max-h-[92vh] rounded-lg shadow-2xl object-contain"
            />
            <button
              type="button"
              className="absolute top-2 right-2 px-3 py-1.5 rounded-md bg-white/90 hover:bg-white shadow"
              onClick={() => setLightboxSrc(null)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
