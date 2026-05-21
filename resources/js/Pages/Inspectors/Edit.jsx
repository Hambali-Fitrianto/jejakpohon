import React, { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import Layout from '../Layout'

function Eye({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden="true">
      <path strokeWidth="2" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" strokeWidth="2" />
    </svg>
  )
}

function EyeOff({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden="true">
      <path
        strokeWidth="2"
        d="M3 3l18 18M10.6 10.6A3 3 0 0115 12m6.9 0S18.5 5 12 5a9.9 9.9 0 00-5.2 1.4M4.1 7.1A10 10 0 002 12s3.5 7 10 7a9.9 9.9 0 005.2-1.4"
      />
    </svg>
  )
}

export default function Edit({
  item,
  available_roles = [],        // dari controller (opsional)
  default_role = 'inspector',  // fallback kalau item.role kosong
  can_delete = true,           // cegah hapus diri sendiri / superadmin
}) {
  const { errors = {}, auth } = usePage().props
  const currentRole = auth?.user?.role

  // role awal: pakai role user ini kalau ada di available_roles
  const allowedValues = available_roles.map(r => r.value)
  const initialRoleRaw = item?.role || default_role
  const initialRole = allowedValues.includes(initialRoleRaw)
    ? initialRoleRaw
    : (allowedValues[0] || 'inspector')

  const [form, setForm] = useState({
    name: item?.name ?? '',
    username: item?.username ?? '',
    email: item?.email ?? '',
    password: '',      // optional
    role: initialRole, // ikut diedit
  })
  const [pending, setPending] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const submit = (e) => {
    e.preventDefault()

    const payload = {
      name: (form.name || '').trim(),
      username: (form.username || '').trim(),
      email: (form.email || '').trim(),
      password: form.password || null, // nullable (kalau kosong tidak diubah)
    }

    // Role ikut dikirim hanya kalau ada di daftar allowed
    if (allowedValues.length > 0 && allowedValues.includes(form.role)) {
      payload.role = form.role
    }

    if (!payload.name || !payload.username || !payload.email) return

    setPending(true)
    router.put(route('inspectors.update', { user: item.id }), payload, {
      preserveScroll: true,
      onFinish: () => setPending(false),
    })
  }

  // Hapus (opsional) — SweetAlert2
  const del = async () => {
    if (!can_delete) return

    try {
      const Swal = (await import('sweetalert2')).default

      const res = await Swal.fire({
        title: 'Hapus akun ini?',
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
      if (confirm('Hapus akun ini?')) {
        router.delete(route('inspectors.destroy', { user: item.id }))
      }
    }
  }

  const isSuperAdmin = String(currentRole || '').toLowerCase() === 'superadmin'
  const hasRoleOptions = available_roles.length > 1

  return (
    <Layout title="Edit User">
      <div className="max-w-3xl mx-auto">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold">
              {isSuperAdmin ? 'Edit Admin / Inspector' : 'Edit Inspector'}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {isSuperAdmin
                ? 'Superadmin dapat mengubah role user ini (Admin / Inspector).'
                : 'Admin hanya dapat mengelola akun Inspector.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={route('inspectors.index')}
              className="px-3 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
            >
              ← Back
            </Link>
            {can_delete && (
              <button
                onClick={del}
                type="button"
                className="px-3 py-2 rounded-lg border text-rose-600 hover:bg-rose-50 text-sm"
              >
                Hapus
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 text-sm bg-emerald-50/70 text-emerald-900 border-b font-medium">
            Update User
          </div>

          <form onSubmit={submit} className="p-5 grid gap-4">
            {/* Role (radio / badge, sama konsep dengan Create.jsx) */}
            {available_roles.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-emerald-900">
                    Role <span className="text-rose-600">*</span>
                  </label>
                  {hasRoleOptions && (
                    <span className="text-xs text-zinc-500">
                      Pilih role untuk akun ini
                    </span>
                  )}
                </div>

                {hasRoleOptions ? (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {available_roles.map(r => {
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
              <label className="block text-sm font-medium text-emerald-900" htmlFor="name">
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
              <div className="mt-1 text-xs text-zinc-500">{form.name.length}/255</div>
              {errors.name && <p className="mt-1 text-sm text-rose-600">{errors.name}</p>}
            </div>

            {/* Username */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-emerald-900" htmlFor="username">
                  Username <span className="text-rose-600">*</span>
                </label>
                <div className="text-xs text-zinc-500">{form.username.length}/50</div>
              </div>
              <input
                id="username"
                type="text"
                maxLength={50}
                className={`mt-1 w-full border-2 rounded-lg px-3 py-2 text-sm outline-none transition
                  ${
                    errors.username
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                      : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'
                  }`}
                placeholder="lowercase, tanpa spasi (alpha_dash)"
                value={form.username}
                onChange={(e) => {
                  const raw = e.target.value
                  const cleaned = raw
                    .toLowerCase()
                    .replace(/\s+/g, '_')
                    .replace(/[^a-z0-9_-]/g, '')
                  set('username', cleaned)
                }}
                required
                aria-invalid={!!errors.username}
              />
              {errors.username && <p className="mt-1 text-sm text-rose-600">{errors.username}</p>}
            </div>

            {/* Email (required) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-emerald-900" htmlFor="email">
                  Email <span className="text-rose-600">*</span>
                </label>
                <div className="text-xs text-zinc-500">{form.email.length}/255</div>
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
              {errors.email && <p className="mt-1 text-sm text-rose-600">{errors.email}</p>}
            </div>

            {/* New Password (optional) */}
            <div>
              <label className="block text-sm font-medium text-emerald-900" htmlFor="password">
                New Password (optional)
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  className={`w-full border-2 rounded-lg pl-3 pr-10 py-2 text-sm outline-none transition
                    ${
                      errors.password
                        ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                        : 'border-zinc-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200'
                    }`}
                  placeholder="biarkan kosong jika tidak diubah"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                  aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPwd ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-sm text-rose-600">{errors.password}</p>}
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center gap-2">
              <Link
                href={route('inspectors.index')}
                className="px-4 py-2 rounded-lg border bg-white hover:bg-zinc-50 text-sm"
              >
                Back
              </Link>
              <button
                type="submit"
                disabled={
                  pending ||
                  !form.name.trim() ||
                  !form.username.trim() ||
                  !form.email.trim()
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60 text-sm"
              >
                {pending && (
                  <span
                    className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"
                    aria-hidden
                  />
                )}
                Update
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}
