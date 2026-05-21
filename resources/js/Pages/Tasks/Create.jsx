// resources/js/Pages/Tasks/Create.jsx
import React, { useMemo, useState, useEffect } from 'react'
import { Link, router } from '@inertiajs/react'
import Select from 'react-select' // ✅ TAMBAHAN SAJA
import Layout from '../Layout'
import TagMultiSelect from '../../Components/TagMultiSelect'

export default function Create({ trees, inspectors }) {
  const [form, setForm] = useState({
    tree_id: '',
    type: '',
    title: '',
    priority: 'medium',
    status: 'open',

    // REACTIVE
    start_date: '',
    due_date: '',

    description: '',
    notes: '',
    assignee_ids: [],

    // SCHEDULED
    schedule_frequency: '',
    schedule_start_date: '',
    schedule_until: '',
  })

  const [pending, setPending] = useState(false)

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const isScheduled = form.type === 'scheduled'
  const isReactive  = form.type === 'reactive'

  /* ================= RESET FIELD ================= */
  useEffect(() => {
    if (isScheduled) {
      setForm(prev => ({
        ...prev,
        start_date: '',
        due_date: '',
      }))
    } else if (isReactive) {
      setForm(prev => ({
        ...prev,
        schedule_frequency: '',
        schedule_start_date: '',
        schedule_until: '',
      }))
    } else {
      setForm(prev => ({
        ...prev,
        start_date: '',
        due_date: '',
        schedule_frequency: '',
        schedule_start_date: '',
        schedule_until: '',
      }))
    }
  }, [form.type])

  /* ================= SUBMIT ================= */
  const submit = (e) => {
    e.preventDefault()
    if (submitDisabled || pending) return

    setPending(true)

    router.post(route('tasks.store'), form, {
      onFinish: () => setPending(false),
    })
  }

  /* ================= OPTIONS ================= */

  const assigneeOptions = useMemo(
    () =>
      inspectors.map(u => ({
        value: String(u.id),
        label: `${u.name} (${u.username})`,
      })),
    [inspectors]
  )

  // ✅ SELECT2 TREE OPTIONS (TAMBAHAN)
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

  /* ================= VALIDATION ================= */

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

  const submitDisabled =
    baseInvalid || scheduledInvalid || reactiveInvalid

  /* ================= UI ================= */

  return (
    <Layout title="Create Task">
      <div className="max-w-4xl mx-auto">

        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">
            Create Monitoring Task
          </h1>

          <Link
            href={route('tasks.index')}
            className="px-3 py-2 rounded-lg border"
          >
            ← Back
          </Link>
        </div>

        <div className="bg-white border rounded-xl shadow-sm p-5">
          <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">

            {/* Task Type */}
            <div className="sm:col-span-2">
              <label className="text-sm">Task Type *</label>

              <select
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.type}
                onChange={e => set('type', e.target.value)}
                required
                autoFocus
              >
                <option value="" disabled>Select type…</option>
                <option value="scheduled">Scheduled</option>
                <option value="reactive">Reactive</option>
              </select>
            </div>

            {/* Scheduled */}
            {isScheduled && (
              <>
                <div>
                  <label className="text-sm">Repeat *</label>
                  <select
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_frequency}
                    onChange={e => set('schedule_frequency', e.target.value)}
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
                    onChange={e => set('schedule_start_date', e.target.value)}
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-sm">Repeat Until</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.schedule_until}
                    onChange={e => set('schedule_until', e.target.value)}
                  />
                </div>
              </>
            )}

            {/* Title */}
            <div className="sm:col-span-2">
              <label className="text-sm">Title *</label>
              <input
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.title}
                onChange={e=>set('title', e.target.value)}
                required
              />
            </div>

            {/* ✅ TARGET TREE — SELECT2 (SAJA YANG DIUBAH) */}
            <div>
              <label className="text-sm">Target Tree *</label>

              <Select
                options={treeOptions}
                value={selectedTree}
                onChange={(opt)=>set('tree_id', opt?.value || '')}
                placeholder="Search tree..."
                isClearable
                className="mt-1"
                classNamePrefix="react-select"
              />
            </div>

            {/* Assignee */}
            <div>
              <label className="text-sm">Assign to *</label>
              <TagMultiSelect
                options={assigneeOptions}
                value={form.assignee_ids}
                onChange={(vals)=>set('assignee_ids', vals)}
              />
            </div>

            {/* Priority */}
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

            {/* Reactive */}
            {isReactive && (
              <>
                <div>
                  <label className="text-sm">Start Date</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.start_date}
                    onChange={e=>set('start_date', e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-sm">Deadline *</label>
                  <input
                    type="date"
                    className="mt-1 w-full border rounded-lg px-3 py-2"
                    value={form.due_date}
                    onChange={e=>set('due_date', e.target.value)}
                    required={isReactive}
                  />
                </div>
              </>
            )}

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="text-sm">Description *</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.description}
                onChange={e=>set('description', e.target.value)}
                required
              />
            </div>

            {/* Notes */}
            <div className="sm:col-span-2">
              <label className="text-sm">Notes</label>
              <textarea
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.notes}
                onChange={e=>set('notes', e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="sm:col-span-2 flex gap-2">
              <button
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg disabled:opacity-50"
                disabled={submitDisabled || pending}
              >
                {pending ? 'Creating…' : 'Create Task'}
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