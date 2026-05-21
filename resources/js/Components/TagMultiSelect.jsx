import React, { useEffect, useMemo, useRef, useState } from 'react'

/**
 * TagMultiSelect
 * props:
 *  - options: [{ value: string|number, label: string }]
 *  - value:   (string|number)[]
 *  - onChange: (newValues: (string|number)[]) => void
 *  - placeholder?: string
 */
export default function TagMultiSelect({
  options = [],
  value = [],
  onChange,
  placeholder = 'Select people…',
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const wrapRef = useRef(null)
  const inputRef = useRef(null)

  const selectedSet = useMemo(() => new Set(value.map(String)), [value])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return options
    return options.filter(o => o.label.toLowerCase().includes(needle))
  }, [q, options])

  const add = (val) => {
    const s = String(val)
    if (selectedSet.has(s)) return
    onChange?.([...value, s])
    setQ('')
    inputRef.current?.focus()
  }

  const remove = (val) => {
    const s = String(val)
    onChange?.(value.filter(v => String(v) !== s))
    inputRef.current?.focus()
  }

  // close popup on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (!wrapRef.current) return
      if (!wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div ref={wrapRef} className="relative">
      {/* input/chips */}
      <div
        className="min-h-[42px] w-full rounded-lg border px-2 py-1 flex items-center gap-1 flex-wrap bg-white focus-within:ring-2 focus-within:ring-emerald-400"
        onClick={() => { setOpen(true); inputRef.current?.focus() }}
      >
        {value.length === 0 && !q && (
          <span className="text-sm text-gray-400 px-1">{placeholder}</span>
        )}
        {value.map(v => {
          const opt = options.find(o => String(o.value) === String(v))
          const label = opt?.label ?? v
          return (
            <span key={v} className="inline-flex items-center gap-1 text-sm bg-emerald-50 text-emerald-800 border border-emerald-200 rounded px-2 py-0.5">
              {label}
              <button
                type="button"
                onClick={(e)=>{ e.stopPropagation(); remove(v) }}
                className="ml-1 rounded hover:bg-emerald-100 px-1"
                aria-label={`Remove ${label}`}
              >
                ×
              </button>
            </span>
          )
        })}
        <input
          ref={inputRef}
          value={q}
          onChange={(e)=>setQ(e.target.value)}
          onFocus={()=>setOpen(true)}
          className="flex-1 min-w-[120px] border-0 outline-none text-sm py-1 px-1"
          placeholder={value.length ? '' : placeholder}
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={(e)=>{ e.stopPropagation(); onChange?.([]); inputRef.current?.focus() }}
            className="ml-auto text-xs text-gray-600 hover:text-gray-800 px-2 py-1"
            title="Clear all"
          >
            Clear
          </button>
        )}
      </div>

      {/* dropdown */}
      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-60 overflow-auto rounded-lg border bg-white shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-500">No results…</div>
          ) : filtered.map(opt => {
            const isSelected = selectedSet.has(String(opt.value))
            return (
              <button
                key={opt.value}
                type="button"
                onClick={()=> add(opt.value)}
                disabled={isSelected}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 ${isSelected ? 'opacity-50 cursor-default' : ''}`}
                title={opt.label}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
