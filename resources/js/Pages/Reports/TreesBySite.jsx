import React from 'react'
import { Head, Link, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function TreesBySite() {
const { report = [] } = usePage().props

return (
<Layout title="Report · Jenis Pohon per Blok">
    <Head title="Report · Jenis Pohon per Blok" />

    {/* Header */}
    <div className="flex items-center justify-between mb-6">
    <div>
        <h1 className="text-xl font-semibold text-gray-800">
        Jenis Pohon per Blok
        </h1>
        <p className="text-sm text-gray-600">
        Ringkasan jumlah pohon berdasarkan blok (site) dan jenis.
        </p>
    </div>

    <Link
        href={route('reports.index')}
        className="text-sm text-emerald-700 hover:underline"
    >
        ← Kembali ke Reports
    </Link>
    </div>

    {/* Content */}
    <div className="space-y-6">
    {report.length === 0 && (
        <div className="rounded border bg-white p-6 text-center text-gray-500">
        Tidak ada data pohon.
        </div>
    )}

    {report.map((site, i) => (
        <div
        key={i}
        className="rounded-lg border bg-white overflow-hidden"
        >
        {/* Site header */}
        <div className="bg-gray-50 px-4 py-3 border-b flex items-center justify-between">
            <div className="font-semibold text-gray-800">
            {site.site_name || 'Tanpa Blok'}
            </div>
            <div className="text-sm text-gray-600">
            Total pohon: <b>{site.total}</b>
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
            <thead className="bg-gray-100 text-gray-700">
                <tr>
                <th className="px-4 py-2 text-left">
                    Jenis Pohon (Lokal)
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
                {site.items.map((row, j) => (
                <tr
                    key={j}
                    className="border-t hover:bg-gray-50"
                >
                    <td className="px-4 py-2">
                    {row.local_name || '-'}
                    </td>
                    <td className="px-4 py-2 italic text-gray-700">
                    {row.scientific_name || '-'}
                    </td>
                    <td className="px-4 py-2 text-right font-medium">
                    {row.count}
                    </td>
                </tr>
                ))}
            </tbody>
            </table>
        </div>
        </div>
    ))}
    </div>
</Layout>
)
}
