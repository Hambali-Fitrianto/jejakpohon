import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'
import MapPicker from '../../Components/MapPicker'

// Normalisasi UID: hapus pemisah & uppercase
const normalizeUid = (raw = '') =>
  String(raw)
    .trim()
    .replace(/[\s:\-]/g, '')
    .replace(/^UID[:\-\s]*/i, '')
    .toUpperCase()

// Helper alert -> SweetAlert kalau ada
const showAlert = (message) => {
  if (window.Swal && typeof window.Swal.fire === 'function') {
    window.Swal.fire({
      icon: 'warning',
      title: 'Perhatian',
      text: message,
      confirmButtonText: 'OK',
    })
  } else {
    alert(message)
  }
}

export default function Create({
  siteOptions = [],
  originOptions = [],
  prefill = null,
  damageLocations = [],
  damageTypes = [],
  severityClasses = [],
}) {
  const page = usePage()
  const { errors } = page.props

  /* ============================
     ✅ CARRY RETURN_URL: balik ke page asal (trees?page=2&filter=...)
     ============================ */
  const indexUrl = useMemo(() => {
    try {
      const url = page.url || ''
      const q = url.includes('?') ? url.split('?')[1] : ''
      const sp = new URLSearchParams(q)
      const ret = sp.get('return_url') || sp.get('return') // jaga-jaga
      if (ret) return ret
    } catch {}

    // fallback: balik ke index normal
    return route('trees.index')
  }, [page.url])

  const [isSubmitting, setIsSubmitting] = useState(false)

  // quick-store state (step 1, auto)
  const [quickSaving, setQuickSaving] = useState(false)
  const [quickError, setQuickError] = useState('')
  const [draftTreeId, setDraftTreeId] = useState(null)

  // responsive map height
  const [mapHeight, setMapHeight] = useState(320)
  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth
      if (w < 480) setMapHeight(240)
      else if (w < 768) setMapHeight(300)
      else if (w < 1024) setMapHeight(360)
      else setMapHeight(420)
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  const [form, setForm] = useState({
    code: '',
    rfid_tag: '',
    scientific_name: '',
    local_name: '',
    family: '',
    genus: '',
    site_id: '',
    origin_id: '', // master origin (FK)
    origin: '', // teks, akan diisi backend jika kosong
    planted_at: '',
    gps_lat: '',
    gps_lng: '',
    elevation_mdpl: '',
    location_desc: '',
    diameter_dbh_cm: '',
    height_est_m: '',
    // faktor biomassa
    berat_jenis: '',
    bef_pohon: '',
    angka_bentuk: '',
    // status tidak dikirim, backend pakai default 'sehat'
  })
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  /* ========= STATE KERUSAKAN AWAL (inventaris) ========= */

  const [damageDraft, setDamageDraft] = useState({
    location_id: '',
    type_id: '',
    severity_id: '',
  })

  const [damageItems, setDamageItems] = useState([])

  // lokasi yang dipilih & cek apakah "0 — Tidak ada kerusakan"
  const selectedLocation = damageLocations.find(
    (loc) => String(loc.id) === String(damageDraft.location_id || ''),
  )

  const isZeroLocation =
    selectedLocation &&
    (selectedLocation.code === 0 ||
      selectedLocation.code === '0' ||
      selectedLocation.code === '00')

  // kalau X diganti ke code=0, kosongkan Y & Z
  useEffect(() => {
    if (!damageDraft.location_id) return
    const loc = damageLocations.find(
      (l) => String(l.id) === String(damageDraft.location_id),
    )
    const zero =
      loc && (loc.code === 0 || loc.code === '0' || loc.code === '00')

    if (zero) {
      setDamageDraft((prev) => ({
        ...prev,
        type_id: '',
        severity_id: '',
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [damageDraft.location_id])

  const addDamageItem = () => {
    const { location_id, type_id, severity_id } = damageDraft

    // minimal harus punya lokasi
    if (!location_id) {
      showAlert('Pilih lokasi kerusakan terlebih dahulu.')
      return
    }

    // Kalau bukan lokasi 0 → Y & Z wajib diisi
    if (!isZeroLocation && (!type_id || !severity_id)) {
      showAlert(
        'Untuk lokasi selain "0 — Tidak ada kerusakan", tipe dan tingkat keparahan wajib diisi.',
      )
      return
    }

    // Cegah duplikat persis sama (untuk lokasi 0: duplikat = lokasi sama dan Y/Z sama2 kosong)
    const exists = damageItems.some(
      (it) =>
        String(it.location_id) === String(location_id) &&
        String(it.type_id || '') === String(type_id || '') &&
        String(it.severity_id || '') === String(severity_id || ''),
    )
    if (exists) {
      showAlert('Kombinasi kerusakan ini sudah ada dalam daftar.')
      return
    }

    const loc = damageLocations.find((x) => String(x.id) === String(location_id))
    const typ =
      !isZeroLocation && type_id
        ? damageTypes.find((x) => String(x.id) === String(type_id))
        : null
    const sev =
      !isZeroLocation && severity_id
        ? severityClasses.find((x) => String(x.id) === String(severity_id))
        : null

    setDamageItems((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(), // key lokal
        location_id,
        type_id: isZeroLocation ? null : type_id,
        severity_id: isZeroLocation ? null : severity_id,
        // simpan juga kode X/Y/Z supaya bisa dikirim ke backend
        damage_location_code: loc?.code ?? null,
        damage_type_code: typ?.code ?? null,
        severity_code: sev?.code ?? null,
        // label untuk tampilan
        location_label: loc
          ? `${loc.code ?? ''} ${loc.name ?? ''}`.trim()
          : `ID ${location_id}`,
        type_label: typ
          ? `${typ.code ?? ''} ${typ.name ?? ''}`.trim()
          : '-', // untuk lokasi 0
        severity_label: sev
          ? `${sev.code ?? ''}${
              sev.min_percent != null && sev.max_percent != null
                ? ` (${sev.min_percent}-${sev.max_percent}%)`
                : ''
            }`.trim()
          : '-', // untuk lokasi 0
      },
    ])

    // reset draft
    setDamageDraft({
      location_id: '',
      type_id: '',
      severity_id: '',
    })
  }

  const removeDamageItem = (id) => {
    setDamageItems((prev) => prev.filter((x) => x.id !== id))
  }

  /* ========= STEP 1: Quick Save (auto setelah RFID terisi) ========= */

  const handleQuickSave = async (overrideUid) => {
    setQuickError('')

    const normalized = normalizeUid(overrideUid || form.rfid_tag)
    if (!normalized) {
      setQuickError('Silakan scan ID RFID terlebih dahulu.')
      return
    }

    const csrfToken = document
      .querySelector('meta[name="csrf-token"]')
      ?.getAttribute('content')

    if (!csrfToken) {
      setQuickError('CSRF token tidak ditemukan. Coba reload halaman.')
      return
    }

    try {
      setQuickSaving(true)

      const fd = new FormData()
      fd.append('rfid_tag', normalized)
      if (form.site_id) {
        fd.append('site_id', form.site_id)
      }

      const response = await fetch(route('trees.quick-store'), {
        method: 'POST',
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          'X-Requested-With': 'XMLHttpRequest',
          Accept: 'application/json',
        },
        body: fd,
      })

      if (!response.ok) {
        if (response.status === 422) {
          const data = await response.json().catch(() => null)
          const msg =
            data?.errors?.rfid_tag?.[0] ||
            data?.message ||
            'Gagal menyimpan ID. Periksa kembali data.'
          setQuickError(msg)
        } else {
          const data = await response.json().catch(() => null)
          const msg =
            data?.message ||
            `Gagal quick save (status ${response.status}). Coba lagi.`
          setQuickError(msg)
        }
        return
      }

      const data = await response.json().catch(() => null)

      // Expect: { tree: { id, code, rfid_tag, ... }, edit_url: '...' }
      const treePayload = data?.tree ?? data ?? null

      if (treePayload?.id) {
        setDraftTreeId(treePayload.id)
        setForm((prev) => ({
          ...prev,
          code: treePayload.code || prev.code,
          rfid_tag: normalizeUid(treePayload.rfid_tag || normalized),
        }))

        if (window.Swal && typeof window.Swal.fire === 'function') {
          window.Swal.fire({
            icon: 'success',
            title: 'Data pohon tersimpan',
            text:
              'Data pohon berhasil ditambahkan. Anda dapat melengkapi detailnya, atau melanjutkannya kembali nanti melalui menu Edit.',
            confirmButtonText: 'Oke',
          })
        } else {
          alert(
            'Data pohon berhasil ditambahkan. Anda dapat melengkapi detailnya, atau melanjutkannya kembali nanti melalui menu Edit.',
          )
        }
      }
    } catch (err) {
      console.error(err)
      setQuickError('Terjadi kesalahan jaringan saat quick save.')
    } finally {
      setQuickSaving(false)
    }
  }

  // Prefill dari backend (misalnya dari /scan?rfid=...) + AUTO quick save
  useEffect(() => {
    if (prefill?.rfid_tag) {
      const normalized = normalizeUid(prefill.rfid_tag)

      setForm((prev) => ({
        ...prev,
        rfid_tag: normalized,
      }))

      handleQuickSave(normalized)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill])

  /* ========= FOTO: kamera + list foto + pilih profil ========= */

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)

  // semua foto yang diambil dari kamera
  const [capturedPhotos, setCapturedPhotos] = useState([]) // {id,file,url}
  const [profilePhotoId, setProfilePhotoId] = useState(null)

  // bersihkan objectURL ketika list berubah / komponen unmount
  useEffect(() => {
    return () => {
      capturedPhotos.forEach((p) => {
        try {
          URL.revokeObjectURL(p.url)
        } catch {}
      })
    }
  }, [capturedPhotos])

  // Lock/unlock scroll ketika modal preview terbuka
  useEffect(() => {
    const original = document.body.style.overflow
    if (previewOpen) document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [previewOpen])

  // Esc untuk menutup preview
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setPreviewOpen(false)
    }
    if (previewOpen) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen])

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [facingMode, setFacingMode] = useState('environment')
  const [cameraError, setCameraError] = useState('')

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API tidak didukung di browser ini.')
      return
    }
    try {
      stopCamera()
      setCameraError('')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCameraReady(true)
      }
    } catch {
      setCameraError('Gagal mengakses kamera. Cek izin kamera di browser.')
      setCameraReady(false)
    }
  }

  const stopCamera = () => {
    try {
      streamRef.current?.getTracks()?.forEach((t) => t.stop())
    } catch {}
    streamRef.current = null
    setCameraReady(false)
  }

  const switchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
  }

  // Nyalakan kamera ketika komponen mount
  useEffect(() => {
    startCamera()
    return () => stopCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // kalau facingMode berubah dan belum ada stream, nyalakan lagi
  useEffect(() => {
    if (!streamRef.current) startCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode])

  // ===== Helpers watermark =====
  const formatTimestamp = (d = new Date(), tz = 'Asia/Jakarta') => {
    const dtf = new Intl.DateTimeFormat('id-ID', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    const parts = dtf
      .formatToParts(d)
      .reduce((acc, p) => ((acc[p.type] = p.value), acc), {})
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} WIB`
  }

  const drawWatermark = (ctx, w, h, lines, position = 'bottom-right') => {
    const fontSize = Math.max(12, Math.round(w * 0.025))
    ctx.font = `${fontSize}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`
    ctx.textBaseline = 'bottom'

    const padding = Math.round(fontSize * 0.6)
    const lineGap = Math.round(fontSize * 0.4)
    const metrics = lines.map((t) => ctx.measureText(t))
    const textWidth = Math.max(...metrics.map((m) => m.width))
    const textHeight = metrics.length * fontSize + (metrics.length - 1) * lineGap

    let x, y
    switch (position) {
      case 'bottom-left':
        x = padding
        y = h - padding
        break
      case 'top-right':
        x = w - padding - textWidth
        y = padding + textHeight
        break
      case 'top-left':
        x = padding
        y = padding + textHeight
        break
      default:
        x = w - padding - textWidth
        y = h - padding // bottom-right
    }

    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    const boxX = x - Math.round(padding * 0.7)
    const boxY = y - textHeight - Math.round(padding * 0.7)
    const boxW = textWidth + Math.round(padding * 1.4)
    const boxH = textHeight + Math.round(padding * 1.4)
    ctx.fillRect(boxX, boxY, boxW, boxH)

    ctx.fillStyle = '#fff'
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = Math.round(fontSize * 0.2)

    let curY = y - (metrics.length - 1) * (fontSize + lineGap)
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, curY + i * (fontSize + lineGap))
    }
    ctx.restore()
  }

  /* ========= GNSS (Bluetooth GNSS lewat Geolocation) ========= */

  const gnssWatchIdRef = useRef(null)

  const [gnss, setGnss] = useState({
    lat: null,
    lng: null,
    accuracy: null,
    speed: null,
    heading: null,
    error: null,
  })

  const [gnssActive, setGnssActive] = useState(false)

  const startGnss = () => {
    if (!('geolocation' in navigator)) {
      setGnss((prev) => ({
        ...prev,
        error: 'Browser tidak mendukung Geolocation API',
      }))
      return
    }

    // kalau sudah aktif, jangan bikin watch lagi
    if (gnssWatchIdRef.current != null) return

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const c = pos.coords
        const lat = Number(c.latitude.toFixed(7))
        const lng = Number(c.longitude.toFixed(7))

        setGnss({
          lat,
          lng,
          accuracy: c.accuracy,
          speed: c.speed,
          heading: c.heading,
          error: null,
        })

        // koordinat form SELALU diisi dari GNSS (tidak bisa manual)
        set('gps_lat', String(lat))
        set('gps_lng', String(lng))
      },
      (err) => {
        setGnss((prev) => ({
          ...prev,
          error: err.message || 'Gagal membaca posisi GNSS',
        }))
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 8000,
      },
    )

    gnssWatchIdRef.current = id
    setGnssActive(true)
  }

  // AUTO: aktifkan GNSS ketika halaman dibuka
  useEffect(() => {
    startGnss()
    // cleanup di unmount
    return () => {
      if (gnssWatchIdRef.current != null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(gnssWatchIdRef.current)
        gnssWatchIdRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Ambil foto → HARUS pakai koordinat dari GNSS
  const takePhoto = async () => {
    const video = videoRef.current
    if (!video) return

    // 1) Pastikan koordinat GNSS sudah ada
    if (!gnss.lat || !gnss.lng) {
      showAlert(
        'Koordinat belum terbaca dari perangkat GNSS. Pastikan GNSS menyala & terhubung, lalu tunggu sampai Lat/Lon muncul.',
      )
      return
    }

    const latTxt = String(gnss.lat)
    const lngTxt = String(gnss.lng)

    // sync ke form (biar ikut tersimpan ke DB)
    set('gps_lat', latTxt)
    set('gps_lng', lngTxt)

    // 2) Render frame + watermark
    const w = video.videoWidth
    const h = video.videoHeight
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')

    ctx.drawImage(video, 0, 0, w, h)

    const coordLine = `Koordinat: ${latTxt}, ${lngTxt}`
    const timeLine = `Waktu: ${formatTimestamp(new Date(), 'Asia/Jakarta')}`
    drawWatermark(ctx, w, h, [coordLine, timeLine], 'bottom-right')

    await new Promise((r) => setTimeout(r))

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `tree_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        const id = Date.now() + Math.random()
        const url = URL.createObjectURL(file)

        setCapturedPhotos((prev) => [...prev, { id, file, url }])

        // kalau belum ada foto profil, foto pertama otomatis jadi profil
        setProfilePhotoId((prev) => (prev == null ? id : prev))
      },
      'image/jpeg',
      0.9,
    )
  }

  const removeCapturedPhoto = (id) => {
    setCapturedPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) {
        try {
          URL.revokeObjectURL(target.url)
        } catch {}
      }
      const next = prev.filter((p) => p.id !== id)
      // kalau yang dihapus adalah foto profil, pindah ke foto lain
      if (profilePhotoId === id) {
        setProfilePhotoId(next.length ? next[0].id : null)
      }
      return next
    })
  }

  const selectedProfilePhoto =
    capturedPhotos.find((p) => p.id === profilePhotoId) ||
    capturedPhotos[capturedPhotos.length - 1] ||
    null

  /* ========= STEP 2: Submit (lengkapi detail) ========= */
  const submit = (e) => {
    e.preventDefault()

    // WAJIB: koordinat sudah ada (dari GNSS)
    if (!form.gps_lat || !form.gps_lng) {
      showAlert(
        'Koordinat belum ada. Pastikan GNSS sudah terbaca (Lat/Lon muncul) sebelum menyimpan.',
      )
      return
    }

    if (!capturedPhotos.length) {
      showAlert('Silakan ambil minimal 1 foto pohon terlebih dahulu.')
      return
    }

    setIsSubmitting(true)

    // jangan kirim status dari FE, biarkan backend yang set default
    const { code, ...rest } = form

    // ambil kombinasi kerusakan pertama (kalau ada)
    const firstDamage = damageItems[0] || null

    // Foto profil = foto yang dipilih, kalau belum pilih, pakai foto pertama
    const profile =
      capturedPhotos.find((p) => p.id === profilePhotoId) ||
      capturedPhotos[0] ||
      null

    // Foto log = semua foto kecuali foto profil
    const logPhotos = capturedPhotos
      .filter((p) => !profile || p.id !== profile.id)
      .map((p) => p.file)

    const payload = {
      ...rest,
      rfid_tag: normalizeUid(form.rfid_tag),
      site_id: form.site_id || null,
      origin_id: form.origin_id || null, // kirim id master
      origin: form.origin || null, // boleh kosong; backend auto-isi dari master
      gps_lat: form.gps_lat === '' ? null : Number(form.gps_lat),
      gps_lng: form.gps_lng === '' ? null : Number(form.gps_lng),
      elevation_mdpl:
        form.elevation_mdpl === '' ? null : Number(form.elevation_mdpl),
      diameter_dbh_cm:
        form.diameter_dbh_cm === '' ? null : Number(form.diameter_dbh_cm),
      height_est_m:
        form.height_est_m === '' ? null : Number(form.height_est_m),
      // faktor biomassa
      berat_jenis: form.berat_jenis === '' ? null : Number(form.berat_jenis),
      bef_pohon: form.bef_pohon === '' ? null : Number(form.bef_pohon),
      angka_bentuk:
        form.angka_bentuk === '' ? null : Number(form.angka_bentuk),
      planted_at: form.planted_at || null,
      // 🔹 foto profil pohon (1 file)
      photo_file: profile ? profile.file : null,
      // 🔹 foto-foto log awal / riwayat monitoring (bisa banyak, bisa kosong kalau cuma profil)
      log_photo_files: logPhotos,
      // kirim daftar kerusakan awal (optional)
      ik_items:
        damageItems.length > 0
          ? damageItems.map((it) => ({
              damage_location_id: it.location_id,
              damage_type_id: it.type_id || null,
              severity_class_id: it.severity_id || null,
              damage_location_code: it.damage_location_code || null,
              damage_type_code: it.damage_type_code || null,
              severity_code: it.severity_code || null,
            }))
          : [],
      // legacy single-field X/Y/Z → dipakai backend kalau ik_items kosong
      damage_location_code: firstDamage?.damage_location_code ?? null,
      damage_type_code: firstDamage?.damage_type_code ?? null,
      severity_code: firstDamage?.severity_code ?? null,
      // izinkan backend update koordinat pada saat create / lengkapi pertama
      allow_gps_edit: 1,
    }

    const options = {
      forceFormData: true,
      onFinish: () => setIsSubmitting(false),
      // ✅ sukses balik ke return_url asal list
      onSuccess: () => router.visit(indexUrl),
    }

    // Kalau sudah quick-save → update pohon existing
    if (draftTreeId) {
      router.post(
        route('trees.update', draftTreeId),
        {
          ...payload,
          _method: 'put',
        },
        options,
      )
    } else {
      // Jalur create normal (tanpa quick-save)
      router.post(route('trees.store'), payload, options)
    }
  }

  const inputCls = (name) =>
    `mt-1 w-full max-w-full border rounded-lg px-3 py-2 text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
      errors?.[name]
        ? 'border-red-300 focus:ring-red-200'
        : 'border-zinc-300'
    }`

  return (
    <Layout title="Tambah Pohon">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">
            Tambah Pohon
          </h1>
          <Link
            href={indexUrl}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50"
          >
            ← Kembali
          </Link>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5 md:p-6">
          {/* Step explanation */}
          <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 text-xs sm:text-sm text-emerald-800">
            <div className="font-semibold mb-0.5">Alur input:</div>
            <ol className="list-decimal ml-4 space-y-0.5">
              <li>
                Scan / isi ID RFID Tag. Sistem akan otomatis menyimpan ID &amp;
                kode pohon.
              </li>
              <li>
                GNSS (Garmin) aktif &amp; terhubung ke HP → koordinat akan
                otomatis terbaca dan mengisi field di bawah.
              </li>
              <li>
                Ambil beberapa foto (watermark menggunakan koordinat GNSS),
                pilih salah satu sebagai foto profil pohon, lengkapi detail,
                lalu klik <b>Simpan</b>.
              </li>
            </ol>
          </div>

          <form
            onSubmit={submit}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5"
          >
            {/* Code (auto) */}
            <div>
              <label className="text-sm">Kode Pohon</label>
              <input
                className="mt-1 w-full border rounded-lg px-3 py-2 bg-gray-50 text-gray-600"
                value={form.code || ''}
                placeholder="Auto — e.g. P-00001"
                disabled
                readOnly
              />
              {draftTreeId && (
                <p className="text-xs text-emerald-600 mt-1">
                  Kode pohon sudah dibuat dan tersimpan di database.
                </p>
              )}
            </div>

            {/* RFID */}
            <div className="md:col-span-2">
              <div className="text-sm font-medium">ID RFID Tag *</div>
              <div className="mt-1 flex flex-col sm:flex-row gap-2">
                <input
                  className={inputCls('rfid_tag')}
                  value={form.rfid_tag}
                  placeholder="Otomatis dari hasil scanner"
                  readOnly
                  required
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Setelah ID RFID terbaca, sistem akan otomatis menyimpan data
                dasar pohon (ID &amp; kode). Field ini tidak dapat diisi
                manual.
              </p>
              {quickSaving && (
                <p className="text-xs text-emerald-600 mt-1">
                  Menyimpan data dasar pohon...
                </p>
              )}
              {quickError && (
                <p className="text-xs text-red-600 mt-1">{quickError}</p>
              )}
              {errors?.rfid_tag && (
                <p className="text-sm text-red-600 mt-1">{errors.rfid_tag}</p>
              )}
            </div>

            {/* Names */}
            <div>
              <label className="text-sm">Nama Ilmiah</label>
              <input
                className={inputCls('scientific_name')}
                value={form.scientific_name}
                onChange={(e) => set('scientific_name', e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">Nama Lokal *</label>
              <input
                className={inputCls('local_name')}
                value={form.local_name}
                onChange={(e) => set('local_name', e.target.value)}
                required
              />
            </div>

            {/* Family/Genus */}
            <div>
              <label className="text-sm">Family</label>
              <input
                className={inputCls('family')}
                value={form.family}
                onChange={(e) => set('family', e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">Genus</label>
              <input
                className={inputCls('genus')}
                value={form.genus}
                onChange={(e) => set('genus', e.target.value)}
              />
            </div>

            {/* Site & Origin (Master) */}
            <div>
              <label className="text-sm">Site (Master)</label>
              <select
                className={inputCls('site_id')}
                value={form.site_id}
                onChange={(e) => set('site_id', e.target.value)}
              >
                <option value="">— Pilih Site —</option>
                {siteOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors?.site_id && (
                <p className="text-sm text-red-600 mt-1">{errors.site_id}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Kelola master di menu <b>Sites</b>.
              </p>
            </div>
            <div>
              <label className="text-sm">Asal (Origin, Master)</label>
              <select
                className={inputCls('origin_id')}
                value={form.origin_id}
                onChange={(e) => set('origin_id', e.target.value)}
              >
                <option value="">— Pilih Asal —</option>
                {originOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.code ? `${o.code} — ${o.name}` : o.name}
                  </option>
                ))}
              </select>
              {errors?.origin_id && (
                <p className="text-sm text-red-600 mt-1">{errors.origin_id}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Kelola master di menu <b>Tree Origins</b>.
              </p>
            </div>

            {/* Tanggal Tanam & Elevasi */}
            <div>
              <label className="text-sm">Tanggal Tanam/Inventory</label>
              <input
                type="date"
                className={inputCls('planted_at')}
                value={form.planted_at}
                onChange={(e) => set('planted_at', e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">Elevasi (mdpl)</label>
              <input
                type="number"
                step="any"
                className={inputCls('elevation_mdpl')}
                value={form.elevation_mdpl}
                onChange={(e) => set('elevation_mdpl', e.target.value)}
              />
            </div>

            {/* Measurements */}
            <div>
              <label className="text-sm">Diameter DBH (cm)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputCls('diameter_dbh_cm')}
                value={form.diameter_dbh_cm}
                onChange={(e) => set('diameter_dbh_cm', e.target.value)}
                placeholder="mis. 12.50"
              />
            </div>
            <div>
              <label className="text-sm">Tinggi (m) — estimasi</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputCls('height_est_m')}
                value={form.height_est_m}
                onChange={(e) => set('height_est_m', e.target.value)}
                placeholder="mis. 7.30"
              />
            </div>

            {/* Faktor biomassa */}
            <div>
              <label className="text-sm">BJ (berat jenis kayu)</label>
              <input
                type="number"
                step="0.0001"
                min="0"
                className={inputCls('berat_jenis')}
                value={form.berat_jenis}
                onChange={(e) => set('berat_jenis', e.target.value)}
                placeholder="mis. 0.65"
              />
            </div>
            <div>
              <label className="text-sm">BEF pohon</label>
              <input
                type="number"
                step="0.0001"
                min="0"
                className={inputCls('bef_pohon')}
                value={form.bef_pohon}
                onChange={(e) => set('bef_pohon', e.target.value)}
                placeholder="mis. 1.3"
              />
            </div>
            <div>
              <label className="text-sm">f (angka bentuk)</label>
              <input
                type="number"
                step="0.0001"
                min="0"
                className={inputCls('angka_bentuk')}
                value={form.angka_bentuk}
                onChange={(e) => set('angka_bentuk', e.target.value)}
                placeholder="mis. 0.7"
              />
            </div>

            {/* ========= KERUSAKAN AWAL (opsional) ========= */}
            <div className="md:col-span-2">
              <div className="border rounded-lg p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <div className="text-sm font-medium">
                      Kerusakan awal (opsional)
                    </div>
                    <p className="text-xs text-gray-500">
                      Isi jika saat inventaris pohon sudah memiliki kerusakan
                      yang ingin dicatat sebagai log awal. Jika memilih lokasi
                      &quot;0 — Tidak ada kerusakan&quot; saja, status akan
                      dianggap <b>Sehat</b>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-3 items-end">
                  <div className="md:col-span-1">
                    <label className="text-xs text-gray-600">
                      Lokasi kerusakan (X)
                    </label>
                    <select
                      className={inputCls('damage_location')}
                      value={damageDraft.location_id}
                      onChange={(e) =>
                        setDamageDraft((prev) => ({
                          ...prev,
                          location_id: e.target.value,
                        }))
                      }
                    >
                      <option value="">Pilih lokasi...</option>
                      {damageLocations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.code} — {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-1">
                    <label className="text-xs text-gray-600">
                      Tipe kerusakan (Y)
                    </label>
                    <select
                      className={inputCls('damage_type')}
                      value={damageDraft.type_id}
                      onChange={(e) =>
                        setDamageDraft((prev) => ({
                          ...prev,
                          type_id: e.target.value,
                        }))
                      }
                      disabled={isZeroLocation}
                    >
                      <option value="">Pilih tipe...</option>
                      {damageTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code} — {t.name}
                        </option>
                      ))}
                    </select>
                    {isZeroLocation && (
                      <p className="mt-1 text-[11px] text-gray-500">
                        Untuk lokasi &quot;0 — Tidak ada kerusakan&quot;, tipe
                        tidak perlu diisi.
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-1">
                    <label className="text-xs text-gray-600">
                      Tingkat keparahan (Z)
                    </label>
                    <select
                      className={inputCls('severity')}
                      value={damageDraft.severity_id}
                      onChange={(e) =>
                        setDamageDraft((prev) => ({
                          ...prev,
                          severity_id: e.target.value,
                        }))
                      }
                      disabled={isZeroLocation}
                    >
                      <option value="">Pilih tingkat...</option>
                      {severityClasses.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code}
                          {s.min_percent != null && s.max_percent != null
                            ? ` (${s.min_percent}-${s.max_percent}%)`
                            : ''}
                        </option>
                      ))}
                    </select>
                    {isZeroLocation && (
                      <p className="mt-1 text-[11px] text-gray-500">
                        Lokasi &quot;0 — Tidak ada kerusakan&quot; berarti
                        tidak ada tingkat keparahan.
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-1 flex items-end">
                    <button
                      type="button"
                      className="w-full inline-flex justify-center px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm"
                      onClick={addDamageItem}
                    >
                      + Tambah kerusakan
                    </button>
                  </div>
                </div>

                {damageItems.length > 0 && (
                  <div className="mt-3 border-t pt-3">
                    <div className="text-xs font-medium text-gray-700 mb-1">
                      Kerusakan tercatat:
                    </div>
                    <ul className="space-y-1 text-xs sm:text-sm">
                      {damageItems.map((it) => (
                        <li
                          key={it.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <span>
                            <b>X:</b> {it.location_label} | <b>Y:</b>{' '}
                            {it.type_label} | <b>Z:</b> {it.severity_label}
                          </span>
                          <button
                            type="button"
                            className="text-red-600 text-xs hover:underline"
                            onClick={() => removeDamageItem(it.id)}
                          >
                            Hapus
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Deskripsi */}
            <div className="md:col-span-2">
              <label className="text-sm">Deskripsi Lokasi</label>
              <textarea
                className={`${inputCls(
                  'location_desc',
                )} min-h-[96px] md:min-h-[120px]`}
                value={form.location_desc}
                onChange={(e) => set('location_desc', e.target.value)}
              />
            </div>

            {/* FOTO: Kamera */}
            <div className="md:col-span-1">
              <label className="text-sm">Kamera</label>

              <div className="mt-2 rounded-xl border overflow-hidden">
                <div className="bg-zinc-50 px-2 py-1 text-xs text-zinc-600 flex items-center justify-between">
                  <span>
                    {cameraReady ? 'Camera ready' : 'Mengaktifkan kamera…'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="px-2 py-0.5 rounded border text-xs"
                      onClick={switchCamera}
                    >
                      Switch
                    </button>
                  </div>
                </div>
                <div className="relative bg-black">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full max-h-64 sm:max-h-72 object-contain bg-black"
                  />
                  {cameraError && (
                    <div className="absolute inset-0 grid place-items-center text-sm text-white/90 p-4 text-center">
                      {cameraError}
                    </div>
                  )}
                </div>
                <div className="p-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg bg-emerald-600 text-white disabled:opacity-50 w-full sm:w-auto"
                    onClick={takePhoto}
                    disabled={!cameraReady || !gnss.lat || !gnss.lng}
                  >
                    📸 Take Photo
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border w-full sm:w-auto"
                    onClick={stopCamera}
                  >
                    Stop
                  </button>
                </div>
              </div>

              {errors?.photo_file && (
                <p className="text-sm text-red-600 mt-1">{errors.photo_file}</p>
              )}
            </div>

            {/* FOTO: list & pilih profil */}
            <div className="md:col-span-1">
              <label className="text-sm">
                Foto yang sudah diambil &amp; pilih foto profil
              </label>

              {capturedPhotos.length === 0 ? (
                <p className="mt-2 text-xs text-gray-500">
                  Belum ada foto. Ambil minimal 1 foto menggunakan kamera di
                  sebelah kiri. Setelah ada beberapa foto, pilih salah satu
                  sebagai foto profil pohon. Foto lain akan disimpan sebagai
                  foto riwayat monitoring pertama.
                </p>
              ) : (
                <>
                  {selectedProfilePhoto && (
                    <div className="mt-2">
                      <div className="text-xs text-gray-600 mb-1">
                        Foto profil terpilih:
                      </div>
                      <img
                        src={selectedProfilePhoto.url}
                        alt="Foto profil terpilih"
                        className="h-32 w-full max-w-[180px] rounded-lg object-cover border cursor-pointer"
                        onClick={() => {
                          setPreviewUrl(selectedProfilePhoto.url)
                          setPreviewOpen(true)
                        }}
                      />
                    </div>
                  )}

                  <div className="mt-3">
                    <div className="text-xs font-medium text-gray-700 mb-1">
                      Semua foto ({capturedPhotos.length}) :
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {capturedPhotos.map((p) => {
                        const isProfile = p.id === profilePhotoId
                        return (
                          <div
                            key={p.id}
                            className={`relative border rounded-md overflow-hidden w-16 h-16 ${
                              isProfile ? 'ring-2 ring-emerald-500' : 'ring-0'
                            }`}
                          >
                            <img
                              src={p.url}
                              alt="Foto"
                              className="w-full h-full object-cover cursor-pointer"
                              onClick={() => {
                                setPreviewUrl(p.url)
                                setPreviewOpen(true)
                              }}
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/50 text-[10px] text-white text-center px-1">
                              <button
                                type="button"
                                className="underline"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setProfilePhotoId(p.id)
                                }}
                              >
                                {isProfile ? 'Profil ✓' : 'Jadikan profil'}
                              </button>
                            </div>
                            <button
                              type="button"
                              className="absolute top-0 right-0 bg-black/60 text-white text-[9px] px-1"
                              onClick={(e) => {
                                e.stopPropagation()
                                removeCapturedPhoto(p.id)
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* GNSS Status & Koordinat */}
            <div className="md:col-span-2">
              <p className="text-[11px] text-gray-600 mb-2">
                Koordinat diambil otomatis dari perangkat GNSS (Bluetooth).
                Field tidak bisa diisi manual.
              </p>

              <div className="inline-block rounded-lg border bg-white px-3 py-2 shadow-sm text-xs">
                <div className="font-semibold mb-1">Garmin GNSS Live</div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <div>
                    Lat: <span className="font-mono">{gnss.lat ?? '---'}</span>
                  </div>
                  <div>
                    Lon: <span className="font-mono">{gnss.lng ?? '---'}</span>
                  </div>
                </div>
                {gnss.error && (
                  <p className="mt-1 text-[11px] text-red-600">{gnss.error}</p>
                )}
              </div>
            </div>

            {/* KOORDINAT (locked) */}
            <div className="md:col-span-2">
              <label className="text-sm block">Koordinat</label>
              <div className="mt-1 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    className={inputCls('gps_lat')}
                    value={form.gps_lat}
                    readOnly
                    placeholder="-6.175"
                    inputMode="decimal"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    className={inputCls('gps_lng')}
                    value={form.gps_lng}
                    readOnly
                    placeholder="106.827"
                    inputMode="decimal"
                  />
                </div>
              </div>
            </div>

            {/* Map (display posisi, tanpa ubah form) */}
            <div className="md:col-span-2">
              <label className="text-sm">Pilih Koordinat di Peta</label>
              <div className="mt-2 rounded-xl overflow-hidden border">
                <MapPicker
                  value={{
                    lat: form.gps_lat ? parseFloat(form.gps_lat) : null,
                    lng: form.gps_lng ? parseFloat(form.gps_lng) : null,
                  }}
                  onChange={undefined}
                  height={mapHeight}
                  zoom={16}
                  autoLocate={false}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="md:col-span-2 flex flex-col sm:flex-row gap-2 pt-2">
              <button
                className="w-full sm:w-auto px-4 py-2 bg-emerald-600 text-white rounded-lg disabled:opacity-60"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Menyimpan…' : 'Simpan'}
              </button>
              <Link
                href={indexUrl}
                className="w-full sm:w-auto px-4 py-2 bg-gray-200 rounded-lg text-center"
              >
                Batal
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Modal Preview Gambar (foto apapun yang diklik) */}
      {previewOpen && previewUrl && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-[92vw] max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewUrl}
              alt="Preview besar"
              className="max-w-[92vw] max-h-[92vh] rounded-lg shadow-2xl object-contain"
            />
            <button
              type="button"
              className="absolute top-2 right-2 px-3 py-1.5 rounded-md bg-white/90 hover:bg-white shadow"
              onClick={() => setPreviewOpen(false)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
