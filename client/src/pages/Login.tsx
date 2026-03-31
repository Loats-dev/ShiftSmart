import { useState } from 'react'
import { useLocation } from 'wouter'
import { api } from '../lib/api'
import { setAuth } from '../lib/auth'

export default function Login() {
  const [, navigate] = useLocation()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<'employee' | 'manager'>('employee')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      let res
      if (mode === 'login') {
        res = await api.login(email, password)
      } else {
        res = await api.register(email, password, name, role)
      }
      setAuth(res.token, res.user)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">⚡</div>
          <h1 className="text-3xl font-bold text-white">ShiftSmart</h1>
          <p className="text-gray-500 mt-1">Employee Shift Scheduling</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-8">
          {/* Tab switcher */}
          <div className="flex bg-surface-2 rounded-xl p-1 mb-6">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'login' ? 'bg-accent text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'register' ? 'bg-accent text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-surface-2 border border-border text-white placeholder-gray-600 focus:border-accent transition-colors"
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-3 rounded-xl bg-surface-2 border border-border text-white placeholder-gray-600 focus:border-accent transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 rounded-xl bg-surface-2 border border-border text-white placeholder-gray-600 focus:border-accent transition-colors"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-sm text-gray-400 mb-1">Role</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as 'employee' | 'manager')}
                  className="w-full px-4 py-3 rounded-xl bg-surface-2 border border-border text-white focus:border-accent transition-colors"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-accent hover:bg-accent-hover text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-xs text-gray-600 mb-2 font-medium uppercase tracking-wide">Demo Accounts</p>
            <div className="space-y-1 text-xs text-gray-500">
              <div>📋 <span className="text-gray-400">manager@shiftsmart.com</span> / password123</div>
              <div>👤 <span className="text-gray-400">emp1@shiftsmart.com</span> / password123</div>
              <div>👤 <span className="text-gray-400">emp2@shiftsmart.com</span> / password123</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
