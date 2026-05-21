<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  {{-- CSRF untuk form/POST Inertia --}}
  <meta name="csrf-token" content="{{ csrf_token() }}">

  {{-- Judul halaman dinamis dari Inertia --}}
  <title inertia>RFID Pohon</title>
  @inertiaHead

  {{-- Tailwind via CDN (sesuai permintaan) --}}
  <script src="https://cdn.tailwindcss.com"></script>

  {{-- Leaflet (peta) --}}
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="anonymous">
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin="anonymous"></script>

  {{-- Ziggy: expose daftar route ke window.Ziggy (harus sebelum app.jsx) --}}
  @routes

  {{-- Vite preamble untuk React Fast Refresh (dev) + bundle app --}}
  @viteReactRefresh
  @vite('resources/js/app.jsx')
</head>
<body class="bg-gray-50 text-gray-800 antialiased">
  @inertia
</body>
</html>
