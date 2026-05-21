import React, { useMemo, useRef } from 'react'
import { Head } from '@inertiajs/react'

const LEAF_COUNT = 40
const SHOW_STATS = false // toggle kalau mau tampilkan angka dummy

const rand = (min, max) => Math.random() * (max - min) + min
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

export default function Landing() {
  const aboutRef = useRef(null)

  const leaves = useMemo(() => {
    const shapes = ['oval', 'round', 'pointy']
    return Array.from({ length: LEAF_COUNT }).map((_, i) => ({
      id: i,
      left: rand(0, 100),
      size: rand(10, 26),
      delay: rand(-12, 0),
      fall: rand(12, 24),
      sway: rand(3, 7),
      rotate: rand(3, 10),
      opacity: rand(0.45, 0.95),
      hue: rand(88, 140),
      shape: pick(shapes),
      tilt: rand(-20, 20),
      blur: pick([0, 0, 0, 1, 2]),
    }))
  }, [])

  const goAbout = (e) => {
    e.preventDefault()
    aboutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-emerald-100 via-emerald-200 to-emerald-300 scroll-smooth">
      <Head title="Selamat Datang — Jejak Pohon">
        {/* favicon & social preview pakai PNG transparan */}
        <link rel="icon" href="/img/logo.png" type="image/png" />
        <meta property="og:title" content="Jejak Pohon" />
        <meta property="og:image" content="/img/logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      {/* gradient atas */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-48 h-[420px] blur-3xl opacity-60"
        style={{
          background:
            'radial-gradient(600px 220px at 70% 10%, rgba(16,185,129,.28), transparent 70%), radial-gradient(420px 180px at 10% 0%, rgba(59,130,246,.22), transparent 70%), radial-gradient(500px 220px at 40% 0%, rgba(234,179,8,.20), transparent 70%)',
        }}
      />

      {/* animasi daun (respect reduced motion) */}
      <style>{`
        @media (prefers-reduced-motion: reduce) { .leaf,.sway,.spin { animation: none !important; } }
        @keyframes fall { 0%{transform:translate3d(0,-110vh,0) rotate(0);opacity:0}10%{opacity:var(--op)}100%{transform:translate3d(0,110vh,0) rotate(360deg);opacity:var(--op)} }
        @keyframes sway { 0%{transform:translateX(-18px)}50%{transform:translateX(18px)}100%{transform:translateX(-18px)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        .leaf{position:absolute;top:-10vh;will-change:transform,opacity,filter;animation:fall linear infinite}
        .leaf .sway{animation:sway ease-in-out infinite}
        .leaf .spin{animation:spin linear infinite}
      `}</style>

      {leaves.map(l => (
        <div
          key={l.id}
          className="leaf"
          style={{
            left: `${l.left}vw`,
            animationDuration: `${l.fall}s`,
            animationDelay: `${l.delay}s`,
            filter: l.blur ? `blur(${l.blur}px)` : 'none',
            '--op': l.opacity,
          }}
          aria-hidden
        >
          <div className="sway" style={{ animationDuration: `${l.sway}s` }}>
            <div className="spin" style={{ animationDuration: `${l.rotate}s` }}>
              <span
                className="inline-block shadow"
                style={{
                  width: l.size,
                  height: l.size * 0.62,
                  display: 'inline-block',
                  borderRadius:
                    l.shape === 'round'
                      ? '999px'
                      : l.shape === 'oval'
                      ? '999px 999px 999px 999px / 70% 70% 40% 40%'
                      : '60% 40% 60% 40% / 60% 60% 40% 40%',
                  background: `linear-gradient(135deg, hsl(${l.hue} 55% 55%), hsl(${l.hue} 65% 40%))`,
                  transform: `rotate(${l.tilt}deg)`,
                  boxShadow: '0 2px 6px rgba(0,0,0,.15)',
                }}
              />
            </div>
          </div>
        </div>
      ))}

      {/* topbar */}
      <header className="relative z-20">
        <div className="max-w-7xl mx-auto px-6 pt-6 flex items-center justify-start">
          <div className="flex items-center gap-4 text-emerald-800">
            {/* LOGO tanpa bulatan, PNG transparan */}
            <img
              src="/img/logo.png"
              alt="Logo KMI — Jejak Pohon"
              width={80}
              height={80}
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
              loading="eager"
              decoding="async"
              draggable="false"
            />
            {/* <div className="font-semibold text-lg sm:text-xl">Jejak Pohon</div> */}
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative z-10">
        <div className="max-w-7xl mx-auto px-6 pt-14 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100/70 text-emerald-700 text-sm">
            🌱 Kebun Digital <span className="text-emerald-500">•</span> RFID Pohon Monitoring
          </div>

          <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold tracking-tight text-emerald-900">
            Rawat Hutan, <span className="text-emerald-700">Lihat Tumbuhnya</span>
          </h1>
          <p className="mt-4 text-lg sm:text-xl text-emerald-900/80 max-w-3xl mx-auto">
            Dari benih hingga rimbun—catat pertumbuhan, kondisi, dan perawatan pohon. Satu kebun, satu data, <span className="font-semibold">seribu cerita</span>.
          </p>

          <div className="mt-8 flex items-center justify-center gap-3">
            {/* Satu tombol login saja */}
            <a
              href={route('login')}
              className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold shadow hover:bg-emerald-700 transition"
            >
              Masuk ke Kebun
            </a>
            <a
              href="#about"
              onClick={goAbout}
              className="px-6 py-3 rounded-xl bg-emerald-50/80 backdrop-blur border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100 transition"
            >
              Tentang Kebun
            </a>
          </div>

          {SHOW_STATS && (
            <div className="mt-10 grid grid-cols-3 max-w-2xl mx-auto text-emerald-900">
              {[{ n:'10k+', t:'Pohon terdata' },{ n:'150+', t:'Spesies' },{ n:'99.9%', t:'Akurasi tag' }].map((s,i)=>(
                <div key={i} className="py-3">
                  <div className="text-2xl font-bold">{s.n}</div>
                  <div className="text-sm text-emerald-900/70">{s.t}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* about */}
      <section id="about" ref={aboutRef} className="relative z-10">
        <div className="max-w-7xl mx-auto px-6 pb-24">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Apa itu?',
                desc: 'Aplikasi inventarisasi & monitoring berbasis RFID. Setiap pohon memiliki tag unik untuk identifikasi cepat, historis perawatan, dan pelacakan lokasi.',
                emoji: '🌳',
              },
              {
                title: 'Peran Pengguna',
                desc: 'Admin mengelola master data (pohon, pengguna). Inspector mencatat log lapangan (DBH, tinggi, kondisi, tindakan).',
                emoji: '👥',
              },
              {
                title: 'Data Tersimpan',
                desc: 'Identitas pohon, koordinat GPS & elevasi, status, foto, serta riwayat log perawatan dan kondisi.',
                emoji: '🗂️',
              },
            ].map((f, i) => (
              <div key={i} className="rounded-2xl bg-emerald-50/80 backdrop-blur border border-emerald-200 p-6 shadow-sm hover:shadow-md transition">
                <div className="text-3xl">{f.emoji}</div>
                <div className="mt-3 text-xl font-semibold text-emerald-900">{f.title}</div>
                <p className="mt-2 text-emerald-900/80">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-emerald-50/80 backdrop-blur border border-emerald-200 p-6 shadow-sm">
              <div className="text-xl font-semibold text-emerald-900">Alur Kerja</div>
              <ol className="mt-3 space-y-2 text-emerald-900/80 list-decimal ml-5">
                <li>Admin menambah data pohon & memasang tag RFID.</li>
                <li>Inspector scan/tag atau cari pohon, lalu input log (DBH, tinggi, kondisi, tindakan).</li>
                <li>Data terekam lengkap (waktu & petugas) dan bisa dievaluasi dari dashboard.</li>
              </ol>
            </div>
            <div className="rounded-2xl bg-emerald-50/80 backdrop-blur border border-emerald-200 p-6 shadow-sm">
              <div className="text-xl font-semibold text-emerald-900">Privasi & Akses</div>
              <ul className="mt-3 space-y-2 text-emerald-900/80 list-disc ml-5">
                <li>Hanya pengguna terdaftar yang dapat login.</li>
                <li>Role-based access: <b>admin</b> & <b>inspector</b>.</li>
                <li>Aktivitas login tercatat (waktu & IP).</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* footer */}
      <footer className="relative z-10 pt-2 pb-10 text-center text-emerald-900/70">
        © {new Date().getFullYear()} PT. Kayu Mebel Indonesia (KMI) • Kebun Digital
      </footer>
    </div>
  )
}
