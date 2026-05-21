// resources/js/Pages/Auth/Login.jsx
import React, { useState, useEffect } from 'react'
import { Head, router, Link, usePage } from '@inertiajs/react'

// === ICONS ===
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
      <path strokeWidth="2" d="M3 3l18 18M10.6 10.6A3 3 0 0115 12m6.9 0S18.5 5 12 5a9.9 9.9 0 00-5.2 1.4M4.1 7.1A10 10 0 002 12s3.5 7 10 7a9.9 9.9 0 005.2-1.4" />
    </svg>
  )
}

export default function Login() {
  const { auth, flash = {}, errors = {} } = usePage().props

  // mode: "password" | "invite"
  const [mode, setMode] = useState('password')

  // === login biasa ===
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)

  // === aktivasi via invitation code ===
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteUsername, setInviteUsername] = useState('')
  const [inviteOtp, setInviteOtp] = useState('')
  const [invitePwd, setInvitePwd] = useState('')
  const [invitePwd2, setInvitePwd2] = useState('')
  const [showInvitePwd, setShowInvitePwd] = useState(false)
  const [showInvitePwd2, setShowInvitePwd2] = useState(false)
  const [loadingInvite, setLoadingInvite] = useState(false)

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  // ---- submit login password ----
  const submitPassword = (e) => {
    e.preventDefault()
    const u = username.trim()
    if (!u || !password) return

    setLoading(true)

    router.post(
      route('login.post'),
      { email: u, username: u, password },
      {
        preserveScroll: true,
        onFinish: () => setLoading(false),
      }
    )
  }

  // ---- submit aktivasi via invitation code ----
  const submitInvite = (e) => {
    e.preventDefault()

    const email = inviteEmail.trim()
    const uname = inviteUsername.trim()
    if (!email || !uname || !inviteOtp || !invitePwd || !invitePwd2) return

    setLoadingInvite(true)

    router.post(
      route('login.invite'),
      {
        email,
        username: uname,
        otp: inviteOtp,
        password: invitePwd,
        password_confirmation: invitePwd2,
      },
      {
        preserveScroll: true,
        onFinish: () => setLoadingInvite(false),
      }
    )
  }

  const handleKeyPressPassword = (e) => {
    if (e.key === 'Enter') submitPassword(e)
  }

  const handleKeyPressInvite = (e) => {
    if (e.key === 'Enter') submitInvite(e)
  }

  const handleInviteUsernameChange = (e) => {
    const raw = e.target.value
    const cleaned = raw
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_-]/g, '')
    setInviteUsername(cleaned)
  }

  const passwordModeError =
    flash?.error || errors?.email || errors?.password

  const inviteModeError =
    errors?.otp || errors?.password || errors?.email || errors?.username || flash?.invite_error

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-emerald-100">
      <Head title="Login — Jejak Pohon">
        <link rel="icon" href="/img/logo.png" type="image/png" />
        <meta property="og:title" content="Jejak Pohon — Login" />
        <meta property="og:image" content="/img/logo.png" />
      </Head>

      {/* background dekoratif */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-[420px] opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(600px 220px at 70% 10%, rgba(16,185,129,.28), transparent 70%), radial-gradient(420px 180px at 10% 0%, rgba(59,130,246,.22), transparent 70%), radial-gradient(500px 220px at 40% 0%, rgba(234,179,8,.20), transparent 70%)',
        }}
      />

      <div className="grid place-items-center min-h-screen px-3">
        <div
          className={`w-full max-w-md transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
        >
          {/* logo */}
          <div className="text-center mb-6">
            <img
              src="/img/logo.png"
              alt="Jejak Pohon"
              width={192}
              height={192}
              className="mx-auto w-32 h-32 sm:w-40 sm:h-40 object-contain select-none"
              loading="eager"
              decoding="async"
              draggable="false"
            />
          </div>

          {/* card */}
          <div className="rounded-2xl bg-white/90 backdrop-blur border border-emerald-100 shadow-xl overflow-hidden">
            {/* tab header */}
            <div className="px-6 pt-3 pb-2 bg-emerald-50/70 border-b">
              <div className="flex rounded-xl bg-white/60 border border-emerald-100 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setMode('password')}
                  className={`flex-1 py-1.5 rounded-lg transition ${
                    mode === 'password'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => setMode('invite')}
                  className={`flex-1 py-1.5 rounded-lg transition ${
                    mode === 'invite'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  Invitation Code
                </button>
              </div>
            </div>

            <div className="p-6">
              {mode === 'password' ? (
                <>
                  <p className="text-sm text-emerald-800/70">
                    Masukkan username &amp; password Anda untuk mengakses sistem.
                  </p>

                  {passwordModeError && (
                    <div
                      className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700 text-sm"
                      role="alert"
                      aria-live="polite"
                    >
                      {flash?.error ?? errors?.email ?? errors?.password}
                    </div>
                  )}

                  <form className="mt-5 space-y-4" onSubmit={submitPassword} noValidate>
                    {/* username */}
                    <div>
                      <label htmlFor="username" className="text-sm text-emerald-900">
                        Username
                      </label>
                      <div className="mt-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none" aria-hidden>
                          👤
                        </span>
                        <input
                          id="username"
                          className="w-full border rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          onKeyDown={handleKeyPressPassword}
                          placeholder="Masukkan username"
                          required
                          autoComplete="username"
                          autoFocus
                        />
                      </div>
                    </div>

                    {/* password */}
                    <div>
                      <label htmlFor="password" className="text-sm text-emerald-900">
                        Password
                      </label>
                      <div className="mt-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none" aria-hidden>
                          🔒
                        </span>
                        <input
                          id="password"
                          className="w-full border rounded-lg pl-9 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type={showPwd ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onKeyDown={handleKeyPressPassword}
                          placeholder="Masukkan password"
                          required
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd((s) => !s)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                          aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showPwd ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        href={route('landing')}
                        className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition"
                      >
                        ← Kembali
                      </Link>
                      <button
                        type="submit"
                        disabled={loading || !username.trim() || !password}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold shadow hover:bg-emerald-700 disabled:opacity-60 transition"
                      >
                        {loading && (
                          <span
                            className="inline-block h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Login
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <p className="text-sm text-emerald-800/70">
                    <span className="font-semibold">New user?</span>{' '}
                    Masukkan <b>Email</b>, <b>Username</b> dan <b>6-digit Invitation Code</b> dari email undangan.
                    Anda akan membuat password baru di sini.
                  </p>

                  {inviteModeError && (
                    <div
                      className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700 text-sm"
                      role="alert"
                      aria-live="polite"
                    >
                      {errors?.otp ?? errors?.password ?? errors?.email ?? errors?.username ?? flash?.invite_error}
                    </div>
                  )}

                  <form className="mt-5 space-y-4" onSubmit={submitInvite} noValidate>
                    {/* Email */}
                    <div>
                      <label htmlFor="invite_email" className="text-sm text-emerald-900">
                        Email Address
                      </label>
                      <div className="mt-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none" aria-hidden>
                          ✉️
                        </span>
                        <input
                          id="invite_email"
                          className="w-full border rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          onKeyDown={handleKeyPressInvite}
                          placeholder="name@gmail.com"
                          required
                          autoComplete="email"
                        />
                      </div>
                    </div>

                    {/* Username */}
                    <div>
                      <label htmlFor="invite_username" className="text-sm text-emerald-900">
                        Username
                      </label>
                      <div className="mt-1">
                        <input
                          id="invite_username"
                          className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type="text"
                          value={inviteUsername}
                          onChange={handleInviteUsernameChange}
                          onKeyDown={handleKeyPressInvite}
                          placeholder="lowercase, tanpa spasi (alpha_dash)"
                          maxLength={50}
                          required
                        />
                      </div>
                    </div>

                    {/* OTP */}
                    <div>
                      <label htmlFor="invite_otp" className="text-sm text-emerald-900">
                        Invitation Code (OTP)
                      </label>
                      <div className="mt-1">
                        <input
                          id="invite_otp"
                          className="w-full border rounded-lg px-3 py-2 text-center tracking-[0.3em] focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={inviteOtp}
                          onChange={(e) => setInviteOtp(e.target.value.replace(/\D/g, ''))}
                          onKeyDown={handleKeyPressInvite}
                          placeholder="••••••"
                          required
                        />
                      </div>
                    </div>

                    {/* Password baru */}
                    <div>
                      <label htmlFor="invite_password" className="text-sm text-emerald-900">
                        Password Baru
                      </label>
                      <div className="mt-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none" aria-hidden>
                          🔒
                        </span>
                        <input
                          id="invite_password"
                          className="w-full border rounded-lg pl-9 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type={showInvitePwd ? 'text' : 'password'}
                          value={invitePwd}
                          onChange={(e) => setInvitePwd(e.target.value)}
                          onKeyDown={handleKeyPressInvite}
                          placeholder="Minimal 6 karakter"
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInvitePwd((s) => !s)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                          aria-label={showInvitePwd ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showInvitePwd ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    {/* konfirmasi password */}
                    <div>
                      <label htmlFor="invite_password_confirmation" className="text-sm text-emerald-900">
                        Konfirmasi Password
                      </label>
                      <div className="mt-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none" aria-hidden>
                          🔒
                        </span>
                        <input
                          id="invite_password_confirmation"
                          className="w-full border rounded-lg pl-9 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          type={showInvitePwd2 ? 'text' : 'password'}
                          value={invitePwd2}
                          onChange={(e) => setInvitePwd2(e.target.value)}
                          onKeyDown={handleKeyPressInvite}
                          placeholder="Ulangi password baru"
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInvitePwd2((s) => !s)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                          aria-label={showInvitePwd2 ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showInvitePwd2 ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        href={route('landing')}
                        className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition"
                      >
                        ← Kembali
                      </Link>
                      <button
                        type="submit"
                        disabled={
                          loadingInvite ||
                          !inviteEmail.trim() ||
                          !inviteUsername.trim() ||
                          !inviteOtp ||
                          !invitePwd ||
                          !invitePwd2
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold shadow hover:bg-emerald-700 disabled:opacity-60 transition"
                      >
                        {loadingInvite && (
                          <span
                            className="inline-block h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Aktifkan & Login
                      </button>
                    </div>
                  </form>
                </>
              )}

              {auth?.user && (
                <div className="mt-4 text-center">
                  <Link href={route('dashboard')} className="text-sm text-emerald-700 hover:underline">
                    Sudah login? Ke Dashboard →
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="text-center text-emerald-800/60 text-xs mt-4">
            © {new Date().getFullYear()} PT. Kayu Mebel Indonesia (KMI) • Kebun Digital
          </div>
        </div>
      </div>
    </div>
  )
}
