import { Link, useLocation } from 'wouter'
import { getUser, clearAuth } from '../lib/auth'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

const EMPLOYEE_COLORS: Record<number, string> = {}
const COLOR_PALETTE = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'
]

export function getEmployeeColor(id: number): string {
  if (!EMPLOYEE_COLORS[id]) {
    const keys = Object.keys(EMPLOYEE_COLORS).length
    EMPLOYEE_COLORS[id] = COLOR_PALETTE[keys % COLOR_PALETTE.length]
  }
  return EMPLOYEE_COLORS[id]
}

export default function Navbar() {
  const user = getUser()
  const [location, navigate] = useLocation()

  const { data: swaps = [] } = useQuery({
    queryKey: ['swaps'],
    queryFn: api.getSwaps,
    refetchInterval: 30_000,
  })

  const pendingCount = swaps.filter((s: any) => {
    if (s.status !== 'pending') return false
    if (user?.role === 'manager') return true
    return s.targetId === user?.id
  }).length

  function logout() {
    clearAuth()
    navigate('/login')
  }

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/schedule', label: 'Schedule' },
    ...(user?.role === 'employee' ? [{ href: '/availability', label: 'Availability' }] : []),
    { href: '/swaps', label: 'Swaps', badge: pendingCount },
  ]

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-surface border-b border-border h-16 flex items-center px-4 gap-4">
      <div className="flex items-center gap-2 mr-6">
        <span className="text-accent font-bold text-xl">⚡ ShiftSmart</span>
      </div>

      <div className="flex items-center gap-1 flex-1">
        {navLinks.map(link => (
          <Link
            key={link.href}
            href={link.href}
            className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${location === link.href
                ? 'bg-accent text-white'
                : 'text-gray-400 hover:text-white hover:bg-surface-2'
              }`}
          >
            {link.label}
            {link.badge ? (
              <span className="absolute -top-1 -right-1 bg-accent text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {link.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-sm text-gray-400">
          <span className="text-white font-medium">{user?.name}</span>
          <span className="ml-2 px-2 py-0.5 rounded text-xs bg-surface-3 text-gray-300 capitalize">{user?.role}</span>
        </div>
        <button
          onClick={logout}
          className="px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-surface-2 rounded-lg transition-colors"
        >
          Logout
        </button>
      </div>
    </nav>
  )
}
