import React from 'react'
import { 
  ShieldAlert, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  Cpu, 
  Server, 
  RefreshCw,
  Database,
  LogOut,
  User,
  ShieldCheck,
  BadgeCheck
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Header({ 
  stats, 
  backendOnline, 
  isRefreshing, 
  onRefresh, 
  lastUpdated 
}) {
  const { user, logout } = useAuth()

  const formatCurrency = (val) => {
    if (!val) return '₹0'
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`
    return `₹${val.toLocaleString('en-IN')}`
  }

  const isAdmin = user?.role === 'Admin'

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
      {/* Top Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-800/50">
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                PCWIP <span className="text-slate-400 font-light hidden sm:inline">|</span> 
                <span className="text-slate-200 text-sm sm:text-base font-medium">
                  Cybercrime Intelligence Dashboard
                </span>
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-800/50">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400"></span> SECURE-REST
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Predictive Cybercrime Withdrawal Intelligence & Mule Account Countermeasure Platform
            </p>
          </div>
        </div>

        {/* User Profile, System Status & Logout */}
        <div className="flex items-center flex-wrap gap-2.5 text-xs">
          {/* User Profile Badge */}
          {user && (
            <div className="flex items-center space-x-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
              <div className={`p-1 rounded-md ${isAdmin ? 'bg-purple-500/20 text-purple-300' : 'bg-cyan-500/20 text-cyan-300'}`}>
                {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <BadgeCheck className="w-3.5 h-3.5" />}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{user.full_name}</span>
                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-semibold uppercase border ${
                    isAdmin 
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' 
                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  }`}>
                    {user.role}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  {user.badge_number} &bull; {user.unit?.split(' ')[0]}
                </div>
              </div>
            </div>
          )}

          {/* Backend Status Pill */}
          <div className="hidden sm:flex items-center space-x-2 bg-slate-900/80 px-2.5 py-1.5 rounded-md border border-slate-800 text-[11px]">
            <Server className="w-3.5 h-3.5 text-slate-400" />
            {backendOnline ? (
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span> ONLINE
              </span>
            ) : (
              <span className="text-rose-400 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span> OFFLINE
              </span>
            )}
          </div>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-md border border-slate-700 font-medium transition active:scale-95 disabled:opacity-50 text-[11px]"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          {/* Logout Button */}
          <button
            onClick={logout}
            className="flex items-center gap-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white px-3 py-1.5 rounded-md border border-rose-800/60 font-medium transition active:scale-95 text-[11px] font-mono"
            title="Sign out of secure session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Total Complaints */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-lg p-3 hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold text-[10px]">Total Incidents</span>
            <Database className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-bold font-mono text-white">
              {stats.totalComplaints ? stats.totalComplaints.toLocaleString('en-IN') : '0'}
            </span>
            <span className="text-[11px] font-mono text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">
              6-Mo Window
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            Reported across 5 Metro Clusters
          </p>
        </div>

        {/* Card 2: Total Fraud Loss */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-lg p-3 hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold text-[10px]">Total Loss Tracked</span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-bold font-mono text-amber-300">
              {formatCurrency(stats.totalFraudAmount)}
            </span>
            <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
              Avg ₹{stats.avgFraudAmount ? Math.round(stats.avgFraudAmount).toLocaleString('en-IN') : '0'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            UPI, OTP & Fake Investment
          </p>
        </div>

        {/* Card 3: Active High-Risk Alerts */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-lg p-3 hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold text-[10px]">Active Hotspot Alerts</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-bold font-mono text-rose-400 flex items-center gap-1.5">
              {stats.activeAlerts}
              {stats.activeAlerts > 0 && (
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
              )}
            </span>
            <span className="text-[11px] font-mono text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
              Threshold &ge; 50
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            {stats.acknowledgedAlerts || 0} Acknowledged by Patrol
          </p>
        </div>

        {/* Card 4: Discovered Clusters & ML Engine */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-lg p-3 hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="uppercase tracking-wider font-semibold text-[10px]">ML Hotspot Engine</span>
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-400">
              {stats.totalClusters || 16} <span className="text-xs text-slate-400 font-sans font-normal">Zones</span>
            </span>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
              78.1% Top-3
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            DBSCAN + Random Forest Active
          </p>
        </div>
      </div>
    </header>
  )
}
