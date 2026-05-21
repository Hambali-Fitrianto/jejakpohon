import React from 'react'
import { Head, Link, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function TreesByType() {
const { rows = [] } = usePage().props

const totalAll = rows.reduce((sum, r) => sum + Number(r.total || 0), 0)

return (
<Layout title="Report · Jenis Pohon">
    <Head title="Report · Jenis Pohon" />

    {/* Header */}
    <div className="flex items-center justify-between mb-6">
    <div>
        <h1 className="text-xl font-semibold text-gray-800">
        Jenis Pohon (All)
        </h1>
        <p className="text-sm text-gray-600">
        Rekap jumlah pohon berdasarkan jenis
        </p>
    </div>

    <Link
        href={route('reports.index')}
        className="text-sm text-emerald-700 hover:underline"
    >
        ← Kembali ke Reports
    </Link>
    </div>

    {/* Summary */}
    <div className="mb-4 rounded border bg-white p-4 text-sm">
    Total seluruh pohon:{" "}
    <span className="font-semibold">{totalAll}</span>
    </div>

    {/* Table */}
    <div className="overflow-x-auto rounded-lg border bg-white">
    <table className="min-w-full text-sm">
        <thead className="bg-gray-100 text-gray-700">
        <tr>
            <th className="px-4 py-2 text-left">
            Nama Lokal
            </th>
            <th className="px-4 py-2 text-left">
            Scientific Name
            </th>
            <th className="px-4 py-2 text-right">
            Jumlah
            </th>
        </tr>
        </thead>
        <tbody>
        {rows.length === 0 && (
            <tr>
            <td
                colSpan={3}
                className="px-4 py-6 text-center text-gray-500"
            >
                Tidak ada data pohon
            </td>
            </tr>
        )}

        {rows.map((row, i) => (
            <tr
            key={i}
            className="border-t hover:bg-gray-50"
            >
            <td className="px-4 py-2">
                {row.local_name || '-'}
            </td>
            <td className="px-4 py-2 italic text-gray-700">
                {row.scientific_name || '-'}
            </td>
            <td className="px-4 py-2 text-right font-semibold">
                {row.total}
            </td>
            </tr>
        ))}
        </tbody>
    </table>
    </div>
</Layout>
)
}
