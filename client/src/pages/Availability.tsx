import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getUser } from '../lib/auth'

const DAYS = [
  { label: 'Sunday', short: 'Sun', value: 0 },
  { label: 'Monday', short: 'Mon', value: 1 },
  { label: 'Tuesday', short: 'Tue', value: 2 },
  { label: 'Wednesday', short: 'Wed', value: 3 },
  { label: 'Thursday', short: 'Thu', value: 4 },
  { label: 'Friday', short: 'Fri', value: 5 },
  { label: 'Saturday', short: 'Sat', value: 6 },
]

interface Slot {
  dayOfWeek: number
  startTime: string
  endTime: string
  enabled: boolean
}

export default function Availability() {
  const user = getUser()!
  const qc = useQueryClient()
  const [slots, setSlots] = useState<Slot[]>(
    DAYS.map(d => ({ dayOfWeek: d.value, startTime: '09:00', endTime: '17:00', enabled: false }))
  )
  const [saved, setSaved] = useState(false)

  const { data: availData = [] } = useQuery({
    queryKey: ['availability', user.id],
    queryFn: () => api.getAvailability(user.id),
  })

  useEffect(() => {
    if (availData.length > 0) {
      setSlots(DAYS.map(d => {
        const existing = availData.find((a: any) => a.dayOfWeek === d.value)
        return {
          dayOfWeek: d.value,
          startTime: existing?.startTime || '09:00',
          endTime: existing?.endTime || '17:00',
          enabled: !!existing,
        }
      }))
    }
  }, [availData])

  const saveMutation = useMutation({
    mutationFn: (data: Slot[]) =>
      api.setAvailability(
        data.filter(s => s.enabled).map(s => ({
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['availability'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
  })

  function toggleDay(dayOfWeek: number) {
    setSlots(prev => prev.map(s => s.dayOfWeek === dayOfWeek ? { ...s, enabled: !s.enabled } : s))
  }

  function updateTime(dayOfWeek: number, field: 'startTime' | 'endTime', value: string) {
    setSlots(prev => prev.map(s => s.dayOfWeek === dayOfWeek ? { ...s, [field]: value } : s))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">My Availability</h1>
        <p className="text-gray-500 text-sm mt-1">Set which days and times you're available to work. Your manager will see this when scheduling shifts.</p>
      </div>

      <div className="bg-surface border border-border rounded-2xl divide-y divide-border overflow-hidden">
        {DAYS.map(day => {
          const slot = slots.find(s => s.dayOfWeek === day.value)!
          return (
            <div
              key={day.value}
              className={`flex items-center gap-4 px-6 py-4 transition-colors ${slot.enabled ? 'bg-accent/3' : ''}`}
            >
              {/* Toggle */}
              <button
                onClick={() => toggleDay(day.value)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  slot.enabled ? 'bg-accent' : 'bg-surface-3'
                }`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  slot.enabled ? 'translate-x-5' : ''
                }`} />
              </button>

              {/* Day name */}
              <div className={`w-24 font-medium ${slot.enabled ? 'text-white' : 'text-gray-500'}`}>
                {day.label}
              </div>

              {/* Time pickers */}
              {slot.enabled ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="time"
                    value={slot.startTime}
                    onChange={e => updateTime(day.value, 'startTime', e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-surface-2 border border-border text-white text-sm"
                  />
                  <span className="text-gray-500 text-sm">to</span>
                  <input
                    type="time"
                    value={slot.endTime}
                    onChange={e => updateTime(day.value, 'endTime', e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-surface-2 border border-border text-white text-sm"
                  />
                  <span className="text-gray-500 text-xs ml-1">
                    {calcHours(slot.startTime, slot.endTime)}h
                  </span>
                </div>
              ) : (
                <div className="flex-1 text-gray-600 text-sm italic">Not available</div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={() => saveMutation.mutate(slots)}
          disabled={saveMutation.isPending}
          className="px-6 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-xl transition-colors disabled:opacity-50"
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Availability'}
        </button>
        {saved && (
          <span className="text-green-400 text-sm flex items-center gap-1">
            ✓ Saved!
          </span>
        )}
      </div>

      <div className="mt-4 text-xs text-gray-600">
        Total weekly availability: {slots.filter(s => s.enabled).reduce((sum, s) => sum + calcHours(s.startTime, s.endTime), 0).toFixed(1)} hours
      </div>
    </div>
  )
}

function calcHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60)
}
