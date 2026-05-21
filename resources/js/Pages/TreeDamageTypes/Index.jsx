import React, { useState } from 'react'
import { useForm, usePage, router, Link } from '@inertiajs/react'
import Swal from 'sweetalert2'
import Layout from '../Layout'

export default function Index({ rows }) {
  const { errors } = usePage().props

  const { data, setData, post, processing, reset } = useForm({
    code: '',
    name: '',
  })

  const [editRow, setEditRow] = useState(null)
  const [editData, setEditData] = useState({ code: '', name: '' })

  const submitCreate = (e) => {
    e.preventDefault()

    post(route('damage.types.store'), {
      preserveScroll: true,
      onSuccess: () => {
        reset()
        Swal.fire({
          title: 'Berhasil',
          text: 'Tipe kerusakan berhasil ditambahkan.',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        })
      },
    })
  }

  const startEdit = (row) => {
    setEditRow(row.id)
    setEditData({ code: row.code, name: row.name })
  }

  const cancelEdit = () => {
    setEditRow(null)
    setEditData({ code: '', name: '' })
  }

  const submitEdit = (e, row) => {
    e.preventDefault()

    router.put(
      route('damage.types.update', { treeDamageType: row.id }),
      editData,
      {
        preserveScroll: true,
        onSuccess: () => {
          cancelEdit()
          Swal.fire({
            title: 'Berhasil',
            text: 'Tipe kerusakan berhasil diperbarui.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
          })
        },
      }
    )
  }

  const remove = (row) => {
    Swal.fire({
      title: 'Hapus data?',
      text: `Yakin ingin menghapus tipe kerusakan "${row.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#dc2626',
    }).then((result) => {
      if (!result.isConfirmed) return

      router.delete(
        route('damage.types.destroy', { treeDamageType: row.id }),
        {
          preserveScroll: true,
          onSuccess: () => {
            Swal.fire({
              title: 'Terhapus',
              text: 'Tipe kerusakan berhasil dihapus.',
              icon: 'success',
              timer: 1500,
              showConfirmButton: false,
            })
          },
        }
      )
    })
  }

  return (
    <Layout title="Master Tipe Kerusakan">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Master Tipe Kerusakan</h1>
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
              Tambah Tipe Kerusakan
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Kode (maksimal 4 karakter)
                </label>
                <input
                  type="text"
                  className="w-full border rounded px-2 py-1.5"
                  value={data.code}
                  maxLength={4}
                  onChange={(e) => setData('code', e.target.value)}
                  required
                />
                {errors?.code && (
                  <p className="mt-1 text-xs text-rose-600">{errors.code}</p>
                )}
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-500 mb-1">Nama</label>
                <input
                  className="w-full border rounded px-2 py-1.5"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  required
                />
                {errors?.name && (
                  <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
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
            Daftar Tipe Kerusakan
          </div>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-2 w-24">Kode</th>
                <th className="text-left p-2">Nama</th>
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
                          type="text"
                          className="w-20 border rounded px-1 py-1 text-sm"
                          value={editData.code}
                          maxLength={4}
                          onChange={(e) =>
                            setEditData((d) => ({
                              ...d,
                              code: e.target.value,
                            }))
                          }
                        />
                      ) : (
                        row.code
                      )}
                    </td>
                    <td className="p-2 align-middle">
                      {editRow === row.id ? (
                        <input
                          className="w-full border rounded px-2 py-1 text-sm"
                          value={editData.name}
                          onChange={(e) =>
                            setEditData((d) => ({
                              ...d,
                              name: e.target.value,
                            }))
                          }
                        />
                      ) : (
                        row.name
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
                    colSpan={3}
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
