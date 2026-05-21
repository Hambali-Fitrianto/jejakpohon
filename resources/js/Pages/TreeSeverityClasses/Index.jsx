import React, { useState } from 'react'
import { useForm, usePage, router, Link } from '@inertiajs/react'
import Layout from '../Layout'

export default function Index({ rows }) {
  const { errors } = usePage().props

  const { data, setData, post, processing, reset } = useForm({
    code: '',
    min_percent: '',
    max_percent: '',
  })

  const [editRow, setEditRow] = useState(null)
  const [editData, setEditData] = useState({
    code: '',
    min_percent: '',
    max_percent: '',
  })

  const submitCreate = (e) => {
    e.preventDefault()
    post(route('damage.severity.store'), {
      preserveScroll: true,
      onSuccess: () => reset(),
    })
  }

  const startEdit = (row) => {
    setEditRow(row.id)
    setEditData({
      code: row.code,
      min_percent: row.min_percent,
      max_percent: row.max_percent,
    })
  }

  const cancelEdit = () => {
    setEditRow(null)
    setEditData({
      code: '',
      min_percent: '',
      max_percent: '',
    })
  }

  const submitEdit = (e, row) => {
    e.preventDefault()
    router.put(
      route('damage.severity.update', { treeSeverityClass: row.id }),
      editData,
      {
        preserveScroll: true,
        onSuccess: () => cancelEdit(),
      }
    )
  }

  const remove = (row) => {
    if (!confirm(`Hapus kelas keparahan kode "${row.code}"?`)) return
    router.delete(
      route('damage.severity.destroy', { treeSeverityClass: row.id }),
      {
        preserveScroll: true,
      }
    )
  }

  return (
    <Layout title="Master Kelas Keparahan">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Master Kelas Keparahan</h1>
          <Link
            href={route('dashboard')}
            className="text-sm text-gray-600 underline"
          >
            Kembali
          </Link>
        </div>

        {/* Form tambah – DISIMBUNYIKAN SEMENTARA */}
        <div className="hidden">
          <form
            onSubmit={submitCreate}
            className="bg-white border rounded-xl shadow-sm p-4 space-y-3"
          >
            <div className="font-medium text-sm mb-1">
              Tambah Kelas Keparahan
            </div>

            <div className="grid grid-cols-4 gap-3 text-sm">
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Kode (0–9)
                </label>
                <input
                  type="number"
                  className="w-full border rounded px-2 py-1.5"
                  value={data.code}
                  min={0}
                  max={9}
                  onChange={(e) => setData('code', e.target.value)}
                  required
                />
                {errors?.code && (
                  <p className="mt-1 text-xs text-rose-600">{errors.code}</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Min (%)
                </label>
                <input
                  type="number"
                  className="w-full border rounded px-2 py-1.5"
                  value={data.min_percent}
                  min={0}
                  max={100}
                  onChange={(e) => setData('min_percent', e.target.value)}
                  required
                />
                {errors?.min_percent && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.min_percent}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Max (%)
                </label>
                <input
                  type="number"
                  className="w-full border rounded px-2 py-1.5"
                  value={data.max_percent}
                  min={0}
                  max={100}
                  onChange={(e) => setData('max_percent', e.target.value)}
                  required
                />
                {errors?.max_percent && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.max_percent}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-60"
              disabled={processing}
            >
              {processing ? 'Menyimpan…' : 'Simpan'}
            </button>
          </form>
        </div>

        {/* Tabel data */}
        <div className="bg-white border rounded-xl shadow-sm p-4">
          <div className="font-medium text-sm mb-2">
            Daftar Kelas Keparahan
          </div>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-2 w-20">Kode</th>
                <th className="text-center p-2 w-24">Min (%)</th>
                <th className="text-center p-2 w-24">Max (%)</th>
                <th className="text-right p-2 w-32">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((row) => (
                  <tr key={row.id} className="border-b">
                    <td className="p-2 align-middle">
                      {editRow === row.id ? (
                        <input
                          type="number"
                          className="w-16 border rounded px-1 py-1 text-sm"
                          value={editData.code}
                          min={0}
                          max={9}
                          onChange={(e) =>
                            setEditData((d) => ({ ...d, code: e.target.value }))
                          }
                        />
                      ) : (
                        row.code
                      )}
                    </td>

                    <td className="p-2 align-middle text-center">
                      {editRow === row.id ? (
                        <input
                          type="number"
                          className="w-20 border rounded px-1 py-1 text-sm text-center"
                          value={editData.min_percent}
                          min={0}
                          max={100}
                          onChange={(e) =>
                            setEditData((d) => ({
                              ...d,
                              min_percent: e.target.value,
                            }))
                          }
                        />
                      ) : (
                        `${row.min_percent}%`
                      )}
                    </td>

                    <td className="p-2 align-middle text-center">
                      {editRow === row.id ? (
                        <input
                          type="number"
                          className="w-20 border rounded px-1 py-1 text-sm text-center"
                          value={editData.max_percent}
                          min={0}
                          max={100}
                          onChange={(e) =>
                            setEditData((d) => ({
                              ...d,
                              max_percent: e.target.value,
                            }))
                          }
                        />
                      ) : (
                        `${row.max_percent}%`
                      )}
                    </td>

                    <td className="p-2 align-middle text-right">
                      {editRow === row.id ? (
                        <div className="flex justify-end gap-1">
                          <button
                            className="px-2 py-1 rounded border text-xs"
                            onClick={cancelEdit}
                            type="button"
                          >
                            Batal
                          </button>
                          <button
                            className="px-2 py-1 rounded bg-emerald-600 text-white text-xs"
                            onClick={(e) => submitEdit(e, row)}
                            type="button"
                          >
                            Simpan
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1">
                          <button
                            className="px-2 py-1 rounded border text-xs"
                            type="button"
                            onClick={() => startEdit(row)}
                          >
                            Edit
                          </button>
                          <button
                            className="px-2 py-1 rounded border text-xs text-rose-600"
                            type="button"
                            onClick={() => remove(row)}
                          >
                            Hapus
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="p-4 text-center text-gray-500 text-sm"
                  >
                    Belum ada data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
