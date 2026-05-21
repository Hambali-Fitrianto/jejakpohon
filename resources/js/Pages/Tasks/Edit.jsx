// resources/js/Pages/Tasks/Edit.jsx
import React, { useMemo, useState, useEffect } from 'react'
import { Link, router } from '@inertiajs/react'
import Select from 'react-select'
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
    type: item?.type ?? '',
    title: item?.title ?? '',
    priority: item?.priority ?? 'medium',
    status: item?.status ?? 'open',

    // REACTIVE
    start_date: item?.start_date ?? '',
    due_date: item?.due_date ?? '',

    description: item?.description ?? '',
    notes: item?.notes ?? '',

    assignee_ids:
      (item?.assignee_ids ??
        item?.assignees?.map(a => String(a.user_id)) ??
        []).map(String),

    // SCHEDULED
    schedule_frequency: item?.schedule_frequency ?? '',
    schedule_start_date: item?.schedule_start_date ?? '',
    schedule_until: item?.schedule_until ?? '',
  })

  const [pending, setPending] = useState(false)
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const isScheduled = form.type === 'scheduled'
  const isReactive  = form.type === 'reactive'
  const code = id4Fallback(item?.id, item?.id4)

  /* RESET FIELD SAAT TYPE BERUBAH */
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
    }
  }, [form.type])

  /* OPTIONS */
  const assigneeOptions = useMemo(
    () => inspectors.map(u => ({
      value: String(u.id),
      label: `${u.name} (${u.username})`,
    })),
    [inspectors]
  )

  const treeOptions = useMemo(
    () =>
      trees.map(t => ({
        value: String(t.id),
        label: `${t.code} — ${t.local_name || t.scientific_name || 'Tree'}`,
      })),
    [trees]
  )

  const selectedTree =
    treeOptions.find(opt => opt.value === String(form.tree_id)) || null

  /* VALIDATION */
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

  return (
    <Layout title={`Edit Task ${code}: ${item?.title ?? ''}`}>
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-1.5 py-0.5 rounded border bg-zinc-50">
              {code}
            </span>
            <h1 className="text-2xl font-semibold">Edit Task</h1>
          </div>

          <Link href={route('tasks.index')} className="px-3 py-2 rounded-lg border">
            ← Back
          </Link>
        </div>

        <div className="bg-white border rounded-xl shadow-sm p-5">
          <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">

            {/* TYPE */}
            <div className="sm:col-span-2">
              <label className="text-sm">Task Type *</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.type}
                onChange={e=>set('type', e.target.value)}
                required
              >
                <option value="" disabled>Select type…</option>
                <option value="scheduled">Scheduled</option>
                <option value="reactive">Reactive</option>
              </select>
            </div>

            {/* SCHEDULED */}
            {isScheduled && (
              <>
                <div>
                  <label className="text-sm">Repeat *</label>
                  <select
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_frequency}
                    onChange={e=>set('schedule_frequency', e.target.value)}
                    required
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
                    onChange={e=>set('schedule_start_date', e.target.value)}
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-sm">Repeat Until</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_until}
                    onChange={e=>set('schedule_until', e.target.value)}
                  />
                </div>
              </>
            )}

            {/* TITLE */}
            <div className="sm:col-span-2">
              <label className="text-sm">Title *</label>
              <input
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.title}
                onChange={e=>set('title', e.target.value)}
                required
              />
            </div>

            {/* ✅ TARGET TREE (SELECT2) */}
            <div>
              <label className="text-sm">Target Tree *</label>
              <Select
                options={treeOptions}
                value={selectedTree}
                onChange={(opt)=>set('tree_id', opt?.value || '')}
                placeholder="Search tree..."
                isClearable
                className="mt-1"
              />
            </div>

            {/* ASSIGNEE */}
            <div>
              <label className="text-sm">Assign to *</label>
              <TagMultiSelect
                options={assigneeOptions}
                value={form.assignee_ids}
                onChange={(vals)=>set('assignee_ids', vals)}
              />
            </div>

            {/* PRIORITY */}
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

            {/* STATUS */}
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

            {/* ✅ REACTIVE — TIDAK DIHILANGKAN */}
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

            {/* DESCRIPTION */}
            <div className="sm:col-span-2">
              <label className="text-sm">Description *</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.description}
                onChange={e=>set('description', e.target.value)}
                required
              />
            </div>

            {/* NOTES */}
            <div className="sm:col-span-2">
              <label className="text-sm">Notes</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.notes}
                onChange={e=>set('notes', e.target.value)}
              />
            </div>

            {/* ACTION */}
            <div className="sm:col-span-2 flex gap-2">
              <button
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg"
                disabled={submitDisabled || pending}
              >
                {pending ? 'Updating…' : 'Update'}
              </button>

              <Link href={route('tasks.index')} className="px-4 py-2 bg-gray-200 rounded-lg">
                Cancel
              </Link>
            </div>

          </form>
        </div>
      </div>
    </Layout>
  )
}