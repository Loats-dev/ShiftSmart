import { getEmployeeColor } from './Navbar'
import { getUser } from '../lib/auth'
import { api } from '../lib/api'
import { useQueryClient } from '@tanstack/react-query'

interface ShiftCardProps {
  shift: {
    id: number
    employeeId: number
    date: string
    startTime: string
    endTime: string
    position: string
    employeeName?: string
  }
  onRequestSwap?: (shiftId: number) => void
  compact?: boolean
}

function calcHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return (eh * 60 + em - sh * 60 - sm) / 60
}

export default function ShiftCard({ shift, onRequestSwap, compact }: ShiftCardProps) {
  const user = getUser()
  const qc = useQueryClient()
  const color = getEmployeeColor(shift.employeeId)
  const isOwn = user?.id === shift.employeeId
  const hours = calcHours(shift.startTime, shift.endTime)

  async function handleDelete() {
    if (!confirm('Delete this shift?')) return
    await api.deleteShift(shift.id)
    qc.invalidateQueries({ queryKey: ['shifts'] })
  }

  return (
    <div
      className={`rounded-lg border p-3 ${compact ? 'text-xs' : 'text-sm'} transition-all`}
      style={{
        borderColor: color + '40',
        backgroundColor: color + '12',
        borderLeftWidth: '3px',
        borderLeftColor: color,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          {shift.employeeName && (
            <div className="font-semibold truncate" style={{ color }}>
              {shift.employeeName}
            </div>
          )}
          <div className="text-gray-300 font-medium">
            {shift.startTime} – {shift.endTime}
            <span className="text-gray-500 ml-1">({hours}h)</span>
          </div>
          <div className="text-gray-500">{shift.position}</div>
        </div>
        <div className="flex gap-1 shrink-0">
          {isOwn && onRequestSwap && (
            <button
              onClick={() => onRequestSwap(shift.id)}
              className="text-xs px-2 py-1 rounded bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-colors border border-blue-600/30"
            >
              Swap
            </button>
          )}
          {user?.role === 'manager' && (
            <button
              onClick={handleDelete}
              className="text-xs px-2 py-1 rounded bg-red-600/20 text-red-400 hover:bg-red-600/30 transition-colors border border-red-600/30"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
