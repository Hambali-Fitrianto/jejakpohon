import React from 'react'
import { Link, router } from '@inertiajs/react'
import Layout from '../Layout'

export default function Show({ item, trees = [] }) {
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
      if (confirm('Hapus site ini?')) {
        router.delete(route('sites.destroy', item.id))
      }
    }
  }

  return (
    <Layout title={`Site: ${item.name}`}>
      <div className="mx-auto w-full max-w-screen-lg px-4 sm:px-6 lg:px-8">
        {/* HEADER */}
        <div className="mb-4 sm:mb-6 lg:mb-8">
          {/* Judul */}
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold leading-tight">
              Detail Site
            </h1>
            <div className="text-xs sm:text-sm text-zinc-500 mt-0.5">
              Informasi lengkap site
            </div>
          </div>

          {/* Toolbar: Kembali kiri — Edit/Hapus kanan (sejajar) */}
          <div className="mt-3 flex items-center justify-between gap-3 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Link
              href={route('sites.index')}
              className="inline-flex px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
            >
              ← Kembali
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href={route('sites.edit', item.id)}
                className="inline-flex justify-center px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                Edit
              </Link>
              <button
                onClick={del}
                className="inline-flex justify-center px-3 py-2 rounded-lg border text-rose-600 hover:bg-rose-50 text-sm"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>

        {/* CARD DETAIL SITE */}
        <div className="relative rounded-2xl border border-emerald-100 bg-white shadow-sm">
          <div className="absolute -top-12 -right-10 w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-emerald-200/40 blur-3xl pointer-events-none" />
          <div className="relative p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm text-emerald-700/80">Nama Site</div>
                <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-emerald-900 break-words">
                  {item.name}
                </div>
              </div>

              {item.code ? (
                <span className="inline-flex max-w-full items-center h-7 px-3 text-xs sm:text-sm rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200 truncate">
                  {item.code}
                </span>
              ) : null}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="col-span-1 sm:col-span-2">
                <div className="text-xs sm:text-sm text-zinc-500">Deskripsi</div>
                <div className="mt-1 whitespace-pre-wrap text-zinc-800 break-words text-sm sm:text-base leading-relaxed">
                  {item.description?.trim() ? (
                    item.description
                  ) : (
                    <span className="text-zinc-400">Tidak ada deskripsi.</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SPACER */}
        <div className="h-4 sm:h-6" />

        {/* DAFTAR POHON DI SITE INI */}
        <div className="rounded-2xl border border-zinc-100 bg-white shadow-sm">
          <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-zinc-900">
                Pohon di site ini
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500">
                Total {trees?.length ?? 0} pohon terdaftar pada site ini.
              </p>
            </div>
          </div>

          <div className="px-4 py-3 sm:px-6 sm:py-4">
            {trees && trees.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50/60">
                      <th className="px-3 py-2 text-left font-medium text-xs sm:text-sm text-zinc-500">
                        Kode Pohon
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-xs sm:text-sm text-zinc-500">
                        RFID Tag
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-xs sm:text-sm text-zinc-500">
                        Nama Lokal
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-xs sm:text-sm text-zinc-500">
                        Nama Ilmiah
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-xs sm:text-sm text-zinc-500">
                        Status
                      </th>
                      <th className="px-3 py-2 text-right font-medium text-xs sm:text-sm text-zinc-500">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {trees.map((tree) => (
                      <tr
                        key={tree.id}
                        className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/60"
                      >
                        <td className="px-3 py-2 align-top whitespace-nowrap">
                          <div className="font-medium text-zinc-900 text-xs sm:text-sm">
                            {tree.code}
                          </div>
                        </td>
                        <td className="px-3 py-2 align-top whitespace-nowrap text-xs sm:text-sm text-zinc-600">
                          {tree.rfid_tag || <span className="text-zinc-400">-</span>}
                        </td>
                        <td className="px-3 py-2 align-top text-xs sm:text-sm text-zinc-800">
                          {tree.local_name || <span className="text-zinc-400">-</span>}
                        </td>
                        <td className="px-3 py-2 align-top text-xs sm:text-sm text-zinc-800">
                          {tree.scientific_name || <span className="text-zinc-400">-</span>}
                        </td>
                        <td className="px-3 py-2 align-top whitespace-nowrap">
                          <span className="inline-flex items-center rounded-full bg-zinc-50 px-2.5 py-0.5 text-[11px] sm:text-xs font-medium text-zinc-700 border border-zinc-200">
                            {tree.status || 'unknown'}
                          </span>
                        </td>
                        <td className="px-3 py-2 align-top text-right whitespace-nowrap">
                          <Link
                            href={route('trees.show', tree.id)}
                            className="inline-flex items-center rounded-lg border px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                          >
                            Detail pohon
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-zinc-500">
                Belum ada pohon yang terdaftar di site ini.
              </div>
            )}
          </div>
        </div>

        <div className="h-4 sm:h-6" />
      </div>
    </Layout>
  )
}
