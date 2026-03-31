import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getUser } from '../lib/auth'
import WeekCalendar from '../components/WeekCalendar'

function getMonday(d = new Date()): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date
}

function formatWeek(monday: Date): string {
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

function toISO(d: Date): string {
  return d.toISOString().split('T')[0]
}

export default function Schedule() {
  const user = getUser()!
  const qc = useQueryClient()
  const [weekStart, setWeekStart] = useState(getMonday())
  const [showForm, setShowForm] = useState(false)
  const [swapModal, setSwapModal] = useState<{ shiftId: number } | null>(null)

  // Form state
  const [form, setForm] = useState({
    employeeId: '',
    date: toISO(weekStart),
    startTime: '09:00',
    endTime: '17:00',
    position: 'General',
  })
  const [warning, setWarning] = useState<string | null>(null)

  const weekStr = toISO(weekStart)
  const { data: shifts = [], isLoading } = useQuery({
    queryKey: ['shifts', weekStr],
    queryFn: () => api.getShifts(weekStr),
  })

  const { data: employees = [] } = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
    enabled: user.role === 'manager',
  })

  const { data: allUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
    enabled: user.role === 'employee',
  })

  const createShift = useMutation({
    mutationFn: api.createShift,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['shifts'] })
      setWarning(data.warning || null)
      setShowForm(false)
    },
  })

  const requestSwap = useMutation({
    mutationFn: ({ targetId, shiftId }: { targetId: number; shiftId: number }) =>
      api.requestSwap(targetId, shiftId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['swaps'] })
      setSwapModal(null)
      alert('Swap request sent!')
    },
  })

  function prevWeek() {
    setWeekStart(d => { const n = new Date(d); n.setDate(n.getDate() - 7); return n })
  }
  function nextWeek() {
    setWeekStart(d => { const n = new Date(d); n.setDate(n.getDate() + 7); return n })
  }

  async function handleCreateShift(e: React.FormEvent) {
    e.preventDefault()
    createShift.mutate({
      employeeId: Number(form.employeeId),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      position: form.position,
    })
  }

  const otherEmployees = (user.role === 'manager' ? employees : allUsers).filter((u: any) => u.id !== user.id)

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Schedule</h1>
          <p className="text-gray-500 text-sm mt-0.5">{formatWeek(weekStart)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevWeek} className="px-3 py-2 bg-surface border border-border rounded-lg text-gray-300 hover:text-white hover:bg-surface-2 transition-colors">
            ← Prev
          </button>
          <button onClick={() => setWeekStart(getMonday())} className="px-3 py-2 bg-surface border border-border rounded-lg text-gray-300 hover:text-white hover:bg-surface-2 transition-colors text-sm">
            Today
          </button>
          <button onClick={nextWeek} className="px-3 py-2 bg-surface border border-border rounded-lg text-gray-300 hover:text-white hover:bg-surface-2 transition-colors">
            Next →
          </button>
          {user.role === 'manager' && (
            <button
              onClick={() => { setShowForm(true); setWarning(null) }}
              className="ml-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors"
            >
              + Add Shift
            </button>
          )}
        </div>
      </div>

      {warning && (
        <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          ⚠️ {warning}
        </div>
      )}

      {/* Calendar */}
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="text-center text-gray-500 py-16">Loading shifts...</div>
        ) : (
          <WeekCalendar
            weekStart={weekStart}
            shifts={shifts}
            onRequestSwap={user.role === 'employee' ? (shiftId) => setSwapModal({ shiftId }) : undefined}
          />
        )}
      </div>

      {/* Create Shift Modal */}
      {showForm && user.role === 'manager' && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-white mb-4">Create Shift</h2>
            <form onSubmit={handleCreateShift} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Employee</label>
                <select
                  value={form.employeeId}
                  onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-white"
                >
                  <option value="">Select employee...</option>
                  {employees.filter((u: any) => u.role === 'employee').map((u: any) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">End Time</label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Position</label>
                <input
                  type="text"
                  value={form.position}
                  onChange={e => setForm(f => ({ ...f, position: e.target.value }))}
                  placeholder="e.g. Cashier, Floor Staff..."
                  className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-white placeholder-gray-600"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-2 bg-surface-2 border border-border text-gray-300 rounded-lg hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createShift.isPending}
                  className="flex-1 py-2 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {createShift.isPending ? 'Creating...' : 'Create Shift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Swap Modal */}
      {swapModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-bold text-white mb-4">Request Shift Swap</h2>
            <p className="text-gray-400 text-sm mb-4">Who do you want to swap this shift with?</p>
            <div className="space-y-2">
              {otherEmployees.map((emp: any) => (
                <button
                  key={emp.id}
                  onClick={() => requestSwap.mutate({ targetId: emp.id, shiftId: swapModal.shiftId })}
                  disabled={requestSwap.isPending}
                  className="w-full text-left px-4 py-3 bg-surface-2 border border-border rounded-xl text-white hover:border-accent/50 hover:bg-accent/5 transition-colors disabled:opacity-50"
                >
                  {emp.name}
                  <span className="text-gray-500 text-sm ml-2">{emp.email}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setSwapModal(null)}
              className="w-full mt-4 py-2 bg-surface-3 text-gray-400 rounded-lg hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
