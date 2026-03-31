import ShiftCard from './ShiftCard'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface WeekCalendarProps {
  weekStart: Date
  shifts: any[]
  onRequestSwap?: (shiftId: number) => void
}

function getWeekDates(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return d
  })
}

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0]
}

function calcTotalHours(shifts: any[]): number {
  return shifts.reduce((sum, s) => {
    const [sh, sm] = s.startTime.split(':').map(Number)
    const [eh, em] = s.endTime.split(':').map(Number)
    return sum + (eh * 60 + em - sh * 60 - sm) / 60
  }, 0)
}

export default function WeekCalendar({ weekStart, shifts, onRequestSwap }: WeekCalendarProps) {
  const days = getWeekDates(weekStart)
  const today = formatDate(new Date())

  // Group shifts by employee for overtime calc
  const byEmployee: Record<number, any[]> = {}
  shifts.forEach(s => {
    if (!byEmployee[s.employeeId]) byEmployee[s.employeeId] = []
    byEmployee[s.employeeId].push(s)
  })

  return (
    <div className="grid grid-cols-7 gap-2 min-w-[900px]">
      {days.map((day, i) => {
        const dateStr = formatDate(day)
        const dayShifts = shifts.filter(s => s.date === dateStr)
        const isToday = dateStr === today

        return (
          <div
            key={i}
            className={`rounded-xl border p-2 min-h-[140px] ${isToday ? 'border-accent/60 bg-accent/5' : 'border-border bg-surface'}`}
          >
            <div className={`text-xs font-bold mb-1 ${isToday ? 'text-accent' : 'text-gray-400'}`}>
              {DAYS[i]}
            </div>
            <div className={`text-lg font-bold mb-2 ${isToday ? 'text-white' : 'text-gray-300'}`}>
              {day.getDate()}
            </div>
            <div className="space-y-1.5">
              {dayShifts.map(shift => {
                const empShifts = byEmployee[shift.employeeId] || []
                const weekHours = calcTotalHours(empShifts)
                const overtime = weekHours > 40
                return (
                  <div key={shift.id}>
                    <ShiftCard shift={shift} onRequestSwap={onRequestSwap} compact />
                    {overtime && (
                      <div className="text-xs text-yellow-400 mt-0.5">⚠️ {weekHours.toFixed(1)}h this week</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
