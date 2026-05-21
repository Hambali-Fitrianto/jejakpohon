// resources/js/Pages/Tasks/Index.jsx
import React, { useMemo, useState, useEffect, useRef } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

/* ---------------- meta & helpers ---------------- */

// 🔹 urutan kolom kanban (tambah waiting_review)
const STATUS_ORDER = ['open', 'in_progress', 'waiting_review', 'done', 'canceled']
const STATUS = ['', ...STATUS_ORDER]
const PRIORITY = ['', 'low', 'medium', 'high', 'urgent']
const TYPE = ['', 'reactive', 'scheduled']

const STATUS_META = {
  open: {
    label: 'Open',
    tone: 'sky',
    emoji: '📬',
  },
  in_progress: {
    label: 'In Progress',
    tone: 'amber',
    emoji: '🚧',
  },
  waiting_review: {
    label: 'Waiting Review',
    tone: 'violet',
    emoji: '📝',
  },
  done: {
    label: 'Done',
    tone: 'emerald',
    emoji: '✅',
  },
  canceled: {
    label: 'Canceled',
    tone: 'zinc',
    emoji: '🗑️',
  },
}
const PRIORITY_TONE = {
  low: 'zinc',
  medium: 'violet',
  high: 'amber',
  urgent: 'rose',
}

function Badge({ children, tone = 'zinc', className = '' }) {
  const map = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    rose: 'bg-rose-100 text-rose-800 border-rose-200',
    sky: 'bg-sky-100 text-sky-800 border-sky-200',
    violet: 'bg-violet-100 text-violet-800 border-violet-200',
    zinc: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    slate: 'bg-slate-100 text-slate-800 border-slate-200',
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] sm:text-xs rounded-md border whitespace-nowrap ${map[tone] || map.zinc} ${className}`}
    >
      {children}
    </span>
  )
}

function fmt(v) {
  return v ? String(v) : '—'
}

function id4Fallback(id, id4) {
  if (id4 && typeof id4 === 'string') return id4
  if (typeof id === 'number') return String(id).padStart(4, '0')
  const n = parseInt(id, 10)
  return Number.isFinite(n) ? String(n).padStart(4, '0') : '0000'
}

function toNumId(val) {
  const n = typeof val === 'number' ? val : parseInt(val, 10)
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER
}

/* ----- helpers lokasi / blok / maps ----- */

function getTaskBlock(t) {
  const loc = t?.tree?.location_desc ?? t?.tree_location_desc ?? t?.location_desc ?? ''
  if (!loc) return ''
  const s = String(loc).trim()
  return s.length ? s : ''
}

function buildPositionLabelFromTree(tree) {
  if (!tree) return null
  if (tree.gps_lat != null && tree.gps_lng != null) {
    const lat = Number(tree.gps_lat)
    const lng = Number(tree.gps_lng)
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    }
  }
  return null
}

function buildMapsUrlFromTree(tree) {
  if (!tree) return null
  if (tree.gps_lat == null || tree.gps_lng == null) return null
  const lat = Number(tree.gps_lat)
  const lng = Number(tree.gps_lng)
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null
  return `https://www.google.com/maps?q=${lat},${lng}`
}

/* ---------------- kartu tugas ---------------- */

function TaskCard({ t, canEdit, onDelete }) {
  const statusTone = STATUS_META[t.status]?.tone || 'zinc'
  const priorityTone = PRIORITY_TONE[t.priority] || 'zinc'
  const typeTone = t.type === 'scheduled' ? 'slate' : 'violet'
  const code = id4Fallback(t.id, t.id4)

  const tree = t.tree || null
  const positionLabel = buildPositionLabelFromTree(tree)
  const mapsUrl = buildMapsUrlFromTree(tree)
  const blockLabel = getTaskBlock(t)

  let dueTone = null
  if (t.due_status === 'overdue') {
    dueTone = 'rose'
  } else if (t.due_status === 'today') {
    dueTone = 'amber'
  } else if (t.due_status === 'near') {
    dueTone = 'emerald'
  }

  const baseCardClass = 'rounded-lg p-3 hover:shadow-sm transition border bg-white flex flex-col gap-2'
  let warningClass = ''

  if (t?.has_due_warning) {
    if (t.due_status === 'overdue') {
      warningClass = 'border-rose-300 bg-rose-50/80 animate-pulse'
    } else if (t.due_status === 'today') {
      warningClass = 'border-amber-300 bg-amber-50/80 animate-pulse'
    } else if (t.due_status === 'near') {
      warningClass = 'border-emerald-300 bg-emerald-50/80'
    }
  }

  return (
    <div className={`${baseCardClass} ${warningClass}`}>
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={route('tasks.show', { task: t.id })}
            className="shrink-0 font-mono text-[11px] sm:text-xs px-1.5 py-0.5 rounded border bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
            title={`Task ${code}`}
          >
            {code}
          </Link>
          <div className="font-medium flex-1 leading-tight truncate text-sm sm:text-base">
            {t.title}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
          <Badge tone={typeTone}>{t.type || 'reactive'}</Badge>
          <Badge tone={priorityTone}>{t.priority || '—'}</Badge>
        </div>
      </div>

      <div className="text-[11px] sm:text-xs text-zinc-600 space-y-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          {t.tree_label && <span className="truncate">🌳 {t.tree_label}</span>}
          <span>📅 {fmt(t.due_date)}</span>
          <Badge tone={statusTone}>
            {STATUS_META[t.status]?.label || t.status}
          </Badge>
        </div>

        {(positionLabel || blockLabel || mapsUrl) && (
          <div className="pl-4 flex flex-wrap items-center gap-x-1 gap-y-0.5">
            {positionLabel && <span className="line-clamp-1 break-all">{positionLabel}</span>}
            {blockLabel && <span className="line-clamp-1 font-medium text-[11px] sm:text-xs text-zinc-700">• {blockLabel}</span>}
            {mapsUrl && (
              <>
                <span className="mx-0.5 text-zinc-400">•</span>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline">
                  Buka di Maps <span aria-hidden>↗</span>
                </a>
              </>
            )}
          </div>
        )}

        {t?.has_due_warning && t?.due_warning && dueTone && (
          <div className="pt-1">
            <Badge tone={dueTone} className="gap-1 max-w-full">
              <span>⚠</span>
              <span className="truncate max-w-[200px] sm:max-w-xs md:max-w-sm">{t.due_warning}</span>
            </Badge>
          </div>
        )}
      </div>

      <div className="text-[11px] sm:text-xs">
        <span className="text-zinc-500">Assignees: </span>
        {(t.assignees_names || []).length ? t.assignees_names.join(', ') : '—'}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Link href={route('tasks.show', { task: t.id })} className="text-emerald-700 text-sm hover:underline">
          Lihat detail →
        </Link>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Link href={route('tasks.edit', { task: t.id })} className="text-emerald-800 text-sm hover:underline">Edit</Link>
            <button onClick={() => onDelete?.(t.id)} className="text-rose-600 text-sm hover:underline">Hapus</button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- halaman ---------------- */

export default function Index({ rows, filters, isAdmin: isAdminFromServer, all_totals }) {
  const { auth } = usePage().props
  const isAdmin = typeof isAdminFromServer === 'boolean' 
    ? isAdminFromServer 
    : ['admin', 'administrator'].includes(String(auth?.user?.role).toLowerCase())

  const [q, setQ] = useState(filters?.q ?? '')
  const [type, setType] = useState(filters?.type ?? '')
  const [status, setStatus] = useState(filters?.status ?? '')
  const [priority, setPriority] = useState(filters?.priority ?? '')
  const [dueFrom, setDueFrom] = useState(filters?.dueFrom ?? '')
  const [dueTo, setDueTo] = useState(filters?.dueTo ?? '')
  const [blockFilter, setBlockFilter] = useState('')

  const debRef = useRef(null)
  useEffect(() => {
    if (debRef.current) clearTimeout(debRef.current)
    debRef.current = setTimeout(() => { search() }, 400)
    return () => clearTimeout(debRef.current)
  }, [q])

  const search = (e) => {
    e?.preventDefault?.()
    const payload = {
      q: q || undefined,
      status: status || undefined,
      priority: priority || undefined,
      due_from: dueFrom || undefined,
      due_to: dueTo || undefined,
      type: type || undefined,
    }
    router.get(route('tasks.index'), payload, { preserveState: true, replace: true, preserveScroll: true })
  }

  const clearFilters = () => {
    setQ(''); setType(''); setStatus(''); setPriority(''); setDueFrom(''); setDueTo(''); setBlockFilter('')
    router.get(route('tasks.index'), {}, { preserveState: false, replace: true, preserveScroll: true })
  }

  const del = async (id) => {
    if (!isAdmin) return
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
      Swal.fire({ title: 'Menghapus…', allowOutsideClick: false, didOpen: () => Swal.showLoading() })
      router.delete(route('tasks.destroy', { task: id }), { preserveScroll: true, onFinish: () => Swal.close() })
    } catch {
      if (confirm('Hapus task ini?')) router.delete(route('tasks.destroy', { task: id }), { preserveScroll: true })
    }
  }

  const blockOptions = useMemo(() => {
    const set = new Set()
    for (const t of rows?.data ?? []) {
      const b = getTaskBlock(t)
      if (b) set.add(b)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [rows?.data])

  const grouped = useMemo(() => {
    const source = rows?.data ?? []
    const filtered = blockFilter ? source.filter((t) => getTaskBlock(t).toLowerCase() === blockFilter.toLowerCase()) : source
    const g = { open: [], in_progress: [], waiting_review: [], done: [], canceled: [] }
    for (const t of filtered) {
      const k = STATUS_ORDER.includes(t.status) ? t.status : 'open'
      g[k].push(t)
    }
    for (const k of STATUS_ORDER) { g[k].sort((a, b) => toNumId(a.id) - toNumId(b.id)) }
    return g
  }, [rows?.data, blockFilter])

  const meta = rows?.meta ?? { current_page: rows?.current_page, last_page: rows?.last_page }

  return (
    <Layout title="Tasks">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold truncate">
            Tasks 
            <span className="ml-2 text-sm font-normal text-zinc-400">
              ({Object.values(all_totals || {}).reduce((a, b) => a + b, 0)} total)
            </span>
          </h1>
          {isAdmin && (
            <Link href={route('tasks.create')} className="shrink-0 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700">
              + Tambah Task
            </Link>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm">
          <form onSubmit={search} className="p-3 sm:p-4 md:p-5 border-b space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <div className="md:col-span-2">
                <label className="text-sm text-gray-600">Search</label>
                <input className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" placeholder="Cari judul/desk/kode/nama pohon…" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div>
                <label className="text-sm text-gray-600">Type</label>
                <select className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={type} onChange={(e) => setType(e.target.value)}>
                  {TYPE.map((t) => <option key={t} value={t}>{t || '(semua)'}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600">Status</label>
                <select className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUS.map((s) => <option key={s} value={s}>{s ? s.replace('_', ' ') : '(semua)'}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600">Priority</label>
                <select className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {PRIORITY.map((p) => <option key={p} value={p}>{p || '(semua)'}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600">Blok</label>
                <select className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)}>
                  <option value="">(semua)</option>
                  {blockOptions.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
              <div>
                <label className="text-sm text-gray-600">Due From</label>
                <input type="date" className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={dueFrom} onChange={(e) => setDueFrom(e.target.value)} />
              </div>
              <div>
                <label className="text-sm text-gray-600">Due To</label>
                <input type="date" className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" value={dueTo} onChange={(e) => setDueTo(e.target.value)} />
              </div>
              <div className="hidden md:block" />
              <div className="hidden md:block" />
              <div className="md:col-span-2 flex flex-col sm:flex-row gap-2 md:justify-end">
                <button type="button" onClick={clearFilters} className="h-10 px-4 rounded-lg border bg-white text-gray-700">Clear</button>
                <button className="h-10 px-4 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">Filter</button>
              </div>
            </div>
          </form>

          <div className="p-3 sm:p-4 md:p-5">
            {rows?.data?.length ? (
              <div className="overflow-x-auto pb-1">
                <div className="flex gap-4 min-w-full">
                  {STATUS_ORDER.map((col) => (
                    <div key={col} className="rounded-xl border border-zinc-200 bg-white flex flex-col min-w-[260px] max-w-sm lg:max-w-none">
                      <div className="px-3 py-2 border-b bg-zinc-50 flex items-center justify-between">
                        <div className="font-medium flex items-center gap-2">
                          <span>{STATUS_META[col].emoji}</span>
                          <span className="text-sm sm:text-base">{STATUS_META[col].label}</span>
                        </div>
                        <Badge tone={STATUS_META[col].tone}>
                          {(grouped[col] || []).length}
                          <span className="mx-1 opacity-40">/</span>
                          {all_totals?.[col] || 0}
                        </Badge>
                      </div>
                      <div className="p-3 space-y-3 overflow-y-auto max-h-[calc(100vh-260px)]">
                        {(grouped[col] || []).map((t) => (
                          <TaskCard key={t.id} t={t} canEdit={isAdmin} onDelete={del} />
                        ))}
                        {(grouped[col] || []).length === 0 && (
                          <div className="text-xs text-zinc-400 text-center py-6">No tasks</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-14 text-center text-zinc-500">
                <div className="text-4xl mb-2">📝</div>
                Tidak ada task.
              </div>
            )}
          </div>

          {(() => {
            const current = Number(meta?.current_page ?? 1)
            const last = Number(meta?.last_page ?? (rows?.links?.length ? rows.links.length - 2 : 1))
            const links = rows?.links ?? []
            const prevLink = links.find((l) => typeof l.label === 'string' && l.label.toLowerCase().includes('previous')) || links[0]
            const nextLink = links.find((l) => typeof l.label === 'string' && l.label.toLowerCase().includes('next')) || links[links.length - 1]

            return (
              <nav className="border-t bg-zinc-50/50 rounded-b-2xl">
                <div className="sm:hidden px-3 py-2 flex items-center justify-between gap-2">
                  {prevLink?.url ? (
                    <Link href={prevLink.url} preserveState preserveScroll replace className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-700">‹ Prev</Link>
                  ) : (
                    <span className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-400 opacity-60 select-none">‹ Prev</span>
                  )}
                  <span className="text-sm text-gray-600">Page <b>{current}</b> / {last}</span>
                  {nextLink?.url ? (
                    <Link href={nextLink.url} preserveState preserveScroll replace className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-700">Next ›</Link>
                  ) : (
                    <span className="min-h-[36px] px-3 py-1.5 rounded border bg-white text-gray-400 opacity-60 select-none">Next ›</span>
                  )}
                </div>
                <div className="hidden sm:flex flex-wrap gap-2 px-3 py-3">
                  {links.map((l, i) =>
                    l.url ? (
                      <Link key={`${i}-${l.label}`} href={l.url} preserveState preserveScroll replace className={`px-3 py-1.5 rounded border text-sm min-w-[40px] text-center ${l.active ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-gray-700 hover:bg-zinc-50'}`} dangerouslySetInnerHTML={{ __html: l.label }} aria-current={l.active ? 'page' : undefined} />
                    ) : (
                      <span key={`${i}-${l.label}-disabled`} className="px-3 py-1.5 rounded border text-sm min-w-[40px] text-center opacity-50 pointer-events-none bg-white text-gray-700" dangerouslySetInnerHTML={{ __html: l.label }} />
                    )
                  )}
                </div>
              </nav>
            )
          })()}
        </div>
      </div>
    </Layout>
  )
}