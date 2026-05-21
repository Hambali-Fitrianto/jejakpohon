import React, { useEffect, useRef, useState } from 'react'

// Leaflet harus di-load di layout (window.L tersedia)

export default function MapPicker({
  value,                 // {lat, lng} | null
  onChange,              // ({lat, lng}) => void | undefined → undefined = view-only
  height = 320,
  zoom = 16,
  autoLocate = true,     // kalau belum ada value, coba geolocate user di awal
}) {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)

  // mode: bisa edit (punya onChange) atau cuma view
  const canEdit = typeof onChange === 'function'
  const readOnly = !canEdit

  // pencarian (Nominatim)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // -------- Helpers
  function placeMarker(map, lat, lng) {
    const L = window.L
    if (!markerRef.current) {
      markerRef.current = L.marker([lat, lng], { draggable: false }).addTo(map)
    } else {
      markerRef.current.setLatLng([lat, lng])
    }
  }

  function getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        return reject(new Error('Geolocation unsupported'))
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: +pos.coords.latitude.toFixed(7),
            lng: +pos.coords.longitude.toFixed(7),
          }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      )
    })
  }

  // -------- Init MAP (dynamic center)
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const L = window.L

    const init = async () => {
      let start = null

      // 1) prioritas: nilai dari form
      if (value?.lat && value?.lng) start = [value.lat, value.lng]

      // 2) kalau kosong → geolokasi user (HANYA kalau autoLocate = true)
      if (!start && autoLocate) {
        try {
          const { lat, lng } = await getCurrentPosition()
          start = [lat, lng]
        } catch {
          // user deny / gagal → lanjut ke (3)
        }
      }

      // 3) coba last center dari localStorage
      if (!start) {
        try {
          const cached = JSON.parse(
            localStorage.getItem('lastMapCenter') || 'null',
          )
          if (cached?.lat && cached?.lng) start = [cached.lat, cached.lng]
        } catch {
          /* ignore */
        }
      }

      // 4) fallback halus: tengah Indonesia
      if (!start) start = [-2.548926, 118.0148634]

      const map = L.map(mapEl.current, { zoomControl: true }).setView(
        start,
        value?.lat ? zoom : 17,
      )

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map)

      // simpan center terakhir
      map.on('moveend', () => {
        const c = map.getCenter()
        try {
          localStorage.setItem(
            'lastMapCenter',
            JSON.stringify({ lat: c.lat, lng: c.lng }),
          )
        } catch {
          /* ignore */
        }
      })

      // tampilkan marker jika sudah ada value
      if (value?.lat && value?.lng) {
        placeMarker(map, value.lat, value.lng)
      }

      // klik peta → set koordinat HANYA kalau canEdit = true
      map.on('click', (e) => {
        if (!canEdit) return
        const { lat, lng } = e.latlng
        placeMarker(map, lat, lng)
        onChange && onChange({ lat, lng })
      })

      // tombol 📍 di pojok kanan atas → HANYA kalau bisa edit
      if (canEdit) {
        const locateCtrl = L.control({ position: 'topright' })
        locateCtrl.onAdd = function () {
          const div = L.DomUtil.create('div', 'leaflet-bar')
          const btn = L.DomUtil.create('a', '', div)
          btn.href = '#'
          btn.title = 'Ambil Lokasi Saat Ini'
          btn.innerHTML = '📍'
          btn.style.padding = '6px 10px'
          btn.style.background = 'white'
          btn.style.display = 'inline-block'
          btn.style.textDecoration = 'none'
          L.DomEvent.on(btn, 'click', async (ev) => {
            L.DomEvent.stop(ev)
            try {
              const { lat, lng } = await getCurrentPosition()
              map.setView([lat, lng], 18)
              placeMarker(map, lat, lng)
              onChange && onChange({ lat, lng })
            } catch {
              /* ignore */
            }
          })
          return div
        }
        locateCtrl.addTo(map)
      }

      mapRef.current = map
    }

    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sinkronkan marker jika value berubah dari luar (mis. dari GNSS)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (value?.lat && value?.lng) {
      placeMarker(map, value.lat, value.lng)
      map.setView([value.lat, value.lng], map.getZoom())
    }
  }, [value])

  // -------- Search (Nominatim OSM, no API key) — dipakai hanya kalau editable
  async function doSearch() {
    if (readOnly) return
    setErrorMsg('')
    const q = query.trim()
    if (!q) {
      setResults([])
      return
    }
    setLoading(true)
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        q,
      )}&limit=8`
      const res = await fetch(url, { headers: { 'Accept-Language': 'id' } })
      const data = await res.json()
      setResults(data)
    } catch {
      setErrorMsg('Gagal mencari lokasi.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  function pickResult(item) {
    if (readOnly) return
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    const map = mapRef.current
    if (!map) return
    map.setView([lat, lng], 18)
    placeMarker(map, lat, lng)
    onChange && onChange({ lat, lng })
    setResults([])
  }

  return (
    <div className="rounded-xl border border-emerald-200">
      {/* Toolbar: disembunyikan kalau readOnly */}
      {!readOnly && (
        <div
          role="search"
          className="flex items-center gap-2 border-b bg-emerald-50/60 px-3 py-2"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              doSearch()
            }
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari lokasi"
            className="flex-1 rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            placeholder="Cari lokasi / alamat (mis. Kebun Raya Bogor)"
          />
          <button
            type="button"
            onClick={doSearch}
            disabled={loading}
            className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
          >
            {loading ? 'Mencari…' : '🔎 Cari'}
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const { lat, lng } = await getCurrentPosition()
                const map = mapRef.current
                if (!map) return
                map.setView([lat, lng], 18)
                placeMarker(map, lat, lng)
                onChange && onChange({ lat, lng })
              } catch {
                /* ignore */
              }
            }}
            className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-emerald-700 hover:bg-emerald-100"
          >
            📍 Lokasi Saya
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-3 py-2 text-sm text-rose-600">{errorMsg}</div>
      )}

      {!readOnly && !!results.length && (
        <div className="max-h-44 overflow-auto border-b bg-white px-3 py-2 text-sm">
          {results.map((r) => (
            <button
              key={r.place_id}
              onClick={() => pickResult(r)}
              className="block w-full truncate rounded-md px-2 py-1 text-left hover:bg-emerald-50"
              title={r.display_name}
            >
              {r.display_name}
            </button>
          ))}
        </div>
      )}

      <div ref={mapEl} style={{ height }} />
    </div>
  )
}
