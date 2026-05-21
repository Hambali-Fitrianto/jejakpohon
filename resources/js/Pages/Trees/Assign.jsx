import React, { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

function normalizeUid(raw = '') {
  return String(raw)
    .trim()
    .replace(/[\s:\-]/g, '')
    .replace(/^UID[:\-\s]*/i, '')
    .toUpperCase()
}

export default function Assign({ prefillUid = '' }) {
  const { props } = usePage()
  const [uid, setUid] = useState(normalizeUid(prefillUid))
  const [treeId, setTreeId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    if (!uid || !treeId) return
    setSubmitting(true)
    router.post(
      route('trees.assign.store'),
      { uid: normalizeUid(uid), tree_id: treeId },
      {
        onFinish: () => setSubmitting(false),
      }
    )
  }

  return (
    <Layout title="Assign Tag">
      <div className="max-w-2xl mx-auto p-4">
        <h1 className="text-xl font-semibold mb-3">Assign Tag ke Pohon</h1>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-sm">UID (scan/ketik)</label>
            <input
              className="mt-1 w-full border rounded px-3 py-2"
              value={uid}
              onChange={(e) => setUid(normalizeUid(e.target.value))}
              required
              autoFocus
              autoCapitalize="characters"
              spellCheck={false}
            />
            <p className="text-xs text-gray-500 mt-1">Format otomatis: UPPERCASE tanpa spasi / colon / dash.</p>
          </div>

          <div>
            <label className="text-sm">Tree ID (numeric)</label>
            <input
              className="mt-1 w-full border rounded px-3 py-2"
              value={treeId}
              onChange={(e) => setTreeId(e.target.value)}
              required
              inputMode="numeric"
              pattern="[0-9]*"
            />
            <p className="text-xs text-gray-500 mt-1">
              (Sementara input ID numeric — nanti bisa diganti dropdown / search by Code)
            </p>
          </div>

          <div className="flex gap-2">
            <button
              className="px-4 py-2 rounded text-white bg-emerald-600 disabled:opacity-50"
              disabled={submitting}
            >
              {submitting ? 'Menyimpan…' : 'Simpan'}
            </button>
            {treeId && (
              <a
                className="px-4 py-2 rounded border"
                href={route('trees.show', treeId)}
                title="Buka detail pohon"
              >
                Lihat Pohon
              </a>
            )}
          </div>
        </form>
      </div>
    </Layout>
  )
}
