// resources/js/Pages/Tasks/Edit.jsx
import React, { useMemo, useState, useEffect } from 'react'
import { Link, router } from '@inertiajs/react'
import Layout from '../Layout'
import TagMultiSelect from '../../Components/TagMultiSelect'

// fallback jika backend belum kirim id4
const id4Fallback = (id, id4) => {
  if (id4 && typeof id4 === 'string') return id4
  if (typeof id === 'number') return String(id).padStart(4, '0')
  const n = parseInt(id, 10)
  return Number.isFinite(n) ? String(n).padStart(4, '0') : '0000'
}

export default function Edit({ item, trees, inspectors }) {
  const [form, setForm] = useState({
    tree_id: item?.tree_id ?? '',
    type: item?.type ?? '',                      // kosong → "Select type…" muncul
    title: item?.title ?? '',
    priority: item?.priority ?? 'medium',
    status: item?.status ?? 'open',

    // REACTIVE
    start_date: item?.start_date ?? '',
    due_date: item?.due_date ?? '',

    description: item?.description ?? '',
    notes: item?.notes ?? '',

    // assignees -> array of string ids
    assignee_ids:
      (item?.assignee_ids ??
        item?.assignees?.map(a => String(a.user_id)) ??
        []).map(String),

    // SCHEDULED (parent)
    schedule_frequency: item?.schedule_frequency ?? '',
    schedule_start_date: item?.schedule_start_date ?? '',
    schedule_until: item?.schedule_until ?? '',
  })

  const [pending, setPending] = useState(false)
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const isScheduled = form.type === 'scheduled'
  const isReactive  = form.type === 'reactive'
  const code = id4Fallback(item?.id, item?.id4)

  // Samakan perilaku dengan Create: ketika ganti tipe, kosongkan field yang tidak dipakai
  useEffect(() => {
    if (isScheduled) {
      setForm(prev => ({ ...prev, start_date: '', due_date: '' }))
    } else if (isReactive) {
      setForm(prev => ({
        ...prev,
        schedule_frequency: '',
        schedule_start_date: '',
        schedule_until: '',
      }))
    } else {
      // jika user set kosong lagi
      setForm(prev => ({
        ...prev,
        start_date: '',
        due_date: '',
        schedule_frequency: '',
        schedule_start_date: '',
        schedule_until: '',
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.type])

  // ======= Client-side guard (UX) =======
  const baseInvalid =
    !form.type ||
    !form.tree_id ||
    !form.title?.trim() ||
    !form.description?.trim() ||
    (form.assignee_ids?.length ?? 0) < 1

  const scheduledInvalid =
    isScheduled && (!form.schedule_frequency || !form.schedule_start_date)

  const reactiveInvalid =
    isReactive && !form.due_date

  const submitDisabled = baseInvalid || scheduledInvalid || reactiveInvalid

  const submit = (e) => {
    e.preventDefault()
    if (submitDisabled || pending) return
    setPending(true)
    router.post(
      route('tasks.update', { task: item.id }),
      { _method: 'put', ...form },
      { onFinish: () => setPending(false) }
    )
  }

  const assigneeOptions = useMemo(
    () => inspectors.map(u => ({ value: String(u.id), label: `${u.name} (${u.username})` })),
    [inspectors]
  )

  return (
    <Layout title={`Edit Task ${code}: ${item?.title ?? ''}`}>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span
              className="shrink-0 font-mono text-xs px-1.5 py-0.5 rounded border bg-zinc-50 text-zinc-700"
              title={`Task ${code}`}
            >
              {code}
            </span>
            <h1 className="text-2xl font-semibold">Edit Task</h1>
          </div>
          <Link href={route('tasks.index')} className="px-3 py-2 rounded-lg border">← Back</Link>
        </div>

        <div className="bg-white border rounded-xl shadow-sm p-5">
          <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
            {/* Task Type */}
            <div className="sm:col-span-2">
              <label className="text-sm">Task Type *</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.type}
                onChange={e=>set('type', e.target.value)}
                required
                autoFocus
              >
                <option value="" disabled>Select type…</option>
                <option value="scheduled">Scheduled</option>
                <option value="reactive">Reactive</option>
              </select>
              <div className="text-xs text-gray-500 mt-1">
                Scheduled = periodic monitoring · Reactive = ad-hoc response
              </div>
            </div>

            {/* Khusus Scheduled (parent) */}
            {isScheduled && (
              <>
                <div>
                  <label className="text-sm">Repeat *</label>
                  <select
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_frequency}
                    onChange={e => set('schedule_frequency', e.target.value)}
                    required={isScheduled}
                  >
                    <option value="">Select frequency…</option>
                    <option value="daily">Harian</option>
                    <option value="weekly">Mingguan</option>
                    <option value="monthly">Bulanan</option>
                    <option value="quarterly">3 Bulan</option>
                    <option value="semiannual">6 Bulan</option>
                    <option value="yearly">1 Tahun</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm">Start Schedule Date *</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_start_date}
                    onChange={e => set('schedule_start_date', e.target.value)}
                    required={isScheduled}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-sm">Repeat Until (optional)</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_until}
                    onChange={e => set('schedule_until', e.target.value)}
                  />
                </div>
              </>
            )}

            {/* Umum */}
            <div className="sm:col-span-2">
              <label className="text-sm">Title *</label>
              <input
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.title}
                onChange={e=>set('title', e.target.value)}
                required
                placeholder={isScheduled ? 'Monthly Monitoring — Teak' : 'Reactive task title...'}
              />
            </div>

            <div>
              <label className="text-sm">Target Tree *</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.tree_id}
                onChange={e=>set('tree_id', e.target.value)}
                required
              >
                <option value="">Select tree</option>
                {trees.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.local_name || t.scientific_name || 'Tree'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm">Assign to *</label>
              <TagMultiSelect
                options={assigneeOptions}
                value={form.assignee_ids}
                onChange={(vals)=>set('assignee_ids', vals)}
                placeholder="Search & pick inspectors…"
              />
              {(form.assignee_ids?.length ?? 0) < 1 && (
                <div className="mt-1 text-xs text-rose-600">Minimal pilih 1 inspector.</div>
              )}
            </div>

            <div>
              <label className="text-sm">Priority *</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.priority}
                onChange={e=>set('priority', e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-sm">Status *</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.status}
                onChange={e=>set('status', e.target.value)}
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
                <option value="canceled">Canceled</option>
              </select>
            </div>

            {/* Start/Due hanya untuk Reactive */}
            {isReactive && (
              <>
                <div>
                  <label className="text-sm">Start</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.start_date || ''}
                    onChange={e=>set('start_date', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm">Deadline *</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.due_date || ''}
                    onChange={e=>set('due_date', e.target.value)}
                    required={isReactive}
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="text-sm">Description *</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.description}
                onChange={e=>set('description', e.target.value)}
                required
                placeholder="Check health condition, measure DBH & height…"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm">Notes (optional)</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.notes}
                onChange={e=>set('notes', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 flex gap-2">
              <button
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg disabled:opacity-50"
                disabled={submitDisabled || pending}
              >
                {pending ? 'Updating…' : 'Update'}
              </button>
              <Link href={route('tasks.index')} className="px-4 py-2 bg-gray-200 rounded-lg">
                Cancel
              </Link>
            </div>
          </form>

          <div className="mt-4 text-xs text-gray-500">
            ID task: <span className="font-mono">{code}</span> (hanya tampilan).
          </div>
        </div>
      </div>
    </Layout>
  )
}
