// resources/js/Pages/Tasks/Create.jsx
import React, { useMemo, useState, useEffect } from 'react'
import { Link, router } from '@inertiajs/react'
import Layout from '../Layout'
import TagMultiSelect from '../../Components/TagMultiSelect'

export default function Create({ trees, inspectors }) {
  const [form, setForm] = useState({
    tree_id: '',
    type: '',                 // kosong dulu supaya "Select type…" tampil
    title: '',
    priority: 'medium',
    status: 'open',

    // khusus REACTIVE
    start_date: '',
    due_date: '',

    description: '',
    notes: '',
    assignee_ids: [],

    // khusus SCHEDULED (parent)
    schedule_frequency: '',    // daily | weekly | monthly | quarterly | semiannual | yearly
    schedule_start_date: '',   // tanggal mulai jadwal
    schedule_until: '',        // opsional berhenti
  })

  const [pending, setPending] = useState(false)

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const isScheduled = form.type === 'scheduled'
  const isReactive  = form.type === 'reactive'

  // Saat tipe berubah, kosongkan field yang tidak relevan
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
      // kalau user set type ke kosong (default)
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

  // ======= Submit =======
  const submit = (e) => {
    e.preventDefault()
    if (submitDisabled || pending) return
    setPending(true)
    router.post(route('tasks.store'), form, {
      onFinish: () => setPending(false),
    })
  }

  const assigneeOptions = useMemo(
    () => inspectors.map(u => ({ value: String(u.id), label: `${u.name} (${u.username})` })),
    [inspectors]
  )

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

  return (
    <Layout title="Create Task">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Create Monitoring Task</h1>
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
                onChange={e => set('type', e.target.value)}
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

            {/* Fields khusus Scheduled (parent) */}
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

            {/* Title */}
            <div className="sm:col-span-2">
              <label className="text-sm">Title *</label>
              <input
                className="mt-1 w-full border rounded-lg px-3 py-2"
                value={form.title}
                onChange={e=>set('title', e.target.value)}
                required
                placeholder={
                  isScheduled ? 'Monthly Monitoring — Teak' : 'Reactive task title...'
                }
              />
            </div>

            {/* Target Tree */}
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

            {/* Assignees */}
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

            {/* Start/Due khusus Reactive */}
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
                placeholder="Check health condition, measure DBH & height…"
              />
            </div>

            {/* Notes */}
            <div className="sm:col-span-2">
              <label className="text-sm">Notes (optional)</label>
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

          {/* Hint kecil untuk ID 4 digit */}
          <div className="mt-4 text-xs text-gray-500">
            Catatan: ID task akan otomatis dibuat dan ditampilkan sebagai 4 digit (mis. <span className="font-mono">0001</span>) setelah task berhasil dibuat.
          </div>
        </div>
      </div>
    </Layout>
  )
}
