// resources/js/Pages/Tasks/Show.jsx
import React, { useEffect, useRef, useState } from 'react'
import { router, usePage, Link } from '@inertiajs/react'
import Layout from '../Layout'

const priorityBadge = (p) => {
  const map = {
    low: 'bg-sky-50 text-sky-700 border-sky-200',
    medium: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    high: 'bg-amber-50 text-amber-700 border-amber-200',
    urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  }
  return `inline-block px-2 py-0.5 rounded border text-xs capitalize whitespace-nowrap ${
    map[p] || 'bg-gray-50 text-gray-700 border-gray-200'
  }`
}

const statusBadge = (s) => {
  const map = {
    open: 'bg-gray-100 text-gray-800 border-gray-200',
    in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
    waiting_review: 'bg-violet-50 text-violet-700 border-violet-200',
    done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    canceled: 'bg-zinc-50 text-zinc-600 border-zinc-200',
  }
  return `inline-block px-2 py-0.5 rounded border text-xs capitalize whitespace-nowrap ${
    map[s] || 'bg-gray-50 text-gray-700 border-gray-200'
  }`
}

/** Normalisasi path relatif → URL public */
const toPublicUrl = (maybe) => {
  if (!maybe || typeof maybe !== 'string') return null
  if (maybe.startsWith('http')) return maybe
  return `/storage/${maybe.replace(/^\/?storage\//, '')}`
}

const cap = (s) => (s ? String(s).replace('_', ' ') : '-')
const fmtNum = (n, digits = 2) => {
  if (n === null || n === undefined || n === '') return '-'
  const v = Number(n)
  if (Number.isNaN(v)) return '-'
  return v.toFixed(digits)
}

const id4Fallback = (id, id4) => {
  if (id4 && typeof id4 === 'string') return id4
  const n = parseInt(id, 10)
  return Number.isFinite(n) ? String(n).padStart(4, '0') : '0000'
}

/** Mapping TLI → label & warna */
const tliInfo = (val) => {
  if (val === null || val === undefined || val === '') {
    return { label: '-', className: 'bg-gray-50 text-gray-600 border-gray-200' }
  }
  const n = Number(val)
  if (Number.isNaN(n)) {
    return { label: '-', className: 'bg-gray-50 text-gray-600 border-gray-200' }
  }

  if (n < 5) {
    return {
      label: 'Sehat',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }
  }
  if (n < 10) {
    return {
      label: 'Kerusakan ringan',
      className: 'bg-sky-50 text-sky-700 border-sky-200',
    }
  }
  if (n < 15) {
    return {
      label: 'Kerusakan sedang',
      className: 'bg-amber-50 text-amber-700 border-amber-200',
    }
  }
  return {
    label: 'Kerusakan berat',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  }
}

/** Meta untuk warning due date di halaman detail
 *  🔴 overdue -> merah kedip
 *  🟡 today   -> kuning kedip
 *  🟢 near    -> hijau (tanpa kedip)
 */
const dueWarningMeta = (status) => {
  switch (status) {
    case 'overdue':
      return {
        icon: '⏰',
        title: 'Task sudah lewat due date',
        className:
          'border-rose-300 bg-rose-50 text-rose-800 animate-pulse',
      }
    case 'today':
      return {
        icon: '⚠️',
        title: 'Due date hari ini',
        className:
          'border-amber-300 bg-amber-50 text-amber-800 animate-pulse',
      }
    case 'near':
      return {
        icon: '🟢',
        title: 'Due date sudah dekat',
        className:
          'border-emerald-300 bg-emerald-50 text-emerald-800',
      }
    default:
      return null
  }
}

export default function Show({
  item,
  damageLocations = [],
  damageTypes = [],
  severityClasses = [],
}) {
  const { auth, isAdmin: isAdminFromServer, canComment: canCommentFromServer } =
    usePage().props

  const [pending, setPending] = useState(false)
  const [showLogForm, setShowLogForm] = useState(item.status === 'in_progress')

  const role = String(auth?.user?.role || '').toLowerCase()
  const isAdmin =
    typeof isAdminFromServer === 'boolean'
      ? isAdminFromServer
      : role === 'admin' || role === 'administrator' || role === 'superadmin'
  const isInspector = role === 'inspector'
  const canComment =
    typeof canCommentFromServer === 'boolean'
      ? canCommentFromServer
      : isAdmin || isInspector

  const code = id4Fallback(item.id, item.id4)

  // ===== Status =====
  const setStatus = async (status) => {
    if (pending) return
    setPending(true)
    try {
      // form log hanya aktif jika status = in_progress
      if (status === 'in_progress') {
        setShowLogForm(true)
      } else {
        setShowLogForm(false)
      }
      await router.patch(
        route('tasks.status', { task: item.id }),
        { status },
        { preserveScroll: true },
      )
    } finally {
      setPending(false)
    }
  }

  const remove = async () => {
    try {
      const Swal = (await import('sweetalert2')).default
      const res = await Swal.fire({
        title: 'Hapus task ini?',
        text: 'Aksi ini tidak bisa dibatalkan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
      })
      if (!res.isConfirmed) return
      await router.delete(route('tasks.destroy', { task: item.id }))
    } catch {
      if (confirm('Hapus task ini?')) {
        router.delete(route('tasks.destroy', { task: item.id }))
      }
    }
  }

  // 🔴 stop recurring (admin only, parent recurring) + SweetAlert konfirmasi
  const stopRecurring = async () => {
    if (pending) return

    try {
      const Swal = (await import('sweetalert2')).default

      const res = await Swal.fire({
        title: 'Hentikan jadwal berkala?',
        text: 'Task ini tidak akan lagi membuat instance baru setelah hari ini. Task yang sudah pernah dibuat akan tetap tersimpan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hentikan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
      })

      if (!res.isConfirmed) return

      setPending(true)
      await router.post(
        route('tasks.stop-recurring', { task: item.id }),
        {},
        { preserveScroll: true },
      )

      await Swal.fire({
        title: 'Jadwal dihentikan',
        text: 'Parent jadwal berkala sudah dihentikan. Tidak akan ada instance baru setelah hari ini.',
        icon: 'success',
        confirmButtonText: 'OK',
      })
    } catch {
      if (
        window.confirm(
          'Yakin menghentikan jadwal berkala? Instance yang sudah ada tetap tersimpan.',
        )
      ) {
        setPending(true)
        router.post(
          route('tasks.stop-recurring', { task: item.id }),
          {},
          { preserveScroll: true },
        )
      }
    } finally {
      setPending(false)
    }
  }

  // ===== Log form (kamera-only) =====
  const [log, setLog] = useState({
    diameter_dbh_cm: '',
    height_est_m: '',
    maintenance_action: '',
    notes: '',
    damages: [
      { damage_location_code: '', damage_type_code: '', severity_code: '' },
    ],
    photo_files: [],
  })
  const [savingLog, setSavingLog] = useState(false)

  // ===== Helpers kerusakan (multiple X/Y/Z) =====
  const updateDamageRow = (index, field, value) => {
    setLog((prev) => {
      const list = [...(prev.damages || [])]
      const cur = { ...(list[index] || {}) }

      if (field === 'damage_location_code') {
        cur.damage_location_code = value
        // kalau pilih 0 / kosong → kosongkan Y & Z
        if (value === '' || value === null || value === '0' || value === 0) {
          cur.damage_type_code = ''
          cur.severity_code = ''
        }
      } else {
        cur[field] = value
      }

      list[index] = cur
      return { ...prev, damages: list }
    })
  }

  const addDamageRow = () => {
    setLog((prev) => ({
      ...prev,
      damages: [
        ...(prev.damages || []),
        { damage_location_code: '', damage_type_code: '', severity_code: '' },
      ],
    }))
  }

  const removeDamageRow = (index) => {
    setLog((prev) => {
      const list = [...(prev.damages || [])]
      if (list.length <= 1) return prev // minimal 1 baris
      list.splice(index, 1)
      return { ...prev, damages: list }
    })
  }

  // ===== Foto kamera (multi) + preview =====
  const [previewUrls, setPreviewUrls] = useState([])
  const [lightboxSrc, setLightboxSrc] = useState(null)

  useEffect(() => {
    previewUrls.forEach((u) => URL.revokeObjectURL(u))
    const next = (log.photo_files || []).map((f) => URL.createObjectURL(f))
    setPreviewUrls(next)
    return () => next.forEach((u) => URL.revokeObjectURL(u))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [log.photo_files])

  const lightboxOpen = !!lightboxSrc
  useEffect(() => {
    const prev = document.body.style.overflow
    const onKey = (e) => e.key === 'Escape' && setLightboxSrc(null)
    if (lightboxOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKey)
    }
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [lightboxOpen])

  // ---- Camera ----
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
    setFacingMode((p) => (p === 'environment' ? 'user' : 'environment'))

  useEffect(() => {
    if (showLogForm) startCamera()
    return () => stopCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLogForm])

  useEffect(() => {
    if (showLogForm) startCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode])

  /* ===== Watermark helpers ===== */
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
    const textHeight =
      metrics.length * fontSize + (metrics.length - 1) * lineGap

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

  const getCurrentCoords = () =>
    new Promise((resolve) => {
      if (!('geolocation' in navigator)) return resolve(null)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(6))
          const lng = Number(pos.coords.longitude.toFixed(6))
          resolve({ lat, lng })
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
      )
    })

  const takePhoto = async () => {
    const video = videoRef.current
    if (!video) return
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return

    let latTxt = ''
    let lngTxt = ''
    const coords = await getCurrentCoords()
    if (coords) {
      latTxt = String(coords.lat)
      lngTxt = String(coords.lng)
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, w, h)

    const coordLine =
      latTxt && lngTxt ? `Koordinat: ${latTxt}, ${lngTxt}` : 'Koordinat: -'
    const timeLine = `Waktu: ${formatTimestamp(new Date(), 'Asia/Jakarta')}`
    drawWatermark(ctx, w, h, [coordLine, timeLine], 'bottom-right')

    await new Promise((r) => setTimeout(r))
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File(
          [blob],
          `task_${item.id}_log_${Date.now()}.jpg`,
          { type: 'image/jpeg' },
        )
        setLog((prev) => ({
          ...prev,
          photo_files: [...(prev.photo_files || []), file],
        }))
      },
      'image/jpeg',
      0.92,
    )
  }

  const removePhotoAt = (idx) => {
    setLog((prev) => {
      const next = [...(prev.photo_files || [])]
      next.splice(idx, 1)
      return { ...prev, photo_files: next }
    })
  }
  const clearAllPhotos = () =>
    setLog((prev) => ({ ...prev, photo_files: [] }))

  const submitLog = (e) => {
    e.preventDefault()
    if (savingLog) return
    setSavingLog(true)
    router.post(route('tasks.logs.store', { task: item.id }), log, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        setLog({
          diameter_dbh_cm: '',
          height_est_m: '',
          maintenance_action: '',
          notes: '',
          damages: [
            {
              damage_location_code: '',
              damage_type_code: '',
              severity_code: '',
            },
          ],
          photo_files: [],
        })
      },
      onFinish: () => setSavingLog(false),
    })
  }

  // hanya log milik task ini (tanpa initial) untuk ringkasan "Update Terbaru dari Log"
  const latestLog = (item?.logs || [])[0] || null

  /* ========== KOMENTAR / DISKUSI ========== */
  const [newComment, setNewComment] = useState('')
  const [sendingComment, setSendingComment] = useState(false)
  const [editId, setEditId] = useState(null)
  const [editBody, setEditBody] = useState('')
  const listRef = useRef(null)

  const scrollToBottom = () => {
    try {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: 'smooth',
      })
    } catch {}
  }
  useEffect(() => {
    scrollToBottom()
  }, [])

  const sendComment = async (e) => {
    e.preventDefault()
    const body = newComment.trim()
    if (!body || sendingComment) return
    setSendingComment(true)
    router.post(
      route('tasks.comments.store', { task: item.id }),
      { body },
      {
        preserveScroll: true,
        onSuccess: () => {
          setNewComment('')
          setTimeout(scrollToBottom, 100)
        },
        onFinish: () => setSendingComment(false),
      },
    )
  }

  const beginEdit = (c) => {
    setEditId(c.id)
    setEditBody(c.body)
  }
  const cancelEdit = () => {
    setEditId(null)
    setEditBody('')
  }
  const saveEdit = (c) => {
    const body = editBody.trim()
    if (!body) return
    router.put(
      route('tasks.comments.update', { task: item.id, comment: c.id }),
      { body },
      {
        preserveScroll: true,
        onSuccess: () => {
          cancelEdit()
        },
      },
    )
  }
  const deleteComment = async (c) => {
    try {
      const Swal = (await import('sweetalert2')).default
      const res = await Swal.fire({
        title: 'Hapus komentar?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
      })
      if (!res.isConfirmed) return
      router.delete(
        route('tasks.comments.destroy', { task: item.id, comment: c.id }),
        { preserveScroll: true },
      )
    } catch {
      if (confirm('Hapus komentar ini?')) {
        router.delete(
          route('tasks.comments.destroy', { task: item.id, comment: c.id }),
          { preserveScroll: true },
        )
      }
    }
  }

  const fmtDateTime = (iso) => {
    if (!iso) return ''
    try {
      return new Date(iso).toLocaleString()
    } catch {
      return iso
    }
  }

  const latestTli = latestLog?.tli_value ?? null
  const latestTliInfo = tliInfo(latestTli)

  // ===== Detail IK (modal) =====
  const [ikDetail, setIkDetail] = useState({
    open: false,
    items: [],
    logId: null,
  })

  // ======== LOGS UNTUK TABEL (initial + log task) ========
  const initialLog = item?.initial_log || null
  const taskLogs = Array.isArray(item?.logs) ? item.logs : []
  const allLogs = initialLog ? [initialLog, ...taskLogs] : taskLogs

  // ===== Meta alert due date (detail) =====
  const dueMeta =
    item?.has_due_warning && item?.due_status
      ? dueWarningMeta(item.due_status)
      : null

  return (
    <Layout title={`Task ${code}: ${item.title}`}>
      <div className="max-w-5xl mx-auto px-3 sm:px-4 lg:px-0">
        {/* Header (lebih responsif) */}
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2">
            <span
              className="shrink-0 font-mono text-xs px-1.5 py-0.5 rounded border bg-zinc-50 text-zinc-700"
              title={`Task ${code}`}
            >
              {code}
            </span>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold leading-tight">
                Task Detail
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-zinc-50">
                  {item.type === 'scheduled' ? 'Task berkala' : 'Task reaktif'}
                </span>
                {item.is_recurring_parent && (
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-emerald-50 border-emerald-200 text-emerald-700">
                    Parent jadwal berkala
                  </span>
                )}
                {item.is_child_instance && (
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 bg-sky-50 border-sky-200 text-sky-700">
                    Instance dari jadwal berkala
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            {isAdmin && (
              <>
                <Link
                  href={route('tasks.edit', { task: item.id })}
                  className="px-3 py-2 rounded-lg border text-sm"
                >
                  Edit
                </Link>
                <button
                  onClick={remove}
                  className="px-3 py-2 rounded-lg border text-sm text-rose-600"
                >
                  Delete
                </button>
              </>
            )}
            <Link
              href={route('tasks.index')}
              className="px-3 py-2 rounded-lg border text-sm"
            >
              Kembali
            </Link>
          </div>
        </div>

        {/* ALERT DUE DATE (kartu kedip sesuai status) */}
        {item?.has_due_warning && item?.due_warning && dueMeta && (
          <div
            className={`mb-4 rounded-xl border px-4 py-3 flex items-start gap-3 ${dueMeta.className}`}
          >
            <div className="text-xl leading-none mt-0.5">
              {dueMeta.icon}
            </div>
            <div className="text-sm">
              <div className="font-semibold mb-0.5">{dueMeta.title}</div>
              <div className="text-xs sm:text-[13px]">
                {item.due_warning}
              </div>
              {item.due_date && (
                <div className="mt-1 text-xs opacity-80">
                  Due date:{' '}
                  <span className="font-mono">{item.due_date}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CARD DETAIL */}
        <div className="bg-white border rounded-xl shadow-sm p-4 sm:p-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="text-sm text-gray-500">Judul</div>
              <div className="font-semibold truncate" title={item.title}>
                {item.title}
              </div>
            </div>

            <div>
              <div className="text-sm text-gray-500">Task ID</div>
              <div className="font-mono text-sm">{code}</div>
            </div>

            <div>
              <div className="text-sm text-gray-500">Tree</div>
              <div className="truncate" title={item.tree_label}>
                {item.tree_label}
              </div>
            </div>

            <div>
              <div className="text-sm text-gray-500">Assignees</div>
              <div
                className="truncate"
                title={(item.assignees_names || []).join(', ')}
              >
                {(item.assignees_names || []).join(', ')}
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div>
                <div className="text-sm text-gray-500">Priority</div>
                <div className="shrink-0 mt-0.5">
                  <span className={priorityBadge(item.priority)}>
                    {item.priority}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Status</div>
                <div className="shrink-0 mt-0.5">
                  <span className={statusBadge(item.status)}>
                    {cap(item.status)}
                  </span>
                </div>
              </div>
            </div>

            {item.type === 'scheduled' ? (
              <div className="sm:col-span-2">
                <div className="text-sm text-gray-500">Schedule</div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-block px-2 py-0.5 rounded border text-xs whitespace-nowrap bg-slate-50 text-slate-700 border-slate-200">
                    {cap(item.schedule_frequency || 'scheduled')}
                  </span>
                  <span>Start: {item.schedule_start_date || '-'}</span>
                  <span>•</span>
                  <span>Until: {item.schedule_until || '-'}</span>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-sm text-gray-500">Tanggal</div>
                <div>
                  Start: {item.start_date || '-'} · Due:{' '}
                  {item.due_date || '-'}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <div className="text-sm text-gray-500">Deskripsi</div>
              <div>{item.description}</div>
            </div>

            {item.notes && (
              <div className="sm:col-span-2">
                <div className="text-sm text-gray-500">Catatan</div>
                <div>{item.notes}</div>
              </div>
            )}

            {item.tree && (
              <div className="sm:col-span-2">
                <div className="text-sm text-gray-500 mb-1">
                  Pengukuran Pohon (terakhir tersimpan)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-md border bg-white px-3 py-2">
                    <div className="text-[11px] text-zinc-500">
                      Diameter DBH
                    </div>
                    <div className="text-sm font-medium">
                      {fmtNum(item.tree.diameter_dbh_cm)}{' '}
                      <span className="text-xs text-zinc-500">cm</span>
                    </div>
                  </div>
                  <div className="rounded-md border bg-white px-3 py-2">
                    <div className="text-[11px] text-zinc-500">
                      Tinggi (estimasi)
                    </div>
                    <div className="text-sm font-medium">
                      {fmtNum(item.tree.height_est_m)}{' '}
                      <span className="text-xs text-zinc-500">m</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {latestLog &&
              (latestLog.diameter_dbh_cm ||
                latestLog.height_est_m ||
                latestLog.tli_value) && (
                <div className="sm:col-span-2">
                  <div className="text-sm text-gray-500 mb-1">
                    Update Terbaru dari Log
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(latestLog.diameter_dbh_cm ||
                      latestLog.height_est_m) && (
                      <>
                        <div className="rounded-md border bg-emerald-50/40 px-3 py-2">
                          <div className="text-[11px] text-zinc-600">
                            DBH terbaru
                          </div>
                          <div className="text-sm font-medium">
                            {fmtNum(latestLog.diameter_dbh_cm)}{' '}
                            <span className="text-xs text-zinc-500">cm</span>
                          </div>
                        </div>
                        <div className="rounded-md border bg-emerald-50/40 px-3 py-2">
                          <div className="text-[11px] text-zinc-600">
                            Tinggi terbaru
                          </div>
                          <div className="text-sm font-medium">
                            {fmtNum(latestLog.height_est_m)}{' '}
                            <span className="text-xs text-zinc-500">m</span>
                          </div>
                        </div>
                      </>
                    )}
                    {latestLog.tli_value !== null &&
                      latestLog.tli_value !== undefined && (
                        <div className="rounded-md border bg-slate-50 px-3 py-2">
                          <div className="text-[11px] text-zinc-600">
                            TLI terakhir
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-sm font-mono">
                              {fmtNum(latestLog.tli_value, 2)}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${latestTliInfo.className}`}
                            >
                              {latestTliInfo.label}
                            </span>
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              )}
          </div>

          {/* ===== AKSI STATUS ===== */}
          {(isInspector || isAdmin) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {/* ADMIN: tombol stop jadwal berkala (hanya parent) */}
              {isAdmin && item.is_recurring_parent && (
                <button
                  type="button"
                  onClick={stopRecurring}
                  className="px-3 py-2 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 text-sm disabled:opacity-60"
                  disabled={pending}
                  title="Hentikan pembuatan instance task berkala mulai hari ini"
                >
                  {pending ? 'Memproses…' : 'Stop jadwal berkala'}
                </button>
              )}

              {/* INSPECTOR: hanya boleh mulai & ajukan review */}
              {isInspector && !isAdmin && (
                <>
                  {item.status === 'open' && (
                    <button
                      onClick={() => setStatus('in_progress')}
                      className="px-3 py-2 rounded-lg bg-amber-500 text-white text-sm disabled:opacity-60"
                      disabled={pending}
                    >
                      {pending ? 'Memproses…' : 'Mulai Kerjakan'}
                    </button>
                  )}

                  {item.status === 'in_progress' && (
                    <button
                      onClick={() => setStatus('waiting_review')}
                      className="px-3 py-2 rounded-lg bg-violet-600 text-white text-sm disabled:opacity-60"
                      disabled={pending}
                    >
                      {pending ? 'Memproses…' : 'Ajukan Pemeriksaan'}
                    </button>
                  )}
                </>
              )}

              {/* ADMIN: bebas mengelola semua status KECUALI start progress */}
              {isAdmin && (
                <>
                  {/* Start Progress untuk admin DIHILANGKAN sesuai permintaan */}

                  {(item.status === 'open' ||
                    item.status === 'in_progress') && (
                    <button
                      onClick={() => setStatus('done')}
                      className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-60"
                      disabled={pending}
                    >
                      {pending ? 'Memproses…' : 'Mark Done'}
                    </button>
                  )}

                  {item.status === 'waiting_review' && (
                    <>
                      <button
                        onClick={() => setStatus('in_progress')}
                        className="px-3 py-2 rounded-lg bg-amber-500 text-white text-sm disabled:opacity-60"
                        disabled={pending}
                      >
                        {pending ? 'Memproses…' : 'Perlu Perbaikan'}
                      </button>
                      <button
                        onClick={() => setStatus('done')}
                        className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-60"
                        disabled={pending}
                      >
                        {pending
                          ? 'Memproses…'
                          : 'Setujui & Tandai Selesai'}
                      </button>
                    </>
                  )}

                  {item.status !== 'canceled' && (
                    <button
                      onClick={() => setStatus('canceled')}
                      className="px-3 py-2 rounded-lg bg-gray-600 text-white text-sm disabled:opacity-60"
                      disabled={pending}
                    >
                      {pending ? 'Memproses…' : 'Cancel'}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* FORM LOG – hanya ketika in_progress */}
        {(isInspector || isAdmin) &&
          showLogForm &&
          item.status === 'in_progress' && (
            <div className="mt-4 bg-white border rounded-xl shadow-sm p-4 sm:p-5">
              <div className="font-semibold mb-3">Tambah Log Monitoring</div>
              <form
                onSubmit={submitLog}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
              >
                <input
                  className="border rounded px-2 py-2"
                  placeholder="Diameter DBH (cm)"
                  value={log.diameter_dbh_cm}
                  onChange={(e) =>
                    setLog({ ...log, diameter_dbh_cm: e.target.value })
                  }
                  inputMode="decimal"
                />
                <input
                  className="border rounded px-2 py-2"
                  placeholder="Tinggi (m)"
                  value={log.height_est_m}
                  onChange={(e) =>
                    setLog({ ...log, height_est_m: e.target.value })
                  }
                  inputMode="decimal"
                />

                {/* LOKASI / TIPE / TINGKAT KEPARAHAN (bisa banyak baris) */}
                <div className="sm:col-span-2 space-y-3">
                  {(log.damages || []).map((row, idx) => {
                    const xVal = row.damage_location_code ?? ''
                    const isZeroX =
                      xVal === 0 || xVal === '0' || xVal === '00'

                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-slate-50/60 border rounded-lg px-3 py-2"
                      >
                        <div className="sm:col-span-1">
                          <label className="block text-xs text-gray-500 mb-1">
                            Lokasi kerusakan (X)
                          </label>
                          <select
                            className="w-full border rounded px-2 py-2 text-sm"
                            value={xVal}
                            onChange={(e) =>
                              updateDamageRow(
                                idx,
                                'damage_location_code',
                                e.target.value,
                              )
                            }
                          >
                            <option value="">Pilih lokasi...</option>
                            {damageLocations.map((loc) => (
                              <option key={loc.id} value={String(loc.code)}>
                                {loc.code} — {loc.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-1">
                          <label className="block text-xs text-gray-500 mb-1">
                            Tipe kerusakan (Y)
                          </label>
                          <select
                            className="w-full border rounded px-2 py-2 text-sm"
                            value={row.damage_type_code ?? ''}
                            onChange={(e) =>
                              updateDamageRow(
                                idx,
                                'damage_type_code',
                                e.target.value,
                              )
                            }
                            disabled={isZeroX}
                          >
                            <option value="">Pilih tipe...</option>
                            {damageTypes.map((t) => (
                              <option key={t.id} value={String(t.code)}>
                                {t.code} — {t.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-1">
                          <label className="block text-xs text-gray-500 mb-1">
                            Tingkat keparahan (Z)
                          </label>
                          <select
                            className="w-full border rounded px-2 py-2 text-sm"
                            value={row.severity_code ?? ''}
                            onChange={(e) =>
                              updateDamageRow(
                                idx,
                                'severity_code',
                                e.target.value,
                              )
                            }
                            disabled={isZeroX}
                          >
                            <option value="">Pilih tingkat...</option>
                            {severityClasses.map((s) => (
                              <option key={s.id} value={String(s.code)}>
                                {s.code} — {s.min_percent}%–
                                {s.max_percent}%
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-1 flex items-end justify-end">
                          {idx === 0 ? (
                            <button
                              type="button"
                              onClick={addDamageRow}
                              className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs"
                            >
                              + Tambah kerusakan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => removeDamageRow(idx)}
                              className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                <input
                  className="border rounded px-2 py-2 sm:col-span-2"
                  placeholder="Tindakan perawatan"
                  value={log.maintenance_action}
                  onChange={(e) =>
                    setLog({ ...log, maintenance_action: e.target.value })
                  }
                />
                <textarea
                  className="border rounded px-2 py-2 sm:col-span-2"
                  placeholder="Catatan"
                  rows={3}
                  value={log.notes}
                  onChange={(e) => setLog({ ...log, notes: e.target.value })}
                />

                {/* FOTO */}
                <div className="sm:col-span-2">
                  <label className="block text-sm text-gray-500 mb-2">
                    Dokumentasi (opsional)
                  </label>

                  {previewUrls.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs text-gray-600 mb-2">
                        {previewUrls.length} foto terpilih
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {previewUrls.map((url, idx) => (
                          <div key={idx} className="relative group">
                            <img
                              src={url}
                              alt={`preview-${idx}`}
                              className="h-20 w-full object-cover rounded border cursor-pointer"
                              onClick={() => setLightboxSrc(url)}
                            />
                            <button
                              type="button"
                              onClick={() => removePhotoAt(idx)}
                              className="absolute top-1 right-1 bg-white/80 rounded px-1 text-xs border hidden group-hover:block"
                              title="Hapus"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={clearAllPhotos}
                          className="text-xs px-2 py-1 rounded border"
                        >
                          Hapus semua
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border overflow-hidden">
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
                        {!cameraReady && (
                          <button
                            type="button"
                            className="px-2 py-0.5 rounded border text-xs"
                            onClick={startCamera}
                          >
                            Start
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="relative bg-black">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className="w-full max-h-60 object-contain bg-black"
                      />
                      {cameraError && (
                        <div className="absolute inset-0 grid place-items-center text-sm text-white/90 p-4">
                          {cameraError}
                        </div>
                      )}
                    </div>
                    <div className="p-2 flex items-center justify-between">
                      <button
                        type="button"
                        className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-50"
                        onClick={takePhoto}
                        disabled={!cameraReady}
                      >
                        📸 Ambil Foto
                      </button>
                      <button
                        type="button"
                        className="px-3 py-2 rounded-lg border text-sm"
                        onClick={stopCamera}
                      >
                        Stop
                      </button>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <button
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-60"
                    disabled={savingLog}
                  >
                    {savingLog ? 'Menyimpan…' : 'Simpan Log'}
                  </button>
                </div>
              </form>
            </div>
          )}

        {/* RIWAYAT LOG */}
        <div className="mt-4 bg-white rounded-xl border shadow-sm p-4 sm:p-5">
          <div className="font-semibold mb-2">
            Riwayat Monitoring (Task ini)
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-2 text-left">Tanggal</th>
                  <th className="p-2 text-left">Petugas</th>
                  <th className="p-2 text-left">DBH (cm)</th>
                  <th className="p-2 text-left">Tinggi (m)</th>
                  <th className="p-2 text-left">IK (x·y·z)</th>
                  <th className="p-2 text-left">TLI</th>
                  <th className="p-2 text-left">Kondisi</th>
                  <th className="p-2 text-left">Tindakan</th>
                  <th className="p-2 text-left">Foto</th>
                </tr>
              </thead>
              <tbody>
                {allLogs.map((l) => {
                  const thumbs = (l.photos || [])
                    .map((p) => p.url || toPublicUrl(p.path))
                    .filter(Boolean)
                  const single = l.photo_url || toPublicUrl(l.photo_path)
                  if (single && !thumbs.length) thumbs.push(single)

                  const info = tliInfo(l.tli_value)

                  const rawIkItems = l.ik_items ?? []
                  const ikItems = Array.isArray(rawIkItems)
                    ? rawIkItems.filter(
                        (it) => it && it.ik !== null && it.ik !== undefined,
                      )
                    : []

                  const firstCombo = ikItems[0] || {}

                  const firstIkValue =
                    l.ik_value != null && l.ik_value !== undefined
                      ? l.ik_value
                      : firstCombo.ik ?? null

                  const firstDamageX =
                    l.damage_location_code ??
                    firstCombo.damage_location_code ??
                    null
                  const firstDamageY =
                    l.damage_type_code ?? firstCombo.damage_type_code ?? null
                  const firstDamageZ =
                    l.severity_code ?? firstCombo.severity_code ?? null

                  const firstWeightX =
                    l.weight_x ?? firstCombo.weight_x ?? null
                  const firstWeightY =
                    l.weight_y ?? firstCombo.weight_y ?? null
                  const firstWeightZ =
                    l.weight_z ?? firstCombo.weight_z ?? null

                  const extraCombos =
                    ikItems.length > 1 ? ikItems.length - 1 : 0

                  const isInitial = !!l.is_initial

                  return (
                    <tr
                      key={l.id ?? `initial-${l.checked_at}`}
                      className={`border-b align-top ${
                        isInitial ? 'bg-slate-50/70' : ''
                      }`}
                    >
                      <td className="p-2">
                        <div>
                          {l.checked_at
                            ? new Date(l.checked_at).toLocaleString()
                            : '-'}
                        </div>
                        {isInitial && (
                          <div className="mt-0.5 inline-flex items-center px-1.5 py-0.5 rounded-full border text-[11px] bg-slate-100 text-slate-700">
                            {l.source_label || 'Data awal pohon'}
                          </div>
                        )}
                      </td>
                      <td className="p-2">{l.officer_name || '-'}</td>
                      <td className="p-2">{fmtNum(l.diameter_dbh_cm)}</td>
                      <td className="p-2">{fmtNum(l.height_est_m)}</td>
                      <td className="p-2">
                        {firstIkValue != null ? (
                          <div>
                            <div className="font-mono">
                              {fmtNum(firstIkValue, 2)}
                            </div>

                            {(firstWeightX !== null ||
                              firstWeightY !== null ||
                              firstWeightZ !== null) && (
                              <div className="text-[11px] text-zinc-500">
                                x={fmtNum(firstWeightX, 1)} · y=
                                {fmtNum(firstWeightY, 1)} · z=
                                {fmtNum(firstWeightZ, 1)}
                              </div>
                            )}

                            {firstDamageX !== null &&
                              firstDamageX !== undefined &&
                              firstDamageY !== null &&
                              firstDamageY !== undefined &&
                              firstDamageZ !== null &&
                              firstDamageZ !== undefined && (
                                <div className="text-[11px] text-zinc-500">
                                  X/Y/Z: {firstDamageX}/{firstDamageY}/
                                  {firstDamageZ}
                                </div>
                              )}

                            {extraCombos > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setIkDetail({
                                    open: true,
                                    items: ikItems,
                                    logId: l.id,
                                  })
                                }
                                className="mt-0.5 inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-50"
                                title="Lihat rincian IK"
                              >
                                +{extraCombos}
                              </button>
                            )}
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="p-2">
                        {l.tli_value != null ? (
                          <span className="font-mono">
                            {fmtNum(l.tli_value, 2)}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="p-2">
                        {l.tli_value != null ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] ${info.className}`}
                          >
                            {info.label}
                          </span>
                        ) : (
                          l.health_condition ?? '-'
                        )}
                      </td>
                      <td className="p-2">
                        {isInitial
                          ? l.maintenance_action || '-'
                          : l.maintenance_action ?? '-'}
                      </td>
                      <td className="p-2">
                        {thumbs.length ? (
                          <div className="flex flex-wrap gap-2">
                            {thumbs.map((src, i) => (
                              <button
                                key={i}
                                type="button"
                                className="inline-block"
                                onClick={() => setLightboxSrc(src)}
                                title="Lihat foto"
                              >
                                <img
                                  src={src}
                                  alt={`Foto log ${i + 1}`}
                                  className="h-12 w-12 object-cover rounded border"
                                  loading="lazy"
                                  onError={(e) => {
                                    if (!src.startsWith('http')) {
                                      e.currentTarget.src = `${
                                        window.location.origin
                                      }${
                                        src.startsWith('/') ? '' : '/'
                                      }${src}`
                                      //
                                    }
                                  }}
                                />
                              </button>
                            ))}
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  )
                })}
                {!allLogs.length && (
                  <tr>
                    <td
                      className="p-4 text-center text-gray-500"
                      colSpan={9}
                    >
                      Belum ada log.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* DISKUSI */}
        <div className="mt-4 bg-white rounded-xl border shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div className="font-semibold">Diskusi</div>
            <div className="text-xs text-zinc-500">
              {(item?.comments || []).length} komentar
            </div>
          </div>

          <div ref={listRef} className="max-h-80 overflow-y-auto pr-1">
            {(item?.comments || []).length ? (
              <ul className="space-y-3">
                {item.comments.map((c) => (
                  <li key={c.id} className="border rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">
                          {c.author?.name || 'User'}{' '}
                          <span className="text-xs text-zinc-500">
                            @{c.author?.username || '-'}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {fmtDateTime(c.created_at)}
                        </div>
                      </div>
                      {(c.can_update || c.can_delete) && (
                        <div className="shrink-0 flex items-center gap-2">
                          {c.can_update && (
                            <button
                              className="text-xs px-2 py-1 rounded border"
                              onClick={() => beginEdit(c)}
                            >
                              Edit
                            </button>
                          )}
                          {c.can_delete && (
                            <button
                              className="text-xs px-2 py-1 rounded border text-rose-600"
                              onClick={() => deleteComment(c)}
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editId === c.id ? (
                      <div className="mt-2">
                        <textarea
                          className="w-full border rounded px-2 py-2 text-sm"
                          rows={3}
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                        />
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm"
                            onClick={() => saveEdit(c)}
                          >
                            Simpan
                          </button>
                          <button
                            className="px-3 py-1.5 rounded-lg border text-sm"
                            onClick={cancelEdit}
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-sm whitespace-pre-wrap break-words">
                        {c.body}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-zinc-500">Belum ada komentar.</div>
            )}
          </div>

          {canComment && (
            <form onSubmit={sendComment} className="mt-3">
              <label className="text-sm text-zinc-600">Tambah komentar</label>
              <textarea
                className="mt-1 w-full border rounded px-3 py-2 text-sm"
                rows={3}
                placeholder="Tulis pesan kepada admin/inspector…"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                required
              />
              <div className="mt-2 flex justify-end">
                <button
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-60"
                  disabled={sendingComment || !newComment.trim()}
                >
                  {sendingComment ? 'Mengirim…' : 'Kirim'}
                </button>
              </div>
            </form>
          )}
          {!canComment && (
            <div className="mt-3 text-xs text-zinc-500">
              Kamu tidak memiliki izin untuk berkomentar pada task ini.
            </div>
          )}
        </div>
      </div>

      {/* MODAL DETAIL IK */}
      {ikDetail.open && (
        <div
          className="fixed inset-0 z-[9998] bg-black/50 flex items-center justify-center p-4"
          onClick={() =>
            setIkDetail((prev) => ({ ...prev, open: false }))
          }
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">Rincian IK</h2>
              <button
                type="button"
                className="px-2 py-1 text-xs rounded border"
                onClick={() =>
                  setIkDetail((prev) => ({ ...prev, open: false }))
                }
              >
                Tutup
              </button>
            </div>

            {ikDetail.items && ikDetail.items.length ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-2 py-1 text-left">IK</th>
                      <th className="px-2 py-1 text-left">X/Y/Z</th>
                      <th className="px-2 py-1 text-left">x·y·z</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ikDetail.items.map((it, idx) => (
                      <tr
                        key={idx}
                        className="border-b last:border-0 align-top"
                      >
                        <td className="px-2 py-1 font-mono">
                          {fmtNum(it.ik, 2)}
                        </td>
                        <td className="px-2 py-1">
                          {it.damage_location_code}/
                          {it.damage_type_code}/{it.severity_code}
                        </td>
                        <td className="px-2 py-1 text-[11px] text-zinc-600">
                          x={fmtNum(it.weight_x, 1)} · y=
                          {fmtNum(it.weight_y, 1)} · z=
                          {fmtNum(it.weight_z, 1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-xs text-zinc-500">
                Tidak ada rincian IK untuk log ini.
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-[92vw] max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxSrc || ''}
              alt="Preview besar"
              className="max-w-[92vw] max-h-[92vh] rounded-lg shadow-2xl object-contain"
            />
            <button
              type="button"
              className="absolute top-2 right-2 px-3 py-1.5 rounded-md bg-white/90 hover:bg-white shadow text-sm"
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
