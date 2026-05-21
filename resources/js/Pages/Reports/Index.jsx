import React, { useState, useRef, useEffect } from 'react'
import { Head, usePage } from '@inertiajs/react'
import Layout from '../Layout'
import BlockMap from '@/Components/BlockMap'

export default function Index() {
const { byType = [], bySite = [] } = usePage().props

// ================= STATE =================
const [selectedBlock, setSelectedBlock] = useState(null)
const detailRef = useRef(null)
useEffect(() => {
if (selectedBlock && detailRef.current) {
detailRef.current.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
})
}
}, [selectedBlock])
const [openType, setOpenType] = useState(null)
const [openSite, setOpenSite] = useState(null)
const [openSiteType, setOpenSiteType] = useState({})

// ================= UTIL =================
// normalisasi: 1 -> "01", 2 -> "02", dst
const normalizeBlock = v =>
v === null || v === undefined
    ? null
    : String(v).padStart(2, '0')

// ================= DATA BLOK TERPILIH =================
const selectedSite = selectedBlock
? bySite.find(
    site =>
        normalizeBlock(site.block_number) ===
        normalizeBlock(selectedBlock)
    )
: null

return (
<Layout title="Reports">
    <Head title="Reports" />

    <h1 className="text-xl font-semibold mb-6">Reports</h1>

    {/* ===================== PETA BLOK ===================== */}
    <BlockMap
    selectedBlock={selectedBlock}
    onSelect={setSelectedBlock}
    />

    {/* ===================== DETAIL BLOK (HASIL KLIK PETA) ===================== */}
    {selectedBlock && (
    <section ref={detailRef} className="mb-10">
        <h2 className="text-lg font-semibold mb-3">
        Detail{' '}
        {selectedSite?.site_name ||
            `Blok ${normalizeBlock(selectedBlock)}`}
        </h2>

        {!selectedSite && (
        <p className="text-sm text-gray-400 italic">
            Tidak ada data untuk blok ini
        </p>
        )}

        {selectedSite && (
        <div className="border rounded-lg bg-white shadow-sm p-4 space-y-4">
            <p className="text-sm text-gray-500">
            Total: <strong>{selectedSite.total}</strong> pohon
            </p>

            {selectedSite.types.length === 0 && (
            <p className="text-sm text-gray-400 italic">
                Blok ini belum memiliki pohon
            </p>
            )}

            {/* ===== JENIS POHON + DAFTAR POHON ===== */}
            {selectedSite.types.map(type => (
            <div
                key={type.name}
                className="border rounded-md overflow-hidden"
            >
                <div className="px-3 py-2 bg-gray-50 flex justify-between font-medium">
                <span>🌿 {type.name}</span>
                <span>{type.total}</span>
                </div>

                <div className="px-3 py-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {type.trees.map(tree => (
                    <div
                        key={tree.id}
                        className="px-3 py-1 text-sm bg-green-100 text-green-800 rounded text-center"
                    >
                        {tree.code}
                    </div>
                    ))}
                </div>
                </div>
            </div>
            ))}
        </div>
        )}
    </section>
    )}

    {/* ================= JENIS POHON (ALL) ================= */}
    <section className="mb-8">
    <h2 className="text-lg font-semibold mb-3">
        Jenis Pohon (ALL)
    </h2>

    <div className="space-y-3">
        {byType.map((item, i) => (
        <div
            key={i}
            className="border rounded-lg bg-white shadow-sm"
        >
            <button
            onClick={() =>
                setOpenType(openType === i ? null : i)
            }
            className="w-full px-4 py-3 flex justify-between items-center hover:bg-gray-50 rounded-lg"
            >
            <div className="flex items-center gap-2">
                <span className="text-lg">🌳</span>
                <span className="font-semibold">
                {item.name}
                </span>
            </div>

            <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">
                {item.total} pohon
                </span>
                <span className="text-sm">
                {openType === i ? '▲' : '▼'}
                </span>
            </div>
            </button>

            {openType === i && (
            <div className="border-t px-4 py-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {item.trees.map(t => (
                    <div
                    key={t.id}
                    className="px-3 py-1 text-sm bg-gray-100 rounded text-center"
                    >
                    {t.code}
                    </div>
                ))}
                </div>
            </div>
            )}
        </div>
        ))}
    </div>
    </section>

    {/* ================= JENIS POHON PER BLOK ================= */}
    <section>
    <h2 className="text-lg font-semibold mb-3">
        Jenis Pohon per Blok
    </h2>

    <div className="space-y-4">
        {bySite.map((site, i) => (
        <div
            key={i}
            className="border rounded-lg bg-white shadow-sm"
        >
            <button
            onClick={() =>
                setOpenSite(openSite === i ? null : i)
            }
            className="w-full px-4 py-3 flex justify-between items-center hover:bg-gray-50 rounded-lg"
            >
            <span className="font-semibold">
                📍 {site.site_name}
            </span>

            <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">
                {site.total} pohon
                </span>
                <span>
                {openSite === i ? '▲' : '▼'}
                </span>
            </div>
            </button>

            {openSite === i && (
            <div className="border-t p-4 space-y-3">
                {site.types.map((type, j) => {
                const key = `${i}-${j}`

                return (
                    <div
                    key={key}
                    className="border rounded-md"
                    >
                    <button
                        onClick={() =>
                        setOpenSiteType(prev => ({
                            ...prev,
                            [key]: !prev[key],
                        }))
                        }
                        className="w-full px-3 py-2 flex justify-between items-center hover:bg-gray-50"
                    >
                        <span className="font-medium">
                        🌿 {type.name}
                        </span>
                        <span className="text-sm text-gray-500">
                        {type.total}
                        {openSiteType[key]
                            ? ' ▲'
                            : ' ▼'}
                        </span>
                    </button>

                    {openSiteType[key] && (
                        <div className="border-t px-3 py-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {type.trees.map(t => (
                            <div
                                key={t.id}
                                className="px-3 py-1 text-sm bg-gray-100 rounded text-center"
                            >
                                {t.code}
                            </div>
                            ))}
                        </div>
                        </div>
                    )}
                    </div>
                )
                })}
            </div>
            )}
        </div>
        ))}
    </div>
    </section>
</Layout>
)
}
