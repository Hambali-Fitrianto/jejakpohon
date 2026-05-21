import React, { useEffect, useRef, useState } from 'react'
import { usePage } from '@inertiajs/react'
import Layout from '../Layout'

function normalizeUid(raw = '') {
  return String(raw)
    .trim()
    .replace(/[\s:\-]/g, '')
    .replace(/^UID[:\-\s]*/i, '')
    .toUpperCase()
}

export default function Scan({ prefillUid = '' }) {
  const { props } = usePage()
  const [uid, setUid] = useState(normalizeUid(prefillUid))
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [nfcReady, setNfcReady] = useState(typeof window !== 'undefined' && 'NDEFReader' in window)
  const [nfcActive, setNfcActive] = useState(false)
  const inputRef = useRef(null)
  const ndefRef = useRef(null)

  const submit = async (e) => {
    e?.preventDefault()
    const clean = normalizeUid(uid)
    if (!clean) return
    setUid(clean)
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch(route('trees.scan.check'), {
        method: 'POST',
        headers: {
          'X-CSRF-TOKEN':
            props?.csrf_token ??
            document.querySelector('meta[name="csrf-token"]')?.content,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uid: clean }),
      })

      const json = await res.json()
      setResult(json)

      // === CASE 1: Tag sudah terdaftar → redirect ke detail pohon ===
      if (json?.mapped && json?.redirect) {
        setTimeout(() => {
          window.location.assign(json.redirect)
        }, 650)
        return
      }

      // === CASE 2: Tag belum terdaftar & user admin → redirect ke Create Pohon ===
      if (!json?.mapped && json?.can_create && json?.create_url) {
        setTimeout(() => {
          window.location.assign(json.create_url)
        }, 650)
      }
    } catch (err) {
      console.error(err)
      setResult({
        success: false,
        mapped: false,
        message: 'Gagal memeriksa tag. Coba lagi.',
      })
    } finally {
      setLoading(false)
      // Auto-select supaya siap scan berikutnya
      requestAnimationFrame(() => inputRef.current?.select())
    }
  }

  // Prefill langsung cek (kalau datang dari redirect /trees/tag/{uid})
  useEffect(() => {
    if (prefillUid) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onChange = (e) => setUid(normalizeUid(e.target.value))
  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
    }
  }

  // WebNFC (opsional—butuh HTTPS + device support)
  const startNfc = async () => {
    if (typeof window === 'undefined' || !('NDEFReader' in window)) return
    try {
      const ndef = new window.NDEFReader()
      ndefRef.current = ndef
      await ndef.scan()
      setNfcActive(true)
      ndef.onreading = (event) => {
        const serial = normalizeUid(event?.serialNumber || '')
        if (serial) {
          setUid(serial)
          submit()
        }
      }
      ndef.onreadingerror = () => {}
    } catch {
      setNfcReady(false)
      setNfcActive(false)
    }
  }

  const stopNfc = () => {
    try {
      if (ndefRef.current) {
        ndefRef.current.onreading = null
        ndefRef.current.onreadingerror = null
      }
    } catch {}
    setNfcActive(false)
  }

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  return (
    <Layout title="Scan Mode">
      <div className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-semibold">Scan Mode</h1>
          <div className="flex items-center gap-2">
            {nfcReady && (
              <button
                type="button"
                onClick={nfcActive ? stopNfc : startNfc}
                className={`px-3 py-1.5 rounded text-white ${
                  nfcActive ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
                title="WebNFC (butuh HTTPS & device support)"
              >
                {nfcActive ? 'Stop NFC' : 'Scan NFC'}
              </button>
            )}
          </div>
        </div>

        <form onSubmit={submit} className="flex gap-2 mb-4">
          <input
            ref={inputRef}
            className="border rounded px-3 py-2 w-full text-base"
            placeholder="Tempelkan scanner/ketik UID lalu Enter…"
            value={uid}
            onChange={onChange}
            onKeyDown={onKeyDown}
            autoFocus
            inputMode="text"
            autoCorrect="off"
            spellCheck={false}
            autoCapitalize="characters"
          />
          <button
            className="px-4 py-2 rounded text-white bg-emerald-600 disabled:opacity-50"
            disabled={loading || !uid}
          >
            {loading ? 'Memeriksa…' : 'Cek'}
          </button>
        </form>

        {result && (
          <div
            className={`rounded border p-3 ${
              result.mapped
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            {result.mapped ? (
              <div className="text-emerald-800">
                ✅ Tag ini sudah terdaftar sebagai{' '}
                <b>{result.tree_code}</b>. Mengarahkan ke halaman detail…
              </div>
            ) : (
              <div className="text-amber-800">
                ⚠️ Tag <b>{result.uid || uid}</b> belum terdaftar.
                <br />
                {result.can_create && result.create_url ? (
                  <span> Anda akan diarahkan ke form Buat Pohon Baru…</span>
                ) : (
                  <span> Silakan hubungi admin untuk mendaftarkan pohon baru.</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  )
}
