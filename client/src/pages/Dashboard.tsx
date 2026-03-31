import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getUser } from '../lib/auth'
import { Link } from 'wouter'

function getWeekStart(d = new Date()): string {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date.toISOString().split('T')[0]
}

function formatDate(s: string): string {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

function calcHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return (eh * 60 + em - sh * 60 - sm) / 60
}

export default function Dashboard() {
  const user = getUser()!
  const weekStart = getWeekStart()
  const today = new Date().toISOString().split('T')[0]

  const { data: shifts = [], isLoading: shiftsLoading } = useQuery({
    queryKey: ['shifts', weekStart],
    queryFn: () => api.getShifts(weekStart),
  })

  const { data: swaps = [], isLoading: swapsLoading } = useQuery({
    queryKey: ['swaps'],
    queryFn: api.getSwaps,
  })

  if (user.role === 'manager') {
    const totalShiftsThisWeek = shifts.length
    const pendingSwaps = swaps.filter((s: any) => s.status === 'pending').length
    const todayShifts = shifts.filter((s: any) => s.date === today)
    const employeesToday = [...new Set(todayShifts.map((s: any) => s.employeeId))].length

    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Good {getGreeting()}, {user.name}!</h1>
          <p className="text-gray-500 mt-1">Here's your overview for the week</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <StatCard
            icon="📅"
            label="Shifts This Week"
            value={String(totalShiftsThisWeek)}
            sublabel="total scheduled"
            color="blue"
          />
          <StatCard
            icon="🔄"
            label="Pending Swaps"
            value={String(pendingSwaps)}
            sublabel="awaiting approval"
            color={pendingSwaps > 0 ? 'red' : 'green'}
          />
          <StatCard
            icon="👥"
            label="On Shift Today"
            value={String(employeesToday)}
            sublabel="employees working"
            color="purple"
          />
        </div>

        {/* Today's shifts */}
        <div className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Today's Schedule</h2>
            <Link href="/schedule" className="text-sm text-accent hover:underline">View full schedule →</Link>
          </div>
          {todayShifts.length === 0 ? (
            <p className="text-gray-500 text-sm">No shifts scheduled for today</p>
          ) : (
            <div className="space-y-2">
              {todayShifts.map((s: any) => (
                <div key={s.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <div className="w-2 h-2 rounded-full bg-accent"></div>
                  <span className="text-white font-medium">{s.employeeName}</span>
                  <span className="text-gray-400 text-sm">{s.startTime} – {s.endTime}</span>
                  <span className="text-gray-500 text-sm">· {s.position}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending swap requests */}
        {pendingSwaps > 0 && (
          <div className="bg-surface border border-accent/30 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse inline-block"></span>
                Swap Requests Awaiting Approval
              </h2>
              <Link href="/swaps" className="text-sm text-accent hover:underline">Review all →</Link>
            </div>
            <div className="space-y-2">
              {swaps.filter((s: any) => s.status === 'pending').slice(0, 3).map((swap: any) => (
                <div key={swap.id} className="text-sm text-gray-400">
                  <span className="text-white">{swap.requesterName}</span> wants to swap with{' '}
                  <span className="text-white">{swap.targetName}</span>
                  {swap.shift && <span> on {formatDate(swap.shift.date)}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Employee dashboard
  const myUpcoming = shifts
    .filter((s: any) => s.date >= today)
    .sort((a: any, b: any) => a.date.localeCompare(b.date))
    .slice(0, 5)

  const myPendingSwaps = swaps.filter((s: any) =>
    s.status === 'pending' && (s.targetId === user.id || s.requesterId === user.id)
  )

  const weeklyHours = shifts.reduce((sum: number, s: any) => sum + calcHours(s.startTime, s.endTime), 0)

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Hey {user.name.split(' ')[0]}! 👋</h1>
        <p className="text-gray-500 mt-1">Here's what's coming up for you</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <StatCard
          icon="🕒"
          label="Hours This Week"
          value={weeklyHours.toFixed(1) + 'h'}
          sublabel={weeklyHours > 40 ? '⚠️ Overtime!' : 'scheduled'}
          color={weeklyHours > 40 ? 'red' : 'blue'}
        />
        <StatCard
          icon="🔄"
          label="Swap Requests"
          value={String(myPendingSwaps.length)}
          sublabel="pending"
          color={myPendingSwaps.length > 0 ? 'yellow' : 'green'}
        />
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Upcoming Shifts</h2>
          <Link href="/schedule" className="text-sm text-accent hover:underline">View calendar →</Link>
        </div>
        {myUpcoming.length === 0 ? (
          <p className="text-gray-500 text-sm">No upcoming shifts</p>
        ) : (
          <div className="space-y-3">
            {myUpcoming.map((s: any) => (
              <div key={s.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                <div className="text-center min-w-[48px]">
                  <div className="text-xs text-gray-500">{new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  <div className="text-white font-bold">{new Date(s.date + 'T00:00:00').getDate()}</div>
                </div>
                <div className="flex-1">
                  <div className="text-white font-medium">{s.position}</div>
                  <div className="text-gray-400 text-sm">{s.startTime} – {s.endTime} · {calcHours(s.startTime, s.endTime)}h</div>
                </div>
                {s.date === today && (
                  <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full border border-accent/30">Today</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {myPendingSwaps.length > 0 && (
        <div className="bg-surface border border-yellow-500/30 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Pending Swap Requests</h2>
            <Link href="/swaps" className="text-sm text-accent hover:underline">View all →</Link>
          </div>
          <div className="space-y-2">
            {myPendingSwaps.map((swap: any) => (
              <div key={swap.id} className="text-sm text-gray-400">
                {swap.requesterId === user.id ? (
                  <span>You requested a swap with <span className="text-white">{swap.targetName}</span></span>
                ) : (
                  <span><span className="text-white">{swap.requesterName}</span> wants to swap shifts with you</span>
                )}
                {swap.shift && <span className="ml-1 text-gray-500">on {formatDate(swap.shift.date)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}

function StatCard({ icon, label, value, sublabel, color }: {
  icon: string; label: string; value: string; sublabel: string; color: string
}) {
  const colorMap: Record<string, string> = {
    blue: 'border-blue-500/20 bg-blue-500/5',
    red: 'border-red-500/20 bg-red-500/5',
    green: 'border-green-500/20 bg-green-500/5',
    purple: 'border-purple-500/20 bg-purple-500/5',
    yellow: 'border-yellow-500/20 bg-yellow-500/5',
  }
  return (
    <div className={`rounded-2xl border p-6 ${colorMap[color] || colorMap.blue}`}>
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm font-medium text-gray-300">{label}</div>
      <div className="text-xs text-gray-500 mt-0.5">{sublabel}</div>
    </div>
  )
}
