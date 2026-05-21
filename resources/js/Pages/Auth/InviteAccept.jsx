import React, { useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";

/* === ICONS === */
function Eye({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path strokeWidth="2" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" strokeWidth="2" />
    </svg>
  );
}

function EyeOff({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        strokeWidth="2"
        d="M3 3l18 18M10.6 10.6A3 3 0 0115 12m6.9 0S18.5 5 12 5a9.9 9.9 0 00-5.2 1.4M4.1 7.1A10 10 0 002 12s3.5 7 10 7a9.9 9.9 0 005.2-1.4"
      />
    </svg>
  );
}

export default function InviteAccept() {
  const {
    token,
    invalid,
    invalidReason,
    name,
    email,
    expires_at,
    errors = {},
    flash = {},
    role_label,
  } = usePage().props;

  const rawRole = (role_label || "").trim();
  const roleLabel = rawRole || "";

  const headingText = roleLabel
    ? `Aktivasi Akun ${roleLabel}`
    : "Aktivasi Akun Jejak Pohon";

  const descriptionRoleText = roleLabel
    ? `akun ${roleLabel} Anda`
    : "akun Jejak Pohon Anda";

  const [otp, setOtp] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (invalid) return;

    setLoading(true);

    router.post(
      `/invite/${token}`,
      {
        otp,
        username,
        password,
        password_confirmation: password2,
      },
      {
        onFinish: () => setLoading(false),
      }
    );
  };

  const handleUsernameChange = (e) => {
    const raw = e.target.value;
    const cleaned = raw
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_-]/g, "");
    setUsername(cleaned);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-emerald-50 px-4">
      <Head title="Aktivasi Akun — Jejak Pohon" />

      <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-6 border border-emerald-100">
        <h1 className="text-xl font-semibold text-center text-emerald-700 mb-4">
          {headingText}
        </h1>

        {invalid ? (
          <div className="p-4 text-center bg-red-50 border border-red-200 text-red-700 rounded-lg">
            <p className="font-medium">{invalidReason}</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-emerald-900 mb-4">
              Hai <b>{name}</b>, silakan masukkan{" "}
              <b>OTP, Username, dan Password baru</b> untuk mengaktifkan{" "}
              {descriptionRoleText}.
            </p>

            <form onSubmit={submit} className="space-y-4">
              {/* OTP */}
              <div>
                <label className="text-sm text-emerald-900 block mb-1">
                  Kode OTP
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                  className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  inputMode="numeric"
                />
                {errors.otp && (
                  <p className="text-red-600 text-xs mt-1">{errors.otp}</p>
                )}
              </div>

              {/* USERNAME */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-emerald-900 block mb-1">
                    Username
                  </label>
                  <span className="text-xs text-zinc-500">
                    lowercase, tanpa spasi (alpha_dash)
                  </span>
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={handleUsernameChange}
                  maxLength={50}
                  className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  placeholder="contoh: ibal_bojay"
                />
                {errors.username && (
                  <p className="text-red-600 text-xs mt-1">
                    {errors.username}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="text-sm text-emerald-900 block mb-1">
                  Password Baru
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border rounded-lg px-3 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    placeholder="Minimal 6 karakter"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                    aria-label={
                      showPwd ? "Sembunyikan password" : "Tampilkan password"
                    }
                  >
                    {showPwd ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-600 text-xs mt-1">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Konfirmasi Password */}
              <div>
                <label className="text-sm text-emerald-900 block mb-1">
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd2 ? "text" : "password"}
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    className="w-full border rounded-lg px-3 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    placeholder="Ulangi password baru"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd2((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-700/80 hover:text-emerald-900 p-1 rounded"
                    aria-label={
                      showPwd2
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                  >
                    {showPwd2 ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 font-semibold shadow disabled:opacity-60 transition"
              >
                {loading ? "Memproses..." : "Aktifkan Akun"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
