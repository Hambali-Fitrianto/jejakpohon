import React, { useEffect, useState } from 'react'
import { Head, Link, usePage, router } from '@inertiajs/react'

function NavLink({ href, active, children, className = '', ...props }) {
  const cls = [
    'px-3 py-2 rounded transition-colors',
    active
      ? 'bg-emerald-50 text-emerald-700 font-semibold'
      : 'text-gray-700 hover:bg-gray-100',
    'flex items-center w-full text-sm',
    className,
  ].join(' ')
  return (
    <Link
      href={href}
      className={cls}
      aria-current={active ? 'page' : undefined}
      {...props}
    >
      {children}
    </Link>
  )
}

export default function Layout({ title = 'RFID Trees', children }) {
  const { auth, flash } = usePage().props
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const hasRoute = (name) => {
    try {
      return typeof route === 'function' && route().has?.(name)
    } catch {
      return false
    }
  }

  const current = (pattern) => {
    try {
      return typeof route === 'function' && route().current?.(pattern)
    } catch {
      return false
    }
  }

  const brandHref = hasRoute('landing')
    ? route('landing')
    : hasRoute('dashboard')
      ? route('dashboard')
      : '/'

  useEffect(() => {
    const showSwalToast = async (text, type = 'success') => {
      try {
        const Swal = (await import('sweetalert2')).default
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: type,
          title: text,
          showConfirmButton: false,
          timer: 1800,
          timerProgressBar: true,
        })
      } catch {
        // ignore
      }
    }

    if (flash?.success) showSwalToast(flash.success, 'success')
    if (flash?.error) showSwalToast(flash.error, 'error')
  }, [flash?.success, flash?.error])

  const confirmLogout = async (e) => {
    e.preventDefault()
    try {
      const Swal = (await import('sweetalert2')).default
      const res = await Swal.fire({
        title: 'Logout?',
        text: 'Are you sure you want to log out from the app?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, Logout',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#16a34a',
        cancelButtonColor: '#6b7280',
      })
      if (res.isConfirmed) {
        Swal.fire({
          title: 'Signing out...',
          allowOutsideClick: false,
          allowEscapeKey: false,
          didOpen: () => Swal.showLoading(),
        })
        router.post(route('logout'), {}, { onFinish: () => Swal.close() })
      }
    } catch {
      if (confirm('Are you sure you want to logout?')) router.post(route('logout'))
    }
  }

  const role = auth?.user?.role ?? ''
  const normalizedRole = String(role || '').toLowerCase()

  const isViewer      = normalizedRole === 'viewer'
  const isInspector   = normalizedRole === 'inspector'
  const isAdmin       = normalizedRole === 'admin'
  const isSuperAdmin  = normalizedRole === 'superadmin'
  const isAdminLike   = isAdmin || isSuperAdmin

  const roleLabel = (() => {
    if (isSuperAdmin) return 'SUPERADMIN'
    if (isAdmin) return 'ADMIN'
    if (isInspector) return 'INSPECTOR'
    if (isViewer) return 'VIEWER'
    return (role || 'USER').toString().toUpperCase()
  })()

  // 🔔 jumlah task aktif untuk badge (dari HandleInertiaRequests)
  const activeTasksCount = auth?.user?.active_tasks_count ?? 0

  /**
   * ✅ MENU RULE:
   * - viewer: hanya Dashboard + Trees
   * - inspector: Dashboard + Trees + Tasks + Scan
   * - admin/superadmin: semua
   */
  const navItems = [
    hasRoute('dashboard') && {
      label: 'Dashboard',
      href: route('dashboard'),
      active: current('dashboard'),
    },

    // Master data — admin & superadmin
    !isViewer &&
      isAdminLike &&
      hasRoute('sites.index') && {
        label: 'Sites',
        href: route('sites.index'),
        active: current('sites.*'),
      },

    !isViewer &&
      isAdminLike &&
      hasRoute('origins.index') && {
        label: 'Origins',
        href: route('origins.index'),
        active: current('origins.*'),
      },

    !isViewer &&
      isAdminLike &&
      hasRoute('damage.locations.index') && {
        label: 'Damage Locations',
        href: route('damage.locations.index'),
        active: current('damage.locations.*'),
      },

    !isViewer &&
      isAdminLike &&
      hasRoute('damage.types.index') && {
        label: 'Damage Types',
        href: route('damage.types.index'),
        active: current('damage.types.*'),
      },

    !isViewer &&
      isAdminLike &&
      hasRoute('damage.severity.index') && {
        label: 'Damage Severity',
        href: route('damage.severity.index'),
        active: current('damage.severity.*'),
      },

    // Operational
    hasRoute('trees.index') && {
      label: 'Trees',
      href: route('trees.index'),
      active: current('trees.*'),
    },

    // ✅ Tasks: hanya admin/superadmin/inspector (viewer tidak)
    !isViewer &&
      (isInspector || isAdminLike) &&
      hasRoute('tasks.index') && {
        label: 'Tasks',
        href: route('tasks.index'),
        active: current('tasks.*'),
      },

    // 📊 Reports: hanya admin & superadmin
    !isViewer &&
      isAdminLike &&
      hasRoute('reports.index') && {
        label: 'Reports',
        href: route('reports.index'),
        active: current('reports.*'),
      },

    // ✅ Scan: hanya admin/superadmin/inspector (viewer tidak)
    !isViewer &&
      (isInspector || isAdminLike) &&
      hasRoute('trees.scan.page') && {
        label: 'Scan',
        href: route('trees.scan.page'),
        active: current('trees.scan.*'),
      },

    // Assign hanya admin/superadmin
    !isViewer &&
      isAdminLike &&
      hasRoute('trees.assign.create') && {
        label: 'Assign',
        href: route('trees.assign.create'),
        active: current('trees.assign.*'),
      },

    // Users hanya admin/superadmin
    !isViewer &&
      isAdminLike &&
      hasRoute('inspectors.index') && {
        label: 'Users',
        href: route('inspectors.index'),
        active: current('inspectors.*'),
      },
  ].filter(Boolean)

  // 🔔 link tujuan ketika klik lonceng (viewer tidak ada lonceng)
  const bellHref = (() => {
    if (isViewer) return null
    if ((isInspector || isAdminLike) && hasRoute('my.tasks')) {
      return route('my.tasks')
    }
    if (hasRoute('tasks.index')) {
      return route('tasks.index')
    }
    return null
  })()

  return (
    <>
      <Head title={title} />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-white focus:border focus:px-3 focus:py-1 rounded z-50"
      >
        Skip to content
      </a>

      <div className="min-h-screen bg-gray-50 text-gray-800">
        {/* ===== SIDEBAR ===== */}
        <aside
          className={[
            'fixed inset-y-0 left-0 z-40 w-64 bg-white border-r',
            'transform transition-transform duration-200 ease-in-out',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          ].join(' ')}
        >
          {/* Brand */}
          <div className="px-4 py-4 flex items-center gap-3 border-b">
            <Link href={brandHref} aria-label="Home" className="shrink-0">
              <img
                src="/img/logo.png"
                alt="Jejak Pohon"
                width={48}
                height={48}
                className="w-11 h-11 object-contain select-none"
                draggable="false"
              />
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-emerald-900 leading-snug">
                Tree Inventory RFID
              </h1>
              <p className="text-xs text-emerald-700/80">RFID Tree System</p>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item, i) => (
              <NavLink
                key={i}
                href={item.href}
                active={item.active}
                onClick={() => setSidebarOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* User + logout */}
          {auth?.user && hasRoute('logout') && (
            <div className="border-t px-3 py-3 space-y-2">
              <div className="text-xs text-gray-500">
                Logged in as
                <div className="font-semibold text-gray-800">
                  {auth.user.name ?? 'User'}
                </div>
              </div>
              <button
                onClick={confirmLogout}
                className="w-full px-3 py-2 rounded bg-gray-800 text-white text-sm font-medium"
              >
                Logout
              </button>
            </div>
          )}
        </aside>

        {/* Overlay (mobile only) */}
        <div
          className={[
            'fixed inset-0 bg-black/30 z-30 md:hidden',
            sidebarOpen ? 'block' : 'hidden',
          ].join(' ')}
          onClick={() => setSidebarOpen(false)}
        />

        {/* ===== MAIN AREA ===== */}
        <div
          className={[
            'flex flex-col min-h-screen transition-[margin-left] duration-200 ease-in-out',
            'md:ml-0',
            sidebarOpen ? 'md:ml-64' : 'md:ml-0',
          ].join(' ')}
        >
          {/* Top bar */}
          <header className="bg-white/90 backdrop-blur border-b sticky top-0 z-20">
            <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
              {/* Left: toggle + title */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-2 rounded-md text-gray-700 hover:bg-gray-100 focus:outline-none"
                  aria-label="Toggle sidebar"
                  aria-expanded={sidebarOpen}
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {sidebarOpen ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    )}
                  </svg>
                </button>

                <div className="flex items-center gap-2">
                  <img
                    src="/img/logo.png"
                    alt="Jejak Pohon"
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain hidden md:block"
                    draggable="false"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm md:text-base font-semibold text-emerald-900 leading-snug">
                      Tree Inventory RFID Management System
                    </h2>
                    <p className="text-xs text-emerald-700/80 leading-snug">
                      RFID Tree System
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: bell + user info */}
              {auth?.user && (
                <div className="flex items-center gap-3">
                  {/* 🔔 Bell hanya untuk inspector/admin */}
                  {bellHref && (isInspector || isAdminLike) && !isViewer && (
                    <Link
                      href={bellHref}
                      className="relative inline-flex items-center justify-center p-2 rounded-full hover:bg-gray-100 focus:outline-none"
                      aria-label="Lihat tugas saya"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 text-gray-700"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                        />
                      </svg>

                      {activeTasksCount > 0 && (
                        <span
                          className="absolute -top-0.5 -right-0.5 min-w-[18px] px-1 rounded-full bg-rose-600 text-[10px] font-semibold text-white flex items-center justify-center"
                          aria-label={`${activeTasksCount} active tasks`}
                        >
                          {activeTasksCount > 99 ? '99+' : activeTasksCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* User info small (desktop) */}
                  <div className="hidden sm:flex flex-col items-end text-xs text-gray-600">
                    <span className="font-medium text-gray-800">
                      {auth.user.name}
                    </span>
                    <span className="uppercase tracking-wide text-[10px] text-emerald-700">
                      {roleLabel}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </header>

          {/* Content */}
          <main
            id="main"
            className="flex-1 max-w-6xl mx-auto w-full px-4 py-6"
          >
            {!!flash?.success && (
              <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded">
                {flash.success}
              </div>
            )}
            {!!flash?.error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded">
                {flash.error}
              </div>
            )}

            {children}
          </main>
        </div>
      </div>
    </>
  )
}
