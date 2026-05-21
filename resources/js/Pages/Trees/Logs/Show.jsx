// resources/js/Pages/Trees/Logs/Show.jsx
import React, { useEffect, useState } from 'react'
import { Link } from '@inertiajs/react'
import Layout from '../../Layout'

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

/** fixed number (n desimal) + fallback '–' */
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

/** Mapping TLI → label & warna badge */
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

export default function Show({ tree, log }) {
  // dukung single photo legacy + optional photos[]
  const legacy = buildImgUrl(log?.photo_url, log?.photo_path)
  const photos = Array.isArray(log?.photos) ? log.photos : []
  const gallery = photos.length
    ? photos.map((p) => buildImgUrl(p?.url, p?.path)).filter(Boolean)
    : legacy
    ? [legacy]
    : []

  const logNo = log?.id ?? '–'

  // IK items (multi kombinasi kerusakan)
  const rawIkItems = log?.ik_items ?? []
  const ikItems = Array.isArray(rawIkItems)
    ? rawIkItems.filter((it) => it && it.ik !== null && it.ik !== undefined)
    : []

  // Kombinasi pertama (untuk ringkasan)
  const firstCombo = ikItems[0] || {}
  const firstIkValue =
    log?.ik_value != null && log.ik_value !== undefined
      ? log.ik_value
      : firstCombo.ik ?? null

  const firstDamageX =
    log?.damage_location_code ?? firstCombo.damage_location_code ?? null
  const firstDamageY =
    log?.damage_type_code ?? firstCombo.damage_type_code ?? null
  const firstDamageZ =
    log?.severity_code ?? firstCombo.severity_code ?? null

  const firstWeightX = log?.weight_x ?? firstCombo.weight_x ?? null
  const firstWeightY = log?.weight_y ?? firstCombo.weight_y ?? null
  const firstWeightZ = log?.weight_z ?? firstCombo.weight_z ?? null

  const extraCombos = ikItems.length > 1 ? ikItems.length - 1 : 0

  const tliMeta = tliInfo(log?.tli_value)

  // ===== Lightbox untuk gallery =====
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

  return (
    <Layout title={`Log ${logNo} · ${tree?.code || 'Pohon'}`}>
      <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* ===== HERO / BREADCRUMB ===== */}
        <div className="relative overflow-hidden rounded-2xl border shadow-sm mb-4 sm:mb-6">
          {/* gradient bg */}
          <div className="absolute inset-0 bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 opacity-90" />
          {/* subtle pattern */}
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-black/10 blur-3xl" />

          <div className="relative p-4 sm:p-6">
            {/* breadcrumb */}
            <nav className="text-xs sm:text-sm text-white/90 mb-2 sm:mb-3 flex flex-wrap items-center gap-1.5">
              <Link href={route('dashboard')} className="hover:underline">
                Dashboard
              </Link>
              <span className="opacity-60">/</span>
              <Link
                href={route('trees.show', { tree: tree?.id })}
                className="hover:underline"
              >
                Pohon {tree?.code || '–'}
              </Link>
              <span className="opacity-60">/</span>
              <span className="font-medium">Log {logNo}</span>
            </nav>

            {/* title row */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-2">
                  {/* badge nomor log */}
                  <span
                    className="inline-flex items-center px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold
                               bg-white/20 text-white shadow-sm ring-1 ring-white/30"
                    title={`Log ${logNo}`}
                  >
                    <span className="font-mono">{logNo}</span>
                  </span>

                  <h1 className="text-white text-lg sm:text-2xl font-semibold truncate">
                    Riwayat Monitoring
                  </h1>
                </div>

                {/* chips */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Link
                    href={route('trees.show', { tree: tree?.id })}
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs sm:text-sm
                               bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25 transition"
                  >
                    🌳{' '}
                    <span className="ml-1 font-medium">
                      {tree?.code || '–'}
                    </span>
                  </Link>

                  {tree?.site_name ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs sm:text-sm
                                    bg-white/15 text-white ring-1 ring-white/30">
                      📍{' '}
                      <span className="ml-1 font-medium">
                        {tree.site_name}
                      </span>
                    </span>
                  ) : null}

                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs sm:text-sm
                                   bg-white/15 text-white ring-1 ring-white/30">
                    🗓️ <span className="ml-1">{fmtDT(log?.checked_at)}</span>
                  </span>

                  {log?.officer_name ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs sm:text-sm
                                    bg-white/15 text-white ring-1 ring-white/30">
                      👤{' '}
                      <span className="ml-1 font-medium">
                        {log.officer_name}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>

              {/* back button */}
              <div className="shrink-0">
                <Link
                  href={route('trees.show', { tree: tree?.id })}
                  className="inline-flex items-center px-3 py-2 rounded-lg bg-white/90 text-green-700
                             hover:bg-white focus:outline-none focus:ring-2 focus:ring-white/60 shadow-sm"
                >
                  ← Kembali
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* ===== QUICK STATS ===== */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="col-span-1 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
            <div className="text-xs text-gray-500">DBH</div>
            <div className="flex items-baseline gap-1">
              <div className="text-xl sm:text-2xl font-semibold tabular-nums">
                {log?.diameter_dbh_cm ?? '–'}
              </div>
              <div className="text-xs text-gray-500">cm</div>
            </div>
          </div>
          <div className="col-span-1 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
            <div className="text-xs text-gray-500">Tinggi</div>
            <div className="flex items-baseline gap-1">
              <div className="text-xl sm:text-2xl font-semibold tabular-nums">
                {log?.height_est_m ?? '–'}
              </div>
              <div className="text-xs text-gray-500">m</div>
            </div>
          </div>
          <div className="col-span-1 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
            <div className="text-xs text-gray-500">TLI</div>
            <div className="mt-1 flex flex-col gap-1">
              <div className="text-xl sm:text-2xl font-semibold tabular-nums">
                {log?.tli_value != null
                  ? fmtNum(log.tli_value, 2)
                  : '–'}
              </div>
              <div className="text-[11px]">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full border ${tliMeta.className}`}
                >
                  {tliMeta.label}
                </span>
              </div>
            </div>
          </div>
          <div className="col-span-1 bg-white rounded-xl border shadow-sm p-3 sm:p-4">
            <div className="text-xs text-gray-500">Biomassa</div>
            <div className="flex items-baseline gap-1">
              <div className="text-xl sm:text-2xl font-semibold tabular-nums">
                {log?.biomass_kg != null
                  ? fmtNum(log.biomass_kg, 2)
                  : '–'}
              </div>
              <div className="text-xs text-gray-500">kg</div>
            </div>
          </div>
        </section>

        {/* ===== CONTENT: INFO + NOTES + GALLERY ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.8fr] gap-4 md:gap-5">
          {/* Left column */}
          <div className="space-y-4 md:space-y-5">
            {/* Detail Pencatatan */}
            <section className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
              <h2 className="text-base sm:text-lg font-semibold mb-3">
                Detail Pencatatan
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
                <div>
                  <dt className="text-gray-500">Tanggal</dt>
                  <dd className="font-medium">
                    {fmtDT(log?.checked_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Petugas</dt>
                  <dd className="font-medium">
                    {log?.officer_name || '–'}
                  </dd>
                </div>

                <div>
                  <dt className="text-gray-500">DBH (cm)</dt>
                  <dd className="font-medium">
                    {log?.diameter_dbh_cm ?? '–'}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Tinggi (m)</dt>
                  <dd className="font-medium">
                    {log?.height_est_m ?? '–'}
                  </dd>
                </div>

                <div>
                  <dt className="text-gray-500">g (luas basal)</dt>
                  <dd className="font-medium">
                    {fmtNum(log?.basal_area_m2, 4)}{' '}
                    <span className="text-xs text-gray-500">m²</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">V (volume)</dt>
                  <dd className="font-medium">
                    {fmtNum(log?.volume_m3, 4)}{' '}
                    <span className="text-xs text-gray-500">m³</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-gray-500">B (biomassa)</dt>
                  <dd className="font-medium">
                    {fmtNum(log?.biomass_kg, 2)}{' '}
                    <span className="text-xs text-gray-500">kg</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">TLI</dt>
                  <dd className="font-medium flex items-center gap-2">
                    <span className="tabular-nums">
                      {log?.tli_value != null
                        ? fmtNum(log.tli_value, 2)
                        : '–'}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] ${tliMeta.className}`}
                    >
                      {tliMeta.label}
                    </span>
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-gray-500">Kondisi</dt>
                  <dd className="font-medium">
                    {log?.tli_value != null ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] ${tliMeta.className}`}
                      >
                        {tliMeta.label}
                      </span>
                    ) : (
                      log?.health_condition ?? '–'
                    )}
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-gray-500">Tindakan</dt>
                  <dd className="font-medium">
                    {log?.maintenance_action ?? '–'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Indeks Kerusakan (IK) */}
            <section className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
              <h2 className="text-base sm:text-lg font-semibold mb-2">
                Indeks Kerusakan (IK)
              </h2>

              {/* Ringkasan IK pertama */}
              <div className="rounded-lg border bg-slate-50/60 p-3 mb-3 text-sm">
                <div>
                  IK utama:{' '}
                  <span className="font-mono font-semibold">
                    {firstIkValue != null
                      ? fmtNum(firstIkValue, 2)
                      : '–'}
                  </span>
                </div>
                {(firstDamageX !== null &&
                  firstDamageX !== undefined) ||
                (firstDamageY !== null &&
                  firstDamageY !== undefined) ||
                (firstDamageZ !== null &&
                  firstDamageZ !== undefined) ? (
                  <div className="text-[11px] text-zinc-600 mt-1">
                    X/Y/Z:{' '}
                    {firstDamageX ?? '-'} / {firstDamageY ?? '-'} /{' '}
                    {firstDamageZ ?? '-'}
                  </div>
                ) : null}
                {(firstWeightX !== null ||
                  firstWeightY !== null ||
                  firstWeightZ !== null) && (
                  <div className="text-[11px] text-zinc-600">
                    x={fmtNum(firstWeightX, 1)} · y=
                    {fmtNum(firstWeightY, 1)} · z=
                    {fmtNum(firstWeightZ, 1)}
                  </div>
                )}
                {extraCombos > 0 && (
                  <div className="text-[11px] text-zinc-500 mt-1">
                    +{extraCombos} kombinasi kerusakan lain di log ini
                    (lihat tabel di bawah).
                  </div>
                )}
              </div>

              {/* Tabel semua kombinasi IK */}
              {ikItems.length ? (
                <div className="border rounded-lg overflow-hidden">
                  <table className="min-w-full text-xs">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-2 py-1 text-left">#</th>
                        <th className="px-2 py-1 text-left">IK</th>
                        <th className="px-2 py-1 text-left">X/Y/Z</th>
                        <th className="px-2 py-1 text-left">x·y·z</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ikItems.map((it, idx) => (
                        <tr
                          key={idx}
                          className="border-b last:border-0 align-top"
                        >
                          <td className="px-2 py-1 text-[11px] text-zinc-500">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-1 font-mono">
                            {fmtNum(it.ik, 2)}
                          </td>
                          <td className="px-2 py-1">
                            {it.damage_location_code ?? '-'}/
                            {it.damage_type_code ?? '-'}/
                            {it.severity_code ?? '-'}
                          </td>
                          <td className="px-2 py-1 text-[11px] text-zinc-600">
                            x={fmtNum(it.weight_x, 1)} · y=
                            {fmtNum(it.weight_y, 1)} · z=
                            {fmtNum(it.weight_z, 1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-xs text-zinc-500">
                  Tidak ada data IK detail pada log ini.
                </div>
              )}
            </section>

            {/* Catatan */}
            <section className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
              <h2 className="text-base sm:text-lg font-semibold mb-2">
                Catatan
              </h2>
              <div className="rounded-lg border bg-gradient-to-br from-zinc-50 to-white p-3 sm:p-4">
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {log?.notes || '–'}
                </p>
              </div>
            </section>
          </div>

          {/* Right column: Gallery */}
          <section className="bg-white rounded-xl border shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base sm:text-lg font-semibold">Foto</h2>
              {gallery.length ? (
                <span className="text-xs text-gray-500">
                  {gallery.length} file
                </span>
              ) : null}
            </div>

            {gallery.length ? (
              <div
                className="
                  grid gap-2
                  grid-cols-2
                  sm:grid-cols-3
                  md:grid-cols-3
                  xl:grid-cols-4
                "
              >
                {gallery.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxSrc(src)}
                    className="group block rounded-lg overflow-hidden border bg-white
                               hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-green-300"
                    title={`Lihat foto ${idx + 1}`}
                  >
                    <img
                      src={src}
                      alt={`Foto log ${logNo}-${idx + 1}`}
                      className="aspect-square w-full h-full object-cover
                                 group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500">Tidak ada foto.</div>
            )}
          </section>
        </div>
      </div>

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
