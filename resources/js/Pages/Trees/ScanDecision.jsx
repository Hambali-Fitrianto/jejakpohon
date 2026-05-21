import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import Layout from '../Layout';

export default function ScanDecision({ new_rfid, treeOptions = [] }) {
    const [isReplacing, setIsReplacing] = useState(false);
    const [selectedTreeId, setSelectedTreeId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fungsi untuk eksekusi Ganti Tag ke Backend
    const handleReplaceRfid = () => {
        if (!selectedTreeId) {
            alert("Silakan pilih kode pohon yang ingin diganti tag-nya.");
            return;
        }

        if (confirm("Apakah Anda yakin ingin mengganti tag fisik pohon ini?")) {
            setIsSubmitting(true);
            router.post(route('trees.update-rfid-urgent', selectedTreeId), {
                rfid_tag: new_rfid,
                _method: 'put'
            }, {
                onFinish: () => setIsSubmitting(false)
            });
        }
    };

    return (
        <Layout title="Pilihan Aksi RFID">
            <div className="max-w-2xl mx-auto px-4 py-8">
                <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                    {/* Header Bagian Atas */}
                    <div className="bg-amber-50 p-6 text-center border-b border-amber-100">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-100 text-amber-600 rounded-full mb-3">
                            <span className="text-2xl">⚠️</span>
                        </div>
                        <h2 className="text-xl font-bold text-amber-900">Tag RFID Baru Terdeteksi</h2>
                        <p className="text-sm text-amber-700 mt-1">ID ini belum terdaftar di sistem database.</p>
                        <div className="mt-4 inline-block bg-white px-4 py-2 rounded-lg border border-amber-200 font-mono text-lg font-bold tracking-wider shadow-sm">
                            {new_rfid}
                        </div>
                    </div>

                    <div className="p-6 sm:p-8">
                        <p className="text-center text-gray-600 mb-8">Apa yang ingin Anda lakukan dengan tag baru ini?</p>
                        
                        <div className="grid grid-cols-1 gap-4">
                            {/* OPSI 1: BUAT DATA BARU */}
                            <button
                                onClick={() => router.get(route('trees.create', { rfid: new_rfid }))}
                                className="flex items-center gap-4 p-4 rounded-xl border-2 border-emerald-100 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-200 transition-all group"
                            >
                                <div className="w-12 h-12 bg-emerald-600 text-white rounded-lg flex items-center justify-center text-xl shrink-0">
                                    ➕
                                </div>
                                <div className="text-left">
                                    <div className="font-bold text-emerald-900">Buat Pohon Baru</div>
                                    <div className="text-xs text-emerald-700">Gunakan tag ini untuk mendaftarkan pohon yang belum ada di database.</div>
                                </div>
                            </button>

                            {/* OPSI 2: GANTI TAG LAMA */}
                            {!isReplacing ? (
                                <button
                                    onClick={() => setIsReplacing(true)}
                                    className="flex items-center gap-4 p-4 rounded-xl border-2 border-blue-100 bg-blue-50 hover:bg-blue-100 hover:border-blue-200 transition-all"
                                >
                                    <div className="w-12 h-12 bg-blue-600 text-white rounded-lg flex items-center justify-center text-xl shrink-0">
                                        🔄
                                    </div>
                                    <div className="text-left">
                                        <div className="font-bold text-blue-900">Ganti Tag Pohon Existing</div>
                                        <div className="text-xs text-blue-700">Gunakan tag ini untuk mengganti tag fisik (rusak/hilang) pada pohon lama.</div>
                                    </div>
                                </button>
                            ) : (
                                <div className="p-5 rounded-xl border-2 border-amber-400 bg-amber-50 animate-in fade-in zoom-in duration-200">
                                    <label className="block text-sm font-bold text-amber-900 mb-2">Pilih Kode Pohon Lama (Target):</label>
                                    <select
                                        className="w-full p-3 border-2 border-amber-200 rounded-lg focus:outline-none focus:border-amber-500 mb-4 text-base"
                                        value={selectedTreeId}
                                        onChange={(e) => setSelectedTreeId(e.target.value)}
                                    >
                                        <option value="">-- Cari Kode Pohon (P-xxxx) --</option>
                                        {treeOptions.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.code} — {t.local_name || 'Tanpa Nama'}
                                            </option>
                                        ))}
                                    </select>
                                    
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleReplaceRfid}
                                            disabled={isSubmitting || !selectedTreeId}
                                            className="flex-1 py-3 bg-amber-600 text-white rounded-lg font-bold shadow-md disabled:opacity-50"
                                        >
                                            {isSubmitting ? 'Proses...' : 'Konfirmasi Ganti Tag'}
                                        </button>
                                        <button
                                            onClick={() => setIsReplacing(false)}
                                            className="px-4 py-3 bg-white border border-amber-300 text-amber-700 rounded-lg font-bold"
                                        >
                                            Batal
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 pt-6 border-t text-center">
                            <Link href={route('dashboard')} className="text-sm text-gray-500 hover:underline">
                                Batal dan Kembali ke Dashboard
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}