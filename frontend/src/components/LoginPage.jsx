import React, { useState } from 'react'
import { 
  ShieldAlert, 
  Lock, 
  User, 
  KeyRound, 
  ArrowRight, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck,
  Server,
  Eye,
  EyeOff
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'LEA Officer (Pune)',
    roleType: 'officer',
    username: 'officer1',
    password: 'pass123',
    name: 'Inspector R. Patil',
    badge: 'MH-CYBER-8821'
  },
  {
    roleLabel: 'LEA Officer (Mumbai)',
    roleType: 'officer',
    username: 'officer2',
    password: 'pass123',
    name: 'Sub-Inspector S. Shinde',
    badge: 'MH-CYBER-9402'
  },
  {
    roleLabel: 'Chief Admin (HQ)',
    roleType: 'admin',
    username: 'admin1',
    password: 'adminpass',
    name: 'Chief Admin K. Deshmukh',
    badge: 'HQ-ADMIN-001'
  }
]

export default function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg(null)
    setIsLoading(true)

    try {
      await login(username, password)
    } catch (err) {
      console.error('Login error:', err)
      setErrorMsg(err.message || 'Invalid credentials. Please verify your username and password.')
    } finally {
      setIsLoading(false)
    }
  }

  const fillCredentials = (acc) => {
    setUsername(acc.username)
    setPassword(acc.password)
    setErrorMsg(null)
  }

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-100 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* Background Decorative Defense Radar Grids */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25 pointer-events-none"></div>
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Platform Identity */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 bg-rose-500/10 border-2 border-rose-500/30 rounded-2xl shadow-[0_0_25px_rgba(244,63,94,0.2)] mb-1">
            <ShieldAlert className="w-10 h-10 text-rose-400 animate-pulse" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wider text-white font-mono flex items-center justify-center gap-2">
            PCWIP <span className="text-xs px-2 py-0.5 rounded bg-blue-950/80 text-cyan-300 border border-blue-800/80 font-normal">v1.0.0</span>
          </h1>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Predictive Cybercrime Withdrawal Intelligence Platform
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-900/90 px-3 py-1 rounded-full border border-slate-800">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
            RESTRICTED ACCESS // LAW ENFORCEMENT & CYBER CELL
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-slate-900/90 border-2 border-slate-800/90 rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.9)] ring-1 ring-white/10 backdrop-blur-xl space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-400" /> Officer Authentication
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter your authorized badge credentials to decrypt session
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-start gap-2 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="font-medium">{errorMsg}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 font-mono">
                BADGE / USERNAME
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. officer1 or admin1"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 font-mono">
                SECURITY PASSWORD
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-10 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-cyan-900/40 active:scale-[0.99] disabled:opacity-50 cursor-pointer font-mono uppercase tracking-wider"
            >
              {isLoading ? (
                <>
                  <span className="inline-block animate-spin">⟳</span>
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Authenticate & Decrypt Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Access Bar */}
          <div className="pt-4 border-t border-slate-800/90 space-y-2">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Demo Credentials (1-Click Auto-Fill):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {DEMO_ACCOUNTS.map((acc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => fillCredentials(acc)}
                  className={`text-[10px] font-mono p-2 rounded-lg border text-left transition ${
                    acc.roleType === 'admin'
                      ? 'bg-purple-950/30 border-purple-800/50 hover:bg-purple-900/40 text-purple-200'
                      : 'bg-slate-950/80 border-slate-800 hover:bg-slate-800/60 text-slate-300'
                  }`}
                >
                  <div className="font-bold truncate">{acc.roleLabel}</div>
                  <div className="text-[9px] text-slate-400">{acc.username} / {acc.password}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Security Accreditation Footer */}
        <div className="text-center text-[10px] font-mono text-slate-500 space-y-1">
          <div>JWT-256 ENCRYPTED SESSION &bull; BCRYPT PASSWORD HASHED &bull; RBAC ENFORCED</div>
          <div>GOVERNMENT OF MAHARASHTRA CYBER CRIME COMMAND &copy; 2026</div>
        </div>
      </div>
    </div>
  )
}
