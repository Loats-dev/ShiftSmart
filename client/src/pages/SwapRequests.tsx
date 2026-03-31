import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getUser } from '../lib/auth'

function formatDate(s: string): string {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  approved: 'bg-green-500/10 text-green-400 border-green-500/30',
  denied: 'bg-red-500/10 text-red-400 border-red-500/30',
}

export default function SwapRequests() {
  const user = getUser()!
  const qc = useQueryClient()

  const { data: swaps = [], isLoading } = useQuery({
    queryKey: ['swaps'],
    queryFn: api.getSwaps,
    refetchInterval: 15_000,
  })

  const updateSwap = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'approved' | 'denied' }) =>
      api.updateSwap(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['swaps'] })
      qc.invalidateQueries({ queryKey: ['shifts'] })
    },
  })

  const pending = swaps.filter((s: any) => s.status === 'pending')
  const resolved = swaps.filter((s: any) => s.status !== 'pending')

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Shift Swaps</h1>
        <p className="text-gray-500 text-sm mt-1">
          {user.role === 'manager'
            ? 'Review and approve or deny shift swap requests from employees.'
            : 'View your swap requests and their status.'}
        </p>
      </div>

      {isLoading ? (
        <div className="text-center text-gray-500 py-16">Loading swap requests...</div>
      ) : swaps.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🔄</div>
          <div className="text-gray-400 font-medium">No swap requests</div>
          <div className="text-gray-600 text-sm mt-1">
            {user.role === 'employee' ? 'Go to Schedule to request a shift swap' : 'No employees have requested swaps'}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Pending ({pending.length})
              </h2>
              <div className="space-y-3">
                {pending.map((swap: any) => (
                  <SwapCard
                    key={swap.id}
                    swap={swap}
                    user={user}
                    onApprove={() => updateSwap.mutate({ id: swap.id, status: 'approved' })}
                    onDeny={() => updateSwap.mutate({ id: swap.id, status: 'denied' })}
                    loading={updateSwap.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {resolved.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Resolved ({resolved.length})
              </h2>
              <div className="space-y-3">
                {resolved.map((swap: any) => (
                  <SwapCard key={swap.id} swap={swap} user={user} loading={false} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SwapCard({
  swap,
  user,
  onApprove,
  onDeny,
  loading,
}: {
  swap: any
  user: any
  onApprove?: () => void
  onDeny?: () => void
  loading: boolean
}) {
  const isPending = swap.status === 'pending'
  const isTarget = user.id === swap.targetId
  const isRequester = user.id === swap.requesterId

  return (
    <div className={`bg-surface border rounded-2xl p-5 ${isPending ? 'border-yellow-500/20' : 'border-border'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Parties */}
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className="text-white font-semibold">
              {isRequester ? 'You' : swap.requesterName}
            </span>
            <span className="text-gray-500">→ swap with →</span>
            <span className="text-white font-semibold">
              {isTarget ? 'You' : swap.targetName}
            </span>
          </div>

          {/* Shift details */}
          {swap.shift && (
            <div className="text-sm text-gray-400 mb-3 bg-surface-2 rounded-xl px-4 py-3">
              <div className="text-gray-300 font-medium mb-1">Shift to swap:</div>
              <div>{formatDate(swap.shift.date)}</div>
              <div>{swap.shift.startTime} – {swap.shift.endTime} · {swap.shift.position}</div>
            </div>
          )}

          {/* Status badge */}
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border capitalize ${STATUS_COLORS[swap.status]}`}>
            {swap.status === 'pending' ? '⏳' : swap.status === 'approved' ? '✓' : '✕'} {swap.status}
          </span>

          {/* Contextual message */}
          {isPending && isTarget && user.role === 'employee' && (
            <p className="text-yellow-400 text-xs mt-2">Awaiting manager approval</p>
          )}
        </div>

        {/* Manager actions */}
        {user.role === 'manager' && isPending && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={onDeny}
              disabled={loading}
              className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
            >
              Deny
            </button>
            <button
              onClick={onApprove}
              disabled={loading}
              className="px-4 py-2 bg-green-500/10 border border-green-500/30 text-green-400 hover:bg-green-500/20 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
            >
              Approve
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 text-xs text-gray-600">
        Requested {new Date(swap.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </div>
    </div>
  )
}
