// resources/js/Pages/Inspectors/Create.jsx
import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

export default function Create({
  available_roles = [],
  default_role = 'inspector',
}) {
  const { errors = {}, flash = {}, auth } = usePage().props
  const currentRole = auth?.user?.role

  // tentukan role awal dari props
  const initialRole =
    available_roles.find((r) => r.value === default_role)?.value ||
    available_roles[0]?.value ||
    'inspector'

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: initialRole,
  })
  const [pending, setPending] = useState(false)

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  const submit = (e) => {
    e.preventDefault()

    const payload = {
      name: (form.name || '').trim(),
      email: (form.email || '').trim(),
    }

    // role hanya dikirim kalau ada di available_roles
    if (available_roles.length > 0) {
      const allowedValues = available_roles.map((r) => r.value)
      if (allowedValues.includes(form.role)) {
        payload.role = form.role
      }
    }

    // simple guard di FE
    if (!payload.name || !payload.email) return

    setPending(true)
    router.post(route('inspectors.store'), payload, {
      preserveScroll: true,
      onFinish: () => setPending(false),
    })
  }

  const isSuperAdmin = String(currentRole || '').toLowerCase() === 'superadmin'
  const hasRoleOptions = available_roles.length > 1

  return (
    <Layout
      title={isSuperAdmin ? 'Invite Admin / Inspector' : 'Invite Inspector'}
    >
      <div className="max-w-3xl mx-auto">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">
              {isSuperAdmin ? 'Invite Admin / Inspector' : 'Invite Inspector'}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {isSuperAdmin
                ? 'Superadmin dapat mengundang Admin maupun Inspector.'
                : 'Admin hanya dapat mengundang Inspector.'}
            </p>
          </div>
          <Link
            href={route('inspectors.index')}
            className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
          >
            ← Back
          </Link>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 text-sm bg-emerald-50/70 text-emerald-900 border-b font-medium">
            {isSuperAdmin
              ? 'New Admin / Inspector Invitation'
              : 'New Inspector Invitation'}
          </div>

          {/* Flash messages */}
          {(flash.success || flash.error) && (
            <div className="px-5 pt-4">
              {flash.success && (
                <div className="mb-3 text-sm rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2">
                  {flash.success}
                </div>
              )}
              {flash.error && (
                <div className="mb-3 text-sm rounded-lg border border-rose-200 bg-rose-50 text-rose-800 px-3 py-2">
                  {flash.error}
                </div>
              )}
            </div>
          )}

          <form onSubmit={submit} className="p-5 grid gap-4">
            <p className="text-sm text-zinc-600 mb-1">
              Isi data akun. Sistem akan mengirim email berisi link & kode OTP.
              <br />
              <span className="text-xs text-zinc-500">
                Username akan dipilih sendiri oleh user saat aktivasi akun.
              </span>
            </p>

            {/* Role (radio untuk superadmin, badge untuk admin biasa) */}
            {available_roles.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-emerald-900">
                    Role <span className="text-rose-600">*</span>
                  </label>
                  {hasRoleOptions && (
                    <span className="text-xs text-zinc-500">
                      Pilih tipe akun yang akan diundang
                    </span>
                  )}
                </div>

                {hasRoleOptions ? (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {available_roles.map((r) => {
                      const checked = form.role === r.value
                      return (
                        <label
                          key={r.value}
                          className={[
                            'flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition',
                            checked
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                              : 'border-zinc-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/50',
                          ].join(' ')}
                        >
                          <input
                            type="radio"
                            name="role"
                            value={r.value}
                            checked={checked}
                            onChange={(e) => set('role', e.target.value)}
                            className="h-4 w-4 text-emerald-600 border-zinc-300 focus:ring-emerald-500"
                            required
                            aria-invalid={!!errors.role}
                          />
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {r.label || r.value}
                            </span>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-1 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                    {available_roles[0].label || available_roles[0].value}
                  </div>
                )}

                {errors.role && (
                  <p className="mt-1 text-sm text-rose-600">{errors.role}</p>
                )}
              </div>
            )}

            {/* Name */}
            <div>
              <label
                className="block text-sm font-medium text-emerald-900"
                htmlFor="name"
              >
                Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="name"
                type="text"
                maxLength={255}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${
                    errors.name
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                      : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'
                  }`}
                placeholder="e.g. Ibal Bojay"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                required
                aria-invalid={!!errors.name}
              />
              <div className="mt-1 text-xs text-zinc-500">
                {form.name.length}/255
              </div>
              {errors.name && (
                <p className="mt-1 text-sm text-rose-600">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  className="block text-sm font-medium text-emerald-900"
                  htmlFor="email"
                >
                  Email <span className="text-rose-600">*</span>
                </label>
                <div className="text-xs text-zinc-500">
                  {form.email.length}/255
                </div>
              </div>
              <input
                id="email"
                type="email"
                maxLength={255}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${
                    errors.email
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                      : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'
                  }`}
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                required
                aria-invalid={!!errors.email}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-rose-600">{errors.email}</p>
              )}
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center gap-2">
              <Link
                href={route('inspectors.index')}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={pending || !form.name.trim() || !form.email.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60 text-sm"
              >
                {pending && (
                  <span
                    className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"
                    aria-hidden
                  />
                )}
                {pending ? 'Sending...' : 'Send Invitation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}
