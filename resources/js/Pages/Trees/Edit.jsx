import React, { useEffect, useRef, useState, useMemo } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'
import MapPicker from '../../Components/MapPicker'

const toPublicUrl = (path) => {
  if (!path) return null
  return `/storage/${path.replace(/^\/?storage\//, '').replace(/^\/+/, '')}`
}

// Ambil query param (return_url)
const getQueryParam = (key) => {
  try {
    return new URLSearchParams(window.location.search).get(key)
  } catch {
    return null
  }
}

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

export default function Edit({
  item,
  siteOptions = [],
  originOptions = [],
  damageLocations = [],
  damageTypes = [],
  severityClasses = [],
  initialDamages = [],
}) {
  const { errors } = usePage().props
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ✅ RETURN URL: prioritas query param, fallback meta, fallback trees.index
  const meta = item?.meta || {}
  const returnUrl = useMemo(() => {
    const q = getQueryParam('return_url')
    const fromMeta = meta?.return_url || meta?.returnUrl
    return q || fromMeta || null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta?.return_url, meta?.returnUrl])

  const backHref = returnUrl || route('trees.index')

  // URL foto lama (profil existing)
  const existingPhotoUrl = item.photo_url ?? toPublicUrl(item.photo_path)

  // Map height responsif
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
    rfid_tag: item.rfid_tag ?? '',

    scientific_name: item.scientific_name ?? '',
    local_name: item.local_name ?? '',
    family: item.family ?? '',
    genus: item.genus ?? '',

    site_id: item.site_id ? String(item.site_id) : '',
    site_name: item.site_name ?? '',

    // ✅ penting: origin_id harus dari controller (item.origin_id)
    origin_id: item.origin_id ? String(item.origin_id) : '',
    origin: item.origin ?? '',

    planted_at: item.planted_at ?? '',

    gps_lat: item.gps_lat ?? '',
    gps_lng: item.gps_lng ?? '',
    elevation_mdpl: item.elevation_mdpl ?? '',

    diameter_dbh_cm: item.diameter_dbh_cm ?? '',
    height_est_m: item.height_est_m ?? '',

    berat_jenis: item.berat_jenis ?? '',
    bef_pohon: item.bef_pohon ?? '',
    angka_bentuk: item.angka_bentuk ?? '',

    location_desc: item.location_desc ?? '',
  })
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  /* ========= FIX ORIGIN (MASTER) =========
   * Saat user pilih origin_id:
   * - simpan origin_id
   * - sinkronkan origin(text) dari originOptions (name)
   * Saat dikosongkan:
   * - origin_id kosong
   * - origin jadi kosong
   */
  // ✅ AUTO SELECT ORIGIN SAAT LOAD (DATA LAMA)
  // Kalau origin_id kosong tapi origin (text) ada,
  // dan ketemu di originOptions → langsung pilih
  useEffect(() => {
    if (form.origin_id) return
    if (!form.origin) return
    if (!originOptions.length) return

    const found = originOptions.find(
      (o) =>
        o.name?.toLowerCase().trim() ===
        form.origin.toLowerCase().trim()
    )

    if (found) {
      setForm((prev) => ({
        ...prev,
        origin_id: String(found.id),
        origin: found.name,
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originOptions])

  const onChangeOrigin = (e) => {
    const val = e.target.value
    if (!val) {
      setForm((prev) => ({ ...prev, origin_id: '', origin: '' }))
      return
    }

    const found = originOptions.find((o) => String(o.id) === String(val))
    setForm((prev) => ({
      ...prev,
      origin_id: String(val),
      origin: found?.name ?? prev.origin ?? '',
    }))
  }

  // ✅ kalau origin_id sudah ada tapi origin text kosong (atau belum sinkron), kita isi otomatis
  useEffect(() => {
    if (!form.origin_id) return
    const found = originOptions.find((o) => String(o.id) === String(form.origin_id))
    if (!found) return
    if (!form.origin || String(form.origin).trim() === '') {
      set('origin', found.name ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.origin_id, originOptions])

  /* ========= MODE EDIT KOORDINAT (URGENT) ========= */
  const [allowGpsEdit, setAllowGpsEdit] = useState(false)
  const allowGpsEditRef = useRef(false)
  useEffect(() => {
    allowGpsEditRef.current = allowGpsEdit
  }, [allowGpsEdit])

  /* ========= KERUSAKAN AWAL (inventaris) ========= */
  const [damageDraft, setDamageDraft] = useState({
    location_id: '',
    type_id: '',
    severity_id: '',
  })

  const buildDamageItemFromInitial = (raw) => {
    if (!raw || typeof raw !== 'object') return null

    const locId = raw.damage_location_id ?? raw.location_id ?? null
    const typeId = raw.damage_type_id ?? raw.type_id ?? null
    const sevId = raw.severity_class_id ?? raw.severity_id ?? null

    const locCodeRaw = raw.damage_location_code ?? null
    const typeCodeRaw = raw.damage_type_code ?? null
    const sevCodeRaw = raw.severity_code ?? null

    const loc = locId ? damageLocations.find((x) => String(x.id) === String(locId)) : null
    const typ = typeId ? damageTypes.find((x) => String(x.id) === String(typeId)) : null
    const sev = sevId ? severityClasses.find((x) => String(x.id) === String(sevId)) : null

    const damage_location_code = loc?.code ?? locCodeRaw ?? null
    const damage_type_code = typ?.code ?? typeCodeRaw ?? null
    const severity_code = sev?.code ?? sevCodeRaw ?? null

    const location_label = loc
      ? `${loc.code ?? ''} ${loc.name ?? ''}`.trim()
      : damage_location_code
        ? String(damage_location_code).trim()
        : locId != null
          ? `ID ${locId}`
          : '—'

    const type_label = typ
      ? `${typ.code ?? ''} ${typ.name ?? ''}`.trim()
      : damage_type_code
        ? String(damage_type_code).trim()
        : typeId != null
          ? `ID ${typeId}`
          : '-'

    const severity_label = (() => {
      if (sev) {
        const base = sev.code ?? ''
        if (sev.min_percent != null && sev.max_percent != null) {
          return `${base} (${sev.min_percent}-${sev.max_percent}%)`.trim()
        }
        return base || `ID ${sev.id}`
      }
      if (severity_code) return String(severity_code)
      if (sevId != null) return `ID ${sevId}`
      return '-'
    })()

    if (
      locId === null &&
      typeId === null &&
      sevId === null &&
      !damage_location_code &&
      !damage_type_code &&
      !severity_code
    ) {
      return null
    }

    return {
      id: Date.now() + Math.random(),
      location_id: locId != null ? String(locId) : '',
      type_id: typeId != null ? String(typeId) : '',
      severity_id: sevId != null ? String(sevId) : '',
      damage_location_code,
      damage_type_code,
      severity_code,
      location_label,
      type_label,
      severity_label,
    }
  }

  const [damageItems, setDamageItems] = useState(() => {
    if (!Array.isArray(initialDamages) || !initialDamages.length) return []
    return initialDamages.map((raw) => buildDamageItemFromInitial(raw)).filter(Boolean)
  })

  const selectedLocation = damageLocations.find(
    (loc) => String(loc.id) === String(damageDraft.location_id || ''),
  )

  const isZeroLocation =
    selectedLocation &&
    (selectedLocation.code === 0 ||
      selectedLocation.code === '0' ||
      selectedLocation.code === '00')

  useEffect(() => {
    if (!damageDraft.location_id) return
    const loc = damageLocations.find((l) => String(l.id) === String(damageDraft.location_id))
    const zero = loc && (loc.code === 0 || loc.code === '0' || loc.code === '00')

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

    if (!location_id) {
      showAlert('Pilih lokasi kerusakan terlebih dahulu.')
      return
    }

    if (!isZeroLocation && (!type_id || !severity_id)) {
      showAlert('Untuk lokasi selain "0 — Tidak ada kerusakan", tipe dan tingkat keparahan wajib diisi.')
      return
    }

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
      !isZeroLocation && type_id ? damageTypes.find((x) => String(x.id) === String(type_id)) : null
    const sev =
      !isZeroLocation && severity_id
        ? severityClasses.find((x) => String(x.id) === String(severity_id))
        : null

    const damage_location_code = loc?.code ?? null
    const damage_type_code = typ?.code ?? null
    const severity_code = sev?.code ?? null

    setDamageItems((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        location_id,
        type_id: isZeroLocation ? null : type_id,
        severity_id: isZeroLocation ? null : severity_id,
        damage_location_code,
        damage_type_code,
        severity_code,
        location_label: loc ? `${loc.code ?? ''} ${loc.name ?? ''}`.trim() : `ID ${location_id}`,
        type_label: typ ? `${typ.code ?? ''} ${typ.name ?? ''}`.trim() : '-',
        severity_label: sev
          ? `${sev.code ?? ''}${
              sev.min_percent != null && sev.max_percent != null
                ? ` (${sev.min_percent}-${sev.max_percent}%)`
                : ''
            }`.trim()
          : '-',
      },
    ])

    setDamageDraft({ location_id: '', type_id: '', severity_id: '' })
  }

  const removeDamageItem = (id) => {
    setDamageItems((prev) => prev.filter((x) => x.id !== id))
  }

  /* ========= FOTO: banyak foto + pilih profil ========= */
  const [lightboxSrc, setLightboxSrc] = useState(null)
  const previewOpen = !!lightboxSrc

  const [capturedPhotos, setCapturedPhotos] = useState([])
  const [profilePhotoId, setProfilePhotoId] = useState(null)

  useEffect(() => {
    return () => {
      capturedPhotos.forEach((p) => {
        try {
          URL.revokeObjectURL(p.url)
        } catch {}
      })
    }
  }, [capturedPhotos])

  useEffect(() => {
    const original = document.body.style.overflow
    if (previewOpen) document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [previewOpen])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxSrc(null)
    }
    if (previewOpen) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen])

  // ---- CAMERA ----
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

  const switchCamera = () =>
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))

  useEffect(() => {
    startCamera()
    return () => stopCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
    const parts = dtf.formatToParts(d).reduce((acc, p) => ((acc[p.type] = p.value), acc), {})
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
        y = h - padding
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

  /* ========= GNSS LIVE ========= */
  const gnssWatchIdRef = useRef(null)
  const [gnss, setGnss] = useState({
    lat: item.gps_lat ?? null,
    lng: item.gps_lng ?? null,
    accuracy: null,
    speed: null,
    heading: null,
    error: null,
  })

  const startGnss = () => {
    if (!('geolocation' in navigator)) {
      setGnss((prev) => ({
        ...prev,
        error: 'Browser tidak mendukung Geolocation API',
      }))
      return
    }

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

        if (allowGpsEditRef.current) {
          set('gps_lat', String(lat))
          set('gps_lng', String(lng))
        }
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
  }

  const stopGnss = () => {
    if (gnssWatchIdRef.current != null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(gnssWatchIdRef.current)
      gnssWatchIdRef.current = null
    }
  }

  useEffect(() => {
    if (allowGpsEdit) startGnss()
    else stopGnss()

    return () => stopGnss()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowGpsEdit])

  const takePhoto = async () => {
    const video = videoRef.current
    if (!video) return

    if (!gnss.lat || !gnss.lng) {
      showAlert(
        'Koordinat belum terbaca dari perangkat GNSS atau belum ada di data. Pastikan GNSS menyala & terhubung, lalu tunggu sampai Lat/Lon muncul.',
      )
      return
    }

    const latTxt = String(gnss.lat)
    const lngTxt = String(gnss.lng)

    if (allowGpsEditRef.current) {
      set('gps_lat', latTxt)
      set('gps_lng', lngTxt)
    }

    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return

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
      if (profilePhotoId === id) {
        setProfilePhotoId(next.length ? next[0].id : null)
      }
      return next
    })
  }

  const selectedProfilePhoto = capturedPhotos.find((p) => p.id === profilePhotoId) || capturedPhotos[0] || null

  /* ========= Submit ========= */
  const submit = (e) => {
    e.preventDefault()

    if (!form.gps_lat || !form.gps_lng) {
      showAlert(
        'Koordinat belum ada. Pastikan pohon ini sudah punya koordinat atau GNSS sudah terbaca (Lat/Lon muncul) sebelum menyimpan.',
      )
      return
    }

    setIsSubmitting(true)

    // ✅ sebelum submit: pastikan origin text sinkron dengan origin_id
    const originMaster = form.origin_id
      ? originOptions.find((o) => String(o.id) === String(form.origin_id))
      : null

    const payload = {
      ...form,

      site_id: form.site_id || null,

      // ✅ origin: konsisten
      origin_id: form.origin_id || null,
      origin: form.origin_id ? (originMaster?.name ?? form.origin ?? null) : null,

      gps_lat: form.gps_lat === '' ? null : Number(form.gps_lat),
      gps_lng: form.gps_lng === '' ? null : Number(form.gps_lng),
      elevation_mdpl: form.elevation_mdpl === '' ? null : Number(form.elevation_mdpl),
      diameter_dbh_cm: form.diameter_dbh_cm === '' ? null : Number(form.diameter_dbh_cm),
      height_est_m: form.height_est_m === '' ? null : Number(form.height_est_m),
      berat_jenis: form.berat_jenis === '' ? null : Number(form.berat_jenis),
      bef_pohon: form.bef_pohon === '' ? null : Number(form.bef_pohon),
      angka_bentuk: form.angka_bentuk === '' ? null : Number(form.angka_bentuk),
      planted_at: form.planted_at || null,

      ik_items: damageItems.map((it) => ({
        damage_location_id: it.location_id,
        damage_type_id: it.type_id || null,
        severity_class_id: it.severity_id || null,
        damage_location_code: it.damage_location_code || null,
        damage_type_code: it.damage_type_code || null,
        severity_code: it.severity_code || null,
      })),

      allow_gps_edit: allowGpsEdit ? 1 : 0,

      // ✅ penting: kirim return_url juga
      return_url: backHref,
    }

    const profile = capturedPhotos.find((p) => p.id === profilePhotoId) || capturedPhotos[0] || null

    const logPhotos = capturedPhotos
      .filter((p) => !profile || p.id !== profile.id)
      .map((p) => p.file)

    const requestData = {
      _method: 'put',
      ...payload,
    }

    if (profile) requestData.photo_file = profile.file
    if (logPhotos.length) requestData.log_photo_files = logPhotos

    router.post(route('trees.update', { tree: item.id }), requestData, {
      forceFormData: true,

      // ✅ kalau backend belum redirect pakai return_url, kita paksa balik di front-end
      onSuccess: () => {
        router.visit(backHref)
      },

      onFinish: () => setIsSubmitting(false),
    })
  }

  const inputCls = (name) =>
    `mt-1 w-full max-w-full border rounded-lg px-3 py-2 text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
      errors?.[name] ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300'
    }`

  return (
    <Layout title={`Edit Pohon: ${item?.code ?? ''}`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">Edit Pohon: {item.code}</h1>

          {/* ✅ Kembali pakai backHref */}
          <Link
            href={backHref}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50"
          >
            ← Kembali
          </Link>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-5 md:p-6">
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
            {/* RFID (read-only) */}
            <div className="md:col-span-2">
              <label className="text-sm">ID RFID Tag *</label>
              <input
                className={`${inputCls('rfid_tag')} bg-gray-50 text-gray-600`}
                value={form.rfid_tag}
                readOnly
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">RFID tidak dapat diubah.</p>
            </div>

            {/* Scientific / Local names */}
            <div>
              <label className="text-sm">Nama Ilmiah</label>
              <input
                className={inputCls('scientific_name')}
                value={form.scientific_name}
                onChange={(e) => set('scientific_name', e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">Nama Lokal</label>
              <input
                className={inputCls('local_name')}
                value={form.local_name}
                onChange={(e) => set('local_name', e.target.value)}
              />
            </div>

            {/* Family / Genus */}
            <div>
              <label className="text-sm">Family</label>
              <input className={inputCls('family')} value={form.family} onChange={(e) => set('family', e.target.value)} />
            </div>
            <div>
              <label className="text-sm">Genus</label>
              <input className={inputCls('genus')} value={form.genus} onChange={(e) => set('genus', e.target.value)} />
            </div>

            {/* Site / Origin */}
            <div>
              <label className="text-sm">Site (Master)</label>
              <div className="flex gap-2">
                <select
                  className={`${inputCls('site_id')} flex-1`}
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
                {form.site_id && (
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border"
                    title="Kosongkan pilihan site"
                    onClick={() => set('site_id', '')}
                  >
                    Clear
                  </button>
                )}
              </div>
              {errors?.site_id && <p className="text-sm text-red-600 mt-1">{errors.site_id}</p>}
              <p className="text-xs text-gray-500 mt-1">
                Kelola master di menu <b>Sites</b>.
              </p>
            </div>

            <div>
              <label className="text-sm">Asal (Origin, Master)</label>
              <div className="flex gap-2">
                <select className={`${inputCls('origin_id')} flex-1`} value={form.origin_id} onChange={onChangeOrigin}>
                  <option value="">— Pilih Asal —</option>
                  {originOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code ? `${o.code} — ${o.name}` : o.name}
                    </option>
                  ))}
                </select>

                {form.origin_id && (
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg border"
                    title="Kosongkan pilihan asal"
                    onClick={() => setForm((prev) => ({ ...prev, origin_id: '', origin: '' }))}
                  >
                    Clear
                  </button>
                )}
              </div>

              {errors?.origin_id && <p className="text-sm text-red-600 mt-1">{errors.origin_id}</p>}
              <p className="text-xs text-gray-500 mt-1">
                Nilai teks asal tersimpan: <span className="font-mono">{form.origin || '—'}</span>. Backend akan mengikuti master.
              </p>
            </div>

            {/* Tanggal Tanam & Elevasi */}
            <div>
              <label className="text-sm">Tanggal Tanam/Inventory</label>
              <input
                type="date"
                className={inputCls('planted_at')}
                value={form.planted_at || ''}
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
              {errors?.diameter_dbh_cm && <p className="text-sm text-red-600 mt-1">{errors.diameter_dbh_cm}</p>}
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
              {errors?.height_est_m && <p className="text-sm text-red-600 mt-1">{errors.height_est_m}</p>}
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
              {errors?.berat_jenis && <p className="text-sm text-red-600 mt-1">{errors.berat_jenis}</p>}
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
              {errors?.bef_pohon && <p className="text-sm text-red-600 mt-1">{errors.bef_pohon}</p>}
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
              {errors?.angka_bentuk && <p className="text-sm text-red-600 mt-1">{errors.angka_bentuk}</p>}
            </div>

            {/* Kerusakan awal */}
            <div className="md:col-span-2">
              <div className="border rounded-lg p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <div className="text-sm font-medium">Kerusakan awal (opsional)</div>
                    <p className="text-xs text-gray-500">
                      Isi / koreksi jika saat edit inventaris ingin mencatat kerusakan yang sudah ada sebagai log awal. Jika memilih lokasi
                      &quot;0 — Tidak ada kerusakan&quot; saja, status akan dianggap <b>Sehat</b>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-3 items-end">
                  <div className="md:col-span-1">
                    <label className="text-xs text-gray-600">Lokasi kerusakan (X)</label>
                    <select
                      className={inputCls('damage_location')}
                      value={damageDraft.location_id}
                      onChange={(e) => setDamageDraft((prev) => ({ ...prev, location_id: e.target.value }))}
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
                    <label className="text-xs text-gray-600">Tipe kerusakan (Y)</label>
                    <select
                      className={inputCls('damage_type')}
                      value={damageDraft.type_id}
                      onChange={(e) => setDamageDraft((prev) => ({ ...prev, type_id: e.target.value }))}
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
                        Untuk lokasi &quot;0 — Tidak ada kerusakan&quot;, tipe tidak perlu diisi.
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-1">
                    <label className="text-xs text-gray-600">Tingkat keparahan (Z)</label>
                    <select
                      className={inputCls('severity')}
                      value={damageDraft.severity_id}
                      onChange={(e) => setDamageDraft((prev) => ({ ...prev, severity_id: e.target.value }))}
                      disabled={isZeroLocation}
                    >
                      <option value="">Pilih tingkat...</option>
                      {severityClasses.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code}
                          {s.min_percent != null && s.max_percent != null ? ` (${s.min_percent}-${s.max_percent}%)` : ''}
                        </option>
                      ))}
                    </select>
                    {isZeroLocation && (
                      <p className="mt-1 text-[11px] text-gray-500">
                        Lokasi &quot;0 — Tidak ada kerusakan&quot; berarti tidak ada tingkat keparahan.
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
                    <div className="text-xs font-medium text-gray-700 mb-1">Kerusakan tercatat:</div>
                    <ul className="space-y-1 text-xs sm:text-sm">
                      {damageItems.map((it) => (
                        <li key={it.id} className="flex items-center justify-between gap-2">
                          <span>
                            <b>X:</b> {it.location_label} | <b>Y:</b> {it.type_label} | <b>Z:</b> {it.severity_label}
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

            {/* Deskripsi Lokasi */}
            <div className="md:col-span-2">
              <label className="text-sm">Deskripsi Lokasi</label>
              <textarea
                className={`${inputCls('location_desc')} min-h-[96px] md:min-h-[120px]`}
                value={form.location_desc}
                onChange={(e) => set('location_desc', e.target.value)}
              />
            </div>

            {/* FOTO */}
            <div className="md:col-span-1">
              <label className="text-sm">Foto</label>

              {existingPhotoUrl && capturedPhotos.length === 0 && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={existingPhotoUrl}
                    alt="Foto saat ini"
                    className="h-20 w-20 rounded-lg object-cover border shrink-0 cursor-pointer"
                    onClick={() => setLightboxSrc(existingPhotoUrl)}
                    title="Klik untuk melihat lebih besar"
                  />
                  <p className="text-xs text-gray-600">
                    Ini adalah foto profil pohon saat ini. Jika Anda mengambil foto baru, Anda dapat memilih salah satunya sebagai foto profil terbaru,
                    dan foto-foto lain akan tersimpan sebagai foto riwayat monitoring.
                  </p>
                </div>
              )}

              <div className="mt-2 rounded-xl border overflow-hidden">
                <div className="bg-zinc-50 px-2 py-1 text-xs text-zinc-600 flex items-center justify-between">
                  <span>{cameraReady ? 'Camera ready' : 'Mengaktifkan kamera…'}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" className="px-2 py-0.5 rounded border text-xs" onClick={switchCamera}>
                      Switch
                    </button>
                  </div>
                </div>

                <div className="relative bg-black">
                  <video ref={videoRef} playsInline muted className="w-full max-h-64 object-contain bg-black" />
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
                  <button type="button" className="px-3 py-2 rounded-lg border w-full sm:w-auto" onClick={stopCamera}>
                    Stop
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <label className="text-xs text-gray-600">Foto baru yang diambil &amp; pilihan foto profil</label>

                {capturedPhotos.length === 0 ? (
                  <p className="mt-1 text-[11px] text-gray-500">
                    Ambil satu atau beberapa foto. Anda bisa memilih salah satu sebagai <b>foto profil pohon</b>. Foto lainnya akan disimpan sebagai foto pada{' '}
                    <b>Riwayat Monitoring</b>.
                  </p>
                ) : (
                  <>
                    {selectedProfilePhoto && (
                      <div className="mt-2">
                        <div className="text-xs text-gray-600 mb-1">Foto profil baru terpilih:</div>
                        <img
                          src={selectedProfilePhoto.url}
                          alt="Foto profil terpilih"
                          className="h-32 w-full max-w-[180px] rounded-lg object-cover border cursor-pointer"
                          onClick={() => setLightboxSrc(selectedProfilePhoto.url)}
                        />
                      </div>
                    )}

                    <div className="mt-2">
                      <div className="text-xs font-medium text-gray-700 mb-1">Semua foto baru ({capturedPhotos.length}):</div>
                      <div className="flex flex-wrap gap-2">
                        {capturedPhotos.map((p) => {
                          const isProfile = p.id === profilePhotoId
                          return (
                            <div
                              key={p.id}
                              className={`relative border rounded-md overflow-hidden w-16 h-16 ${isProfile ? 'ring-2 ring-emerald-500' : 'ring-0'}`}
                            >
                              <img
                                src={p.url}
                                alt="Foto"
                                className="w-full h-full object-cover cursor-pointer"
                                onClick={() => setLightboxSrc(p.url)}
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

              {errors?.photo_file && <p className="text-sm text-red-600 mt-1">{errors.photo_file}</p>}
            </div>

            {/* KOORDINAT + GNSS */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-sm block">Koordinat</label>
                <button
                  type="button"
                  onClick={() => setAllowGpsEdit((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border ${
                    allowGpsEdit ? 'bg-red-50 text-red-700 border-red-300' : 'bg-amber-50 text-amber-700 border-amber-300'
                  }`}
                >
                  {allowGpsEdit ? 'Matikan Edit Koordinat' : 'Edit Koordinat (Urgent)'}
                </button>
              </div>

              <p className="text-[11px] text-gray-600 mt-1 mb-2">
                {allowGpsEdit
                  ? 'MODE URGENT: Koordinat akan diupdate dari GNSS dan disimpan ke database. Gunakan hanya jika koordinat sebelumnya terbukti salah.'
                  : 'Koordinat terkunci dan tidak akan diubah saat menyimpan. Gunakan tombol "Edit Koordinat (Urgent)" hanya jika benar-benar perlu mengoreksi posisi.'}
              </p>

              <div className="mb-3 inline-block rounded-lg border bg-white px-3 py-2 shadow-sm text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold mb-1">GNSS Live</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      <div>
                        Lat: <span className="font-mono">{gnss.lat ?? '---'}</span>
                      </div>
                      <div>
                        Lon: <span className="font-mono">{gnss.lng ?? '---'}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-[10px] font-medium ${
                      allowGpsEdit ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {allowGpsEdit ? 'EDIT KOORDINAT ON' : 'KOORDINAT TERKUNCI'}
                  </span>
                </div>
                {gnss.error && <p className="mt-1 text-[11px] text-red-600">{gnss.error}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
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

            {/* Map (display saja) */}
            <div className="md:col-span-2">
              <label className="text-sm">Peta Lokasi</label>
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
                {isSubmitting ? 'Menyimpan…' : 'Update'}
              </button>

              {/* ✅ Batal pakai backHref */}
              <Link href={backHref} className="w-full sm:w-auto px-4 py-2 bg-gray-200 rounded-lg text-center">
                Batal
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Modal Preview */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-w-[92vw] max-h-[92vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxSrc || ''}
              alt="Preview besar"
              className="max-w-[92vw] max-h-[92vh] rounded-lg shadow-2xl object-contain"
            />
            <button
              type="button"
              className="absolute top-2 right-2 px-3 py-1.5 rounded-md bg-white/90 hover:bg-white shadow"
              onClick={() => setLightboxSrc(null)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
