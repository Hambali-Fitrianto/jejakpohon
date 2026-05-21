import React, { useMemo, useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import Layout from './Layout'

/* ---------------- meta status ---------------- */

const TASK_STATUS_ORDER = ['open', 'in_progress', 'waiting_review', 'done', 'canceled']

/* ---------------- small UI helpers ---------------- */

function StatCard({ label, value, icon, tone = 'emerald', href }) {
  const toneMap = {
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    sky:     'bg-sky-50 text-sky-800 border-sky-200',
    amber:   'bg-amber-50 text-amber-800 border-amber-200',
    rose:    'bg-rose-50 text-rose-800 border-rose-200',
    zinc:    'bg-zinc-50 text-zinc-800 border-zinc-200',
    violet:  'bg-violet-50 text-violet-800 border-violet-200',
  }
  const cls = `p-3 md:p-4 rounded-lg md:rounded-xl border ${
    toneMap[tone] || toneMap.emerald
  } hover:shadow-md transition-all duration-200 active:scale-95`

  const content = (
    <div className="flex items-center gap-2 md:gap-3">
      <div className="text-xl md:text-2xl flex-shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-lg md:text-2xl font-bold leading-tight">
          {typeof value === 'number' ? value.toLocaleString() : value ?? '-'}
        </div>
        {/* ⬇️ label sekarang boleh multi-line, tidak di-clamp */}
        <div className="text-[11px] md:text-xs opacity-80 whitespace-normal break-words leading-snug">
          {label}
        </div>
      </div>
    </div>
  )

  return href ? (
    <Link href={href} className={cls} preserveScroll>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  )
}

function Badge({ children, tone = 'zinc' }) {
  const map = {
    zinc:    'bg-zinc-100 text-zinc-800',
    blue:    'bg-blue-100 text-blue-800',
    amber:   'bg-amber-100 text-amber-800',
    emerald: 'bg-emerald-100 text-emerald-800',
    rose:    'bg-rose-100 text-rose-800',
    violet:  'bg-violet-100 text-violet-800',
  }
  return (
    <span
      className={`inline-block px-2 py-0.5 text-xs rounded-md whitespace-nowrap ${
        map[tone] || map.zinc
      }`}
    >
      {children}
    </span>
  )
}

function statusTone(status) {
  switch (status) {
    case 'open':
      return 'blue'
    case 'in_progress':
      return 'amber'
    case 'waiting_review':
      return 'violet'
    case 'done':
      return 'emerald'
    case 'canceled':
      return 'zinc'
    default:
      return 'zinc'
  }
}
function priorityTone(p) {
  switch (p) {
    case 'urgent':
      return 'rose'
    case 'high':
      return 'amber'
    case 'medium':
      return 'violet'
    case 'low':
      return 'zinc'
    default:
      return 'zinc'
  }
}
function formatDateish(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
  if (isMobile) {
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/* ----- helpers khusus lokasi / maps untuk task tree ----- */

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

/* ---------------- main page ---------------- */

export default function Dashboard() {
  const { auth, stats = {}, recentLogs = [], recentTasks = [], can = {} } =
    usePage().props
  const name = auth?.user?.name || 'User'
  const roleRaw = auth?.user?.role || '-'
  const role = String(roleRaw).toUpperCase()
  const userId = auth?.user?.id

  const isAdmin = ['admin', 'administrator'].includes(
    String(roleRaw).toLowerCase(),
  )
  const isInspector = String(roleRaw).toLowerCase().includes('inspector')

  const hasRoute = (name) => {
    try {
      return typeof route === 'function' && route().has?.(name)
    } catch {
      return false
    }
  }

  /* ========= MONITORING LOGS — GROUP BY TREE (accordion) ========= */
  const groupedLogs = useMemo(() => {
    const sortedAll = [...recentLogs].sort((a, b) => {
      const ta = new Date(a.checked_at || 0).getTime()
      const tb = new Date(b.checked_at || 0).getTime()
      return ta - tb
    })

    const map = {}
    for (const l of sortedAll) {
      const key = l.tree_code || `#${l.tree_id}`
      if (!map[key]) map[key] = []
      map[key].push(l)
    }

    const arr = Object.entries(map).map(([treeLabel, items]) => ({
      treeLabel,
      treeId: items[0]?.tree_id,
      lastTime: items[items.length - 1]?.checked_at,
      items,
    }))

    arr.sort(
      (a, b) => new Date(a.lastTime || 0) - new Date(b.lastTime || 0),
    )
    return arr
  }, [recentLogs])

  const [expandAll, setExpandAll] = useState(false)
  const visibleGroups = expandAll ? groupedLogs : groupedLogs.slice(0, 6)

  /* ========= TASKS ========= */

  // blok filter state
  const [blockFilter, setBlockFilter] = useState('')

  const tasksForUser = useMemo(() => {
    if (isAdmin || can?.viewAllTasks) return recentTasks

    return recentTasks.filter((t) => {
      if (Array.isArray(t.assignee_ids)) return t.assignee_ids.includes(userId)
      if (Array.isArray(t.assignees))
        return t.assignees.some(
          (a) => a?.id === userId || a?.user_id === userId,
        )
      if (Array.isArray(t.assignees_names)) {
        const me = (auth?.user?.name || '').toLowerCase()
        return t.assignees_names.some(
          (n) => String(n).toLowerCase() === me,
        )
      }
      return false
    })
  }, [recentTasks, isAdmin, can?.viewAllTasks, userId, auth?.user?.name])

  // semua opsi blok dari task yang terlihat user
  const blockOptions = useMemo(() => {
    const set = new Set()
    for (const t of tasksForUser) {
      const loc = t?.tree?.location_desc
      if (loc && String(loc).trim().length > 0) {
        set.add(String(loc).trim())
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [tasksForUser])

  // tasksByStatus dengan filter blok (termasuk waiting_review)
  const tasksByStatus = useMemo(() => {
    const filtered = blockFilter
      ? tasksForUser.filter((t) => {
          const loc = t?.tree?.location_desc ?? ''
          return (
            String(loc).trim().toLowerCase() ===
            blockFilter.toLowerCase()
          )
        })
      : tasksForUser

    const init = {}
    TASK_STATUS_ORDER.forEach((s) => {
      init[s] = []
    })

    for (const t of filtered) {
      const status = t.status || 'open'
      const key = TASK_STATUS_ORDER.includes(status) ? status : 'open'
      init[key].push(t)
    }

    for (const k of Object.keys(init)) {
      init[k].sort(
        (a, b) =>
          new Date(a.due_date || 0) - new Date(b.due_date || 0),
      )
    }

    return init
  }, [tasksForUser, blockFilter])

  const taskCounts = useMemo(
    () => ({
      open: tasksByStatus.open?.length || 0,
      in_progress: tasksByStatus.in_progress?.length || 0,
      waiting_review: tasksByStatus.waiting_review?.length || 0,
      done: tasksByStatus.done?.length || 0,
      canceled: tasksByStatus.canceled?.length || 0,
    }),
    [tasksByStatus],
  )

  const [mobileTaskView, setMobileTaskView] = useState('open')

  return (
    <Layout title="Dashboard">
      <div className="space-y-4 md:space-y-6">
        {/* Greeting */}
        <section className="relative overflow-hidden rounded-xl md:rounded-2xl p-4 md:p-6 bg-gradient-to-br from-emerald-50 via-white to-sky-50 border border-emerald-200 shadow-sm">
          <div className="relative z-10 space-y-4">
            <div>
              <p className="text-xs md:text-sm text-emerald-700/80 font-medium">
                Welcome back,
              </p>
              <h1 className="text-xl md:text-3xl font-bold text-emerald-900 mt-1">
                👋 {name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs md:text-sm">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold">
                  {role}
                </span>
                <span className="text-emerald-700/70 hidden sm:inline">
                  •
                </span>
                <span className="text-emerald-700/70">
                  RFID Tree System
                </span>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap gap-2">
              {isAdmin ? (
                <>
                  {hasRoute('trees.index') && (
                    <Link
                      href={route('trees.index')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold shadow-md hover:bg-emerald-700 hover:shadow-lg transition-all duration-200 active:scale-95 text-center"
                    >
                      🌳 View Trees
                    </Link>
                  )}
                  {hasRoute('tasks.index') && (
                    <Link
                      href={route('tasks.index')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-white border-2 border-emerald-200 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 hover:border-emerald-300 transition-all duration-200 active:scale-95 text-center"
                    >
                      📋 View Tasks
                    </Link>
                  )}
                </>
              ) : (
                <>
                  {hasRoute('trees.index') && (
                    <Link
                      href={route('trees.index')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold shadow-md hover:bg-emerald-700 hover:shadow-lg transition-all duration-200 active:scale-95 text-center"
                    >
                      🌳 Trees
                    </Link>
                  )}
                  {!isInspector && hasRoute('trees.create') && (
                    <Link
                      href={route('trees.create')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-white border-2 border-emerald-200 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 transition-all duration-200 active:scale-95 text-center"
                    >
                      ➕ Add Tree
                    </Link>
                  )}
                  {hasRoute('tasks.index') && (
                    <Link
                      href={route('tasks.index')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-white border-2 border-emerald-200 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 transition-all duration-200 active:scale-95 text-center"
                    >
                      📋 Tasks
                    </Link>
                  )}
                  {!isInspector && hasRoute('tasks.create') && (
                    <Link
                      href={route('tasks.create')}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-white border-2 border-emerald-200 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 transition-all duration-200 active:scale-95 text-center"
                    >
                      ➕ Add Task
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 md:-right-16 -bottom-10 md:-bottom-20 w-48 h-48 md:w-80 md:h-80 rounded-full bg-emerald-300/30 blur-3xl"
          />
        </section>

        {/* Tree Stats (pakai 4 status baru) */}
        {!isInspector && (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2 md:gap-4">
            <StatCard
              label="Total Trees"
              value={stats.trees_total ?? 0}
              icon="🌳"
              tone="emerald"
              href={
                hasRoute('trees.index')
                  ? route('trees.index')
                  : undefined
              }
            />
            <StatCard
              label="Sehat"
              value={stats.trees_sehat ?? 0}
              icon="🌿"
              tone="emerald"
              href={
                hasRoute('trees.index')
                  ? route('trees.index', { status: 'sehat' })
                  : undefined
              }
            />
            <StatCard
              label="Kerusakan ringan"
              value={stats.trees_ringan ?? 0}
              icon="🙂"
              tone="sky"
              href={
                hasRoute('trees.index')
                  ? route('trees.index', { status: 'kerusakan_ringan' })
                  : undefined
              }
            />
            <StatCard
              label="Kerusakan sedang"
              value={stats.trees_sedang ?? 0}
              icon="⚠️"
              tone="amber"
              href={
                hasRoute('trees.index')
                  ? route('trees.index', { status: 'kerusakan_sedang' })
                  : undefined
              }
            />
            <StatCard
              label="Kerusakan berat"
              value={stats.trees_berat ?? 0}
              icon="☠️"
              tone="rose"
              href={
                hasRoute('trees.index')
                  ? route('trees.index', { status: 'kerusakan_berat' })
                  : undefined
              }
            />
            <StatCard
              label="Today"
              value={stats.logs_today ?? 0}
              icon="🗓️"
              tone="violet"
            />
            <StatCard
              label="Total Logs"
              value={stats.logs_total ?? 0}
              icon="📋"
              tone="emerald"
            />
          </section>
        )}

        {/* Recent Monitoring Logs */}
        {!isInspector && (
          <section className="bg-white rounded-xl md:rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
            <div className="px-3 md:px-4 py-3 border-b bg-gradient-to-r from-zinc-50 to-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm md:text-base font-semibold text-zinc-800">
                  📊 Recent Monitoring
                </span>
                <Badge tone="violet">{groupedLogs.length}</Badge>
              </div>
              {groupedLogs.length > 6 && (
                <button
                  className="text-xs md:text-sm px-2.5 py-1 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 transition-all font-medium"
                  onClick={() => setExpandAll((v) => !v)}
                >
                  {expandAll ? '⬆ Less' : '⬇ More'}
                </button>
              )}
            </div>

            {groupedLogs.length === 0 ? (
              <div className="p-8 md:p-12 text-center text-zinc-500">
                <div className="mb-3 text-4xl md:text-5xl">🗒️</div>
                <p className="text-sm md:text-base font-medium">
                  No monitoring logs yet
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {visibleGroups.map((group) => (
                  <LogAccordionRow
                    key={group.treeLabel}
                    group={group}
                    hasRoute={hasRoute}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Task Counts Strip (termasuk waiting_review) */}
        {!isInspector && hasRoute('tasks.index') && (
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-2 md:gap-4">
            <StatCard
              label="Open"
              value={taskCounts.open}
              icon="📬"
              tone="sky"
              href={route('tasks.index', {
                status: 'open',
                mine: isAdmin ? undefined : 1,
              })}
            />
            <StatCard
              label="In Progress"
              value={taskCounts.in_progress}
              icon="🚧"
              tone="amber"
              href={route('tasks.index', {
                status: 'in_progress',
                mine: isAdmin ? undefined : 1,
              })}
            />
            <StatCard
              label="Waiting Review"
              value={taskCounts.waiting_review}
              icon="🔍"
              tone="violet"
              href={route('tasks.index', {
                status: 'waiting_review',
                mine: isAdmin ? undefined : 1,
              })}
            />
            <StatCard
              label="Done"
              value={taskCounts.done}
              icon="✅"
              tone="emerald"
              href={route('tasks.index', {
                status: 'done',
                mine: isAdmin ? undefined : 1,
              })}
            />
            <StatCard
              label="Canceled"
              value={taskCounts.canceled}
              icon="🗑️"
              tone="zinc"
              href={route('tasks.index', {
                status: 'canceled',
                mine: isAdmin ? undefined : 1,
              })}
            />
          </section>
        )}

        {/* Recent Tasks - IMPROVED MOBILE VIEW */}
        <section className="bg-white rounded-xl md:rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="px-3 md:px-4 py-3 border-b bg-gradient-to-r from-zinc-50 to-white">
            <div className="flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm md:text-base font-semibold text-zinc-800">
                    ✅ Recent Tasks
                  </span>
                  <Badge tone="blue">{tasksForUser.length}</Badge>
                </div>
                <div className="text-xs text-zinc-500">
                  {isAdmin || can?.viewAllTasks
                    ? '👥 All tasks'
                    : '👤 Your tasks only'}
                </div>
              </div>

              {/* Filter blok */}
              {blockOptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-zinc-500">
                    Filter blok:
                  </span>
                  <select
                    className="border border-zinc-300 rounded-lg px-2 py-1 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                    value={blockFilter}
                    onChange={(e) => setBlockFilter(e.target.value)}
                  >
                    <option value="">(Semua blok)</option>
                    {blockOptions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Mobile Tab Navigation */}
              <div className="flex gap-1 mt-1 lg:hidden overflow-x-auto pb-1">
                {TASK_STATUS_ORDER.map((status) => (
                  <button
                    key={status}
                    onClick={() => setMobileTaskView(status)}
                    className={`flex-1 min-w-20 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      mobileTaskView === status
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                    }`}
                  >
                    {status === 'in_progress'
                      ? 'Progress'
                      : status === 'waiting_review'
                      ? 'Review'
                      : status.charAt(0).toUpperCase() +
                        status.slice(1)}
                    <span className="ml-1.5 text-xs">
                      ({tasksByStatus[status]?.length || 0})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {tasksForUser.length === 0 ? (
            <div className="p-8 md:p-12 text-center text-zinc-500">
              <div className="mb-3 text-4xl md:text-5xl">📭</div>
              <p className="text-sm md:text-base font-medium">
                Tidak ada tugas untukmu saat ini
              </p>
            </div>
          ) : (
            <>
              {/* Mobile View - Single Column with Tabs */}
              <div className="lg:hidden p-3">
                <div className="space-y-3 max-h-[70vh] overflow-y-auto">
                  {(tasksByStatus[mobileTaskView] || []).map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      hasRoute={hasRoute}
                    />
                  ))}
                  {(tasksByStatus[mobileTaskView] || []).length ===
                    0 && (
                    <div className="text-center py-8 text-zinc-400">
                      <div className="text-3xl mb-2">📭</div>
                      <p className="text-sm">
                        No{' '}
                        {mobileTaskView.replace('_', ' ')} tasks
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop View - 5 Column Kanban (termasuk Waiting Review) */}
              <div className="hidden lg:grid lg:grid-cols-5 gap-4 p-4">
                {TASK_STATUS_ORDER.map((colKey) => (
                  <div
                    key={colKey}
                    className="flex flex-col rounded-xl border border-zinc-200 bg-zinc-50/50 overflow-hidden"
                  >
                    <div className="px-3 py-2.5 border-b bg-white flex items-center justify-between sticky top-0 z-10">
                      <div className="font-semibold text-sm capitalize truncate">
                        {colKey.replace('_', ' ')}
                      </div>
                      <Badge tone={statusTone(colKey)}>
                        {tasksByStatus[colKey]?.length ?? 0}
                      </Badge>
                    </div>

                    <div className="flex-1 p-3 space-y-3 max-h-[600px] overflow-y-auto">
                      {(tasksByStatus[colKey] || []).map((t) => (
                        <TaskCard
                          key={t.id}
                          task={t}
                          hasRoute={hasRoute}
                          compact
                        />
                      ))}

                      {(tasksByStatus[colKey] || []).length === 0 && (
                        <div className="text-center py-8 text-zinc-400">
                          <div className="text-2xl mb-1">📭</div>
                          <p className="text-xs">No tasks</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </Layout>
  )
}

/* -------- Task Card Component -------- */
function TaskCard({ task, hasRoute, compact = false }) {
  const tree = task.tree || null
  const positionLabel = buildPositionLabelFromTree(tree)
  const mapsUrl = buildMapsUrlFromTree(tree)

  return (
    <div
      className={`rounded-lg border border-zinc-200 bg-white hover:shadow-md hover:border-emerald-200 transition-all duration-200 ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h4
          className={`font-semibold text-zinc-900 line-clamp-2 flex-1 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          {task.title}
        </h4>
        <Badge tone={priorityTone(task.priority)}>
          {task.priority || '-'}
        </Badge>
      </div>

      <div
        className={`text-zinc-600 space-y-1 ${
          compact ? 'text-xs' : 'text-xs'
        }`}
      >
        {task.tree_label && (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span>🌳</span>
              <span className="line-clamp-1">{task.tree_label}</span>
            </div>

            {(positionLabel || tree?.location_desc || mapsUrl) && (
              <div className="pl-5 text-xs text-zinc-500 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                {tree?.location_desc && (
                  <span className="line-clamp-1 font-medium text-zinc-700">
                    • {tree.location_desc}
                  </span>
                )}
                {positionLabel && (
                  <span className="line-clamp-1">
                    {positionLabel}
                  </span>
                )}
                {mapsUrl && (
                  <>
                    <span className="mx-0.5 text-zinc-400">•</span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline"
                    >
                      Buka di Maps
                      <span aria-hidden>↗</span>
                    </a>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <span>📅</span>
          <span>{task.due_date || '-'}</span>
        </div>
        <div className="flex items-start gap-1.5">
          <span className="mt-0.5">👤</span>
          <span className="line-clamp-1 flex-1">
            {Array.isArray(task.assignees_names) &&
            task.assignees_names.length > 0
              ? task.assignees_names.join(', ')
              : '-'}
          </span>
        </div>
      </div>

      {hasRoute('tasks.show') && (
        <div className="mt-3 pt-2 border-t border-zinc-100">
          <Link
            href={route('tasks.show', { task: task.id })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:gap-2 transition-all"
          >
            View Details <span>→</span>
          </Link>
        </div>
      )}
    </div>
  )
}

/* -------- Log Accordion Component -------- */
function LogAccordionRow({ group, hasRoute }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="bg-white hover:bg-zinc-50/50 transition-colors">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left px-3 md:px-4 py-3 flex items-center justify-between gap-2 md:gap-3"
      >
        <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-emerald-100 border border-emerald-200 grid place-items-center text-lg md:text-xl flex-shrink-0">
            🌳
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm md:text-base text-zinc-900 truncate">
              {group.treeLabel}
            </div>
            <div className="text-xs text-zinc-500 truncate">
              Last: {formatDateish(group.lastTime)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
          <Badge tone="violet">{group.items.length}</Badge>
          <span className="text-zinc-400 text-lg">
            {open ? '▴' : '▾'}
          </span>
        </div>
      </button>

      {open && (
        <div className="px-3 md:px-4 pb-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="overflow-x-auto rounded-lg border border-zinc-200 shadow-sm">
            <table className="min-w-full text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr className="text-left">
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    Time
                  </th>
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    Officer
                  </th>
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    Condition
                  </th>
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    Action
                  </th>
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    DBH
                  </th>
                  <th className="p-2 md:p-3 font-semibold text-zinc-700 whitespace-nowrap">
                    Height
                  </th>
                  <th className="p-2 md:p-3" />
                </tr>
              </thead>
              <tbody>
                {group.items.map((l, idx) => (
                  <tr
                    key={l.id}
                    className={`border-t border-zinc-100 hover:bg-emerald-50/30 transition-colors ${
                      idx % 2 === 0
                        ? 'bg-white'
                        : 'bg-zinc-50/30'
                    }`}
                  >
                    <td className="p-2 md:p-3 whitespace-nowrap text-zinc-700">
                      {formatDateish(l.checked_at)}
                    </td>
                    <td className="p-2 md:p-3 text-zinc-700">
                      {l.officer ?? '-'}
                    </td>
                    <td className="p-2 md:p-3 text-zinc-700">
                      {l.condition ?? '-'}
                    </td>
                    <td className="p-2 md:p-3 text-zinc-700">
                      {l.action ?? '-'}
                    </td>
                    <td className="p-2 md:p-3 text-zinc-700">
                      {l.dbh ?? '-'}
                    </td>
                    <td className="p-2 md:p-3 text-zinc-700">
                      {l.height ?? '-'}
                    </td>
                    <td className="p-2 md:p-3">
                      {hasRoute('trees.show') && (
                        <Link
                          href={route('trees.show', {
                            tree: l.tree_id,
                          })}
                          className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-medium hover:underline whitespace-nowrap"
                        >
                          View{' '}
                          <span className="hidden md:inline">
                            →
                          </span>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hasRoute('trees.show') && (
            <div className="mt-3 text-right">
              <Link
                href={route('trees.show', { tree: group.treeId })}
                className="inline-flex items-center gap-1.5 text-xs md:text-sm text-emerald-700 hover:text-emerald-800 font-semibold hover:gap-2 transition-all"
              >
                View full tree details <span>→</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
