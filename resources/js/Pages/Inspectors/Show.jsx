// resources/js/Pages/Inspectors/Show.jsx
import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

function classNames(...a) {
  return a.filter(Boolean).join(' ')
}

function formatDateish(v) {
  if (!v) return '-'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString()
}

const GRADIENTS = [
  'from-emerald-500 to-emerald-700',
  'from-sky-500 to-sky-700',
  'from-violet-500 to-violet-700',
  'from-amber-500 to-amber-700',
  'from-rose-500 to-rose-700',
  'from-cyan-500 to-cyan-700',
  'from-indigo-500 to-indigo-700',
  'from-teal-500 to-teal-700',
]

function Avatar({ user, size = 88 }) {
  const basis = Number(user?.id ?? 0) || (user?.name?.length ?? 1)
  const idx = Math.abs(basis) % GRADIENTS.length

  const initials = (user?.name || user?.username || '?')
    .split(' ')
    .map((s) => s && s[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className={classNames(
        'grid place-items-center rounded-2xl text-white font-semibold',
        'bg-gradient-to-br shadow-inner',
        GRADIENTS[idx]
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <span className="text-xl">{initials}</span>
    </div>
  )
}

function Badge({ children, tone = 'zinc', className = '' }) {
  const map = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    rose: 'bg-rose-100 text-rose-800 border-rose-200',
    sky: 'bg-sky-100 text-sky-800 border-sky-200',
    violet: 'bg-violet-100 text-violet-800 border-violet-200',
    zinc: 'bg-zinc-100 text-zinc-800 border-zinc-200',
  }
  return (
    <span
      className={classNames(
        'inline-flex items-center px-2 py-0.5 text-xs rounded-md border',
        map[tone] || map.zinc,
        className
      )}
    >
      {children}
    </span>
  )
}

/* stat box, clickable untuk buka modal */
function StatBox({ label, value, onClick }) {
  const clickable = typeof onClick === 'function'
  const Comp = clickable ? 'button' : 'div'

  return (
    <Comp
      type={clickable ? 'button' : undefined}
      onClick={onClick}
      className={classNames(
        'rounded-lg border bg-zinc-50/60 p-3 text-left',
        clickable &&
          'cursor-pointer hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-400/60'
      )}
    >
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="text-xl font-semibold">{Number(value ?? 0)}</div>
    </Comp>
  )
}

export default function Show({ item, tasks = [] }) {
  const { auth } = usePage().props
  const currentRole = auth?.user?.role ?? ''

  const normalizedCurrent = String(currentRole || '').toLowerCase()
  const isSuperAdmin = normalizedCurrent === 'superadmin'

  const viewedRole = String(item?.role || '').toLowerCase()
  const roleLabel =
    viewedRole === 'admin'
      ? 'Admin'
      : viewedRole === 'inspector'
      ? 'Inspector'
      : 'User'

  const roleBadgeTone =
    viewedRole === 'admin'
      ? 'violet'
      : viewedRole === 'inspector'
      ? 'sky'
      : 'zinc'

  const latestInvite = item?.latest_invite || null

  // modal OTP
  const [showOtpModal, setShowOtpModal] = useState(false)

  // modal daftar task (berdasarkan status)
  const [taskModal, setTaskModal] = useState({
    open: false,
    statusKey: 'total',
    label: 'Total Task',
  })

  const openTaskModal = (statusKey, label) => {
    setTaskModal({
      open: true,
      statusKey,
      label,
    })
  }

  const closeTaskModal = () =>
    setTaskModal((s) => ({
      ...s,
      open: false,
    }))

  const filterTasksByStatus = () => {
    const key = taskModal.statusKey
    if (key === 'open') return tasks.filter((t) => t.status === 'open')
    if (key === 'in_progress') return tasks.filter((t) => t.status === 'in_progress')
    if (key === 'done') return tasks.filter((t) => t.status === 'done')
    if (key === 'canceled') return tasks.filter((t) => t.status === 'canceled')
    // total
    return tasks
  }

  const stats = item?.stats || {}
  const total = stats.tasks_total ?? item?.tasks_count ?? 0
  const open = stats.tasks_open ?? 0
  const inProgress = stats.tasks_in_progress ?? 0
  const done = stats.tasks_done ?? 0
  const canceled = stats.tasks_canceled ?? 0

  // hapus user (admin/inspector)
  const del = async () => {
    try {
      const Swal = (await import('sweetalert2')).default
      const res = await Swal.fire({
        title: 'Hapus user ini?',
        text: item?.name
          ? `Akun "${item.name}" akan dihapus permanen.`
          : 'Data yang dihapus tidak bisa dikembalikan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
      })
      if (!res.isConfirmed) return
      Swal.fire({
        title: 'Menghapus…',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => Swal.showLoading(),
      })
      router.delete(route('inspectors.destroy', { user: item.id }), {
        preserveScroll: true,
        onFinish: () => Swal.close(),
      })
    } catch {
      if (confirm('Hapus user ini?')) {
        router.delete(route('inspectors.destroy', { user: item.id }))
      }
    }
  }

  const modalTasks = filterTasksByStatus()

  return (
    <Layout title={`${roleLabel}: ${item?.name || '-'}`}>
      <div className="max-w-5xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* header */}
        <div className="mb-4 sm:mb-6">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold leading-tight">
              Detail {roleLabel}
            </h1>
            <div className="text-sm text-zinc-500">Profil & informasi akun</div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <Link
              href={route('inspectors.index')}
              className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              preserveScroll
            >
              ← Kembali
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href={route('inspectors.edit', { user: item.id })}
                className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
                preserveScroll
              >
                Edit
              </Link>
              <button
                onClick={del}
                type="button"
                className="px-3 py-2 rounded-lg border text-rose-600 hover:bg-rose-50 text-sm"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>

        {/* profile card */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
          <div className="pointer-events-none absolute -top-14 -right-12 w-56 h-56 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 w-56 h-56 rounded-full bg-emerald-300/30 blur-3xl" />

          <div className="relative p-4 sm:p-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="shrink-0">
                <Avatar user={item} size={88} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg md:text-xl font-semibold text-zinc-900 break-words">
                    {item?.name || '-'}
                  </h2>
                  <Badge tone={roleBadgeTone}>{roleLabel}</Badge>
                </div>
                {item?.username && (
                  <div className="text-zinc-500 text-sm break-all">@{item.username}</div>
                )}

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                    <span className="text-zinc-500 w-28 shrink-0">Email</span>
                    <span className="text-zinc-800 break-all">
                      {item?.email ? (
                        <a
                          href={`mailto:${item.email}`}
                          className="text-emerald-700 hover:underline"
                        >
                          {item.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                    <span className="text-zinc-500 w-28 shrink-0">Dibuat</span>
                    <span className="text-zinc-800">
                      {formatDateish(item?.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                    <span className="text-zinc-500 w-28 shrink-0">Diperbarui</span>
                    <span className="text-zinc-800">
                      {formatDateish(item?.updated_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* stats */}
            {(item?.stats || item?.tasks_count != null) && (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                <StatBox
                  label="Total Task"
                  value={total}
                  onClick={() => openTaskModal('total', 'Total Task')}
                />
                <StatBox
                  label="Open"
                  value={open}
                  onClick={() => openTaskModal('open', 'Open')}
                />
                <StatBox
                  label="In Progress"
                  value={inProgress}
                  onClick={() => openTaskModal('in_progress', 'In Progress')}
                />
                <StatBox
                  label="Selesai"
                  value={done}
                  onClick={() => openTaskModal('done', 'Selesai')}
                />
                {Number(canceled) > 0 && (
                  <StatBox
                    label="Canceled"
                    value={canceled}
                    onClick={() => openTaskModal('canceled', 'Canceled')}
                  />
                )}
              </div>
            )}

            {/* OTP (HANYA SUPERADMIN) */}
            {isSuperAdmin && latestInvite && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-amber-900">
                      OTP Undangan Terbaru
                    </div>
                    <div className="text-xs text-amber-800/80">
                      Hanya superadmin yang dapat melihat OTP ini.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOtpModal(true)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700"
                  >
                    Lihat OTP
                  </button>
                </div>

                <div className="mt-2 text-sm">
                  <span className="text-zinc-500 mr-2">Kode (tersensor):</span>
                  <span className="font-mono tracking-widest text-zinc-900">
                    {latestInvite.masked_otp || '••••••'}
                  </span>
                </div>

                <div className="text-xs text-zinc-600 flex flex-wrap gap-2">
                  {latestInvite.expires_at && (
                    <span>
                      Kedaluwarsa:{' '}
                      <strong>{formatDateish(latestInvite.expires_at)}</strong>
                    </span>
                  )}
                  {latestInvite.used_at && (
                    <span>
                      · Digunakan:{' '}
                      <strong>{formatDateish(latestInvite.used_at)}</strong>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL OTP – hanya superadmin */}
      {isSuperAdmin && latestInvite && showOtpModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-3"
          onClick={() => setShowOtpModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Kode OTP Undangan
                </h2>
                <p className="text-xs text-zinc-500">
                  Jangan bagikan kode ini ke pihak yang tidak berkepentingan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOtpModal(false)}
                className="text-zinc-400 hover:text-zinc-600 text-lg leading-none"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <div className="rounded-lg border bg-zinc-50 px-4 py-3 text-center">
              <div className="text-xs text-zinc-500 mb-1">Kode OTP</div>
              <div className="font-mono text-2xl tracking-[0.35em]">
                {latestInvite.otp_code}
              </div>
            </div>

            {latestInvite.expires_at && (
              <div className="text-xs text-zinc-600">
                Kedaluwarsa:{' '}
                <strong>{formatDateish(latestInvite.expires_at)}</strong>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowOtpModal(false)}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DAFTAR TASK */}
      {taskModal.open && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/35 px-3"
          onClick={closeTaskModal}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  {taskModal.label}
                </h2>
                <p className="text-xs text-zinc-500">
                  Daftar task untuk user ini. Klik salah satu baris untuk
                  membuka halaman detail task.
                </p>
              </div>
              <button
                type="button"
                onClick={closeTaskModal}
                className="text-zinc-400 hover:text-zinc-600 text-lg leading-none"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            {modalTasks.length === 0 ? (
              <div className="text-sm text-zinc-500">
                Tidak ada task untuk kategori <strong>{taskModal.label}</strong>.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-zinc-50 text-xs font-medium text-zinc-500 grid grid-cols-5 px-3 py-2">
                  <div className="col-span-2">Task</div>
                  <div>Pohon</div>
                  <div>Status</div>
                  <div className="text-right">Jatuh Tempo</div>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y">
                  {modalTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        router.visit(route('tasks.show', { task: t.id }))
                      }
                      className="w-full text-left text-sm px-3 py-2 hover:bg-emerald-50/60"
                    >
                      <div className="grid grid-cols-5 gap-2 items-center">
                        <div className="col-span-2">
                          <div className="font-medium text-zinc-900 line-clamp-1">
                            {t.title || `Task #${t.id}`}
                          </div>
                          {t.tree?.site_name && (
                            <div className="text-xs text-zinc-500 line-clamp-1">
                              Site: {t.tree.site_name}
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-zinc-700">
                          {t.tree ? `${t.tree.code || 'Kode tidak ada'}` : '—'}
                        </div>
                        <div className="text-xs">
                          <span className="inline-flex px-2 py-0.5 rounded-full border text-xs bg-zinc-50">
                            {t.status || '-'}
                          </span>
                        </div>
                        <div className="text-xs text-right text-zinc-600">
                          {t.due_date || '—'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeTaskModal}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
