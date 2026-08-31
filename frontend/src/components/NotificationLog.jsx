import React, { useState, useEffect, useCallback } from 'react'
import { 
  Bell, 
  Send, 
  Mail, 
  MessageSquare, 
  Radio, 
  ShieldAlert, 
  Search, 
  RefreshCw, 
  Filter,
  CheckCircle2, 
  AlertTriangle,
  Zap,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Clock,
  Building2,
  Phone
} from 'lucide-react'
import { fetchNotifications, simulateNotificationDispatch } from '../api'

const QUICK_SIMULATION_ZONES = [
  {
    cluster_id: 3,
    zone_name: 'Hotspot #3 - State Bank of India ATM (Mumbai Kurla)',
    risk_tier: 'CRITICAL',
    risk_score: 89.4,
    recipient: 'LEA Officer - Mumbai Cyber Crime Cell',
    channel: 'SMS + Email'
  },
  {
    cluster_id: 6,
    zone_name: 'Hotspot #6 - ICICI Bank (Pune Deccan)',
    risk_tier: 'HIGH',
    risk_score: 64.5,
    recipient: 'Inspector R. Patil - Pune Cyber Cell',
    channel: 'SMS'
  },
  {
    cluster_id: 8,
    zone_name: 'Hotspot #8 - HDFC Bank ATM (Delhi Connaught)',
    risk_tier: 'CRITICAL',
    risk_score: 92.1,
    recipient: 'Rapid Intervention Patrol - Delhi NCR Cyber Unit',
    channel: 'SMS + Email'
  }
]

export default function NotificationLog() {
  const [notifications, setNotifications] = useState([])
  const [summary, setSummary] = useState({
    total_notifications: 0,
    critical_dispatches: 0,
    sms_dispatches: 0,
    email_dispatches: 0
  })
  const [totalRecords, setTotalRecords] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSimulating, setIsSimulating] = useState(false)
  const [successToast, setSuccessToast] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  // Filters & Search
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('ALL')
  const [riskTierFilter, setRiskTierFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const PAGE_LIMIT = 20

  const loadNotifications = useCallback(async () => {
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetchNotifications({
        search: search.trim() || undefined,
        channel: channelFilter,
        riskTier: riskTierFilter,
        limit: PAGE_LIMIT,
        offset: page * PAGE_LIMIT
      })
      setNotifications(res.data || [])
      setTotalRecords(res.total_records || 0)
      if (res.summary) {
        setSummary(res.summary)
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Failed to fetch notification log')
    } finally {
      setIsLoading(false)
    }
  }, [search, channelFilter, riskTierFilter, page])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  // Handle Triggering a Simulated High-Risk Broadcast
  const handleSimulateDispatch = async () => {
    setIsSimulating(true)
    setErrorMsg(null)
    try {
      const randomPreset = QUICK_SIMULATION_ZONES[Math.floor(Math.random() * QUICK_SIMULATION_ZONES.length)]
      const res = await simulateNotificationDispatch(randomPreset)
      setSuccessToast(`Live simulated alert broadcast dispatched to ${res.recipient}!`)
      setTimeout(() => setSuccessToast(null), 4000)
      await loadNotifications()
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Simulation dispatch failed')
    } finally {
      setIsSimulating(false)
    }
  }

  const getChannelBadge = (ch) => {
    if (ch.includes('SMS') && ch.includes('Email')) {
      return (
        <span className="inline-flex items-center gap-1 bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-semibold">
          <Phone className="w-3 h-3 text-purple-400" /> + <Mail className="w-3 h-3 text-purple-400" /> SMS & Email
        </span>
      )
    }
    if (ch.includes('SMS')) {
      return (
        <span className="inline-flex items-center gap-1 bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-semibold">
          <MessageSquare className="w-3 h-3 text-cyan-400" /> SMS Priority
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 bg-blue-500/15 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-semibold">
        <Mail className="w-3 h-3 text-blue-400" /> Email Dispatch
      </span>
    )
  }

  const getRiskBadge = (tier, score) => {
    if (tier === 'CRITICAL' || score >= 75) {
      return (
        <span className="inline-flex items-center gap-1 bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse"></span> CRITICAL ({score}/100)
        </span>
      )
    }
    if (tier === 'HIGH' || score >= 50) {
      return (
        <span className="inline-flex items-center gap-1 bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
          HIGH ({score}/100)
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-semibold">
        MEDIUM ({score}/100)
      </span>
    )
  }

  return (
    <div className="space-y-4">
      {/* 1. Header & Summary Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Notifications */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              TOTAL DISPATCHES
            </span>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {summary.total_notifications} Logs
            </div>
            <span className="text-[11px] text-slate-400">All Patrol Channels</span>
          </div>
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-blue-400">
            <Radio className="w-5 h-5" />
          </div>
        </div>

        {/* Critical Alerts Dispatched */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              CRITICAL DISPATCHES
            </span>
            <div className="text-2xl font-bold font-mono text-rose-400 mt-1 flex items-center gap-1.5">
              {summary.critical_dispatches}
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
            </div>
            <span className="text-[11px] text-slate-400">Risk Score &ge; 75</span>
          </div>
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        {/* SMS Dispatches */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              SMS PUSH DISPATCHES
            </span>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
              {summary.sms_dispatches} Sent
            </div>
            <span className="text-[11px] text-slate-400">Direct Cellular Alerts</span>
          </div>
          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Email Dispatches */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              EMAIL DISPATCHES
            </span>
            <div className="text-2xl font-bold font-mono text-purple-400 mt-1">
              {summary.email_dispatches} Sent
            </div>
            <span className="text-[11px] text-slate-400">Official Secure Inboxes</span>
          </div>
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-400">
            <Mail className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Success / Error Alerts */}
      {successToast && (
        <div className="p-3 bg-emerald-500/15 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold">{successToast}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400">DISPATCHED (SIMULATED)</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. Tactical Notification Log Table Card */}
      <div className="bg-slate-900/95 border-2 border-slate-700/80 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-white/10 overflow-hidden">
        {/* Table Toolbar Controls */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
              <Bell className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                TACTICAL NOTIFICATION DISPATCH LOGS
              </h2>
              <p className="text-[11px] text-slate-400">
                Automated broadcast stream triggered on High/Critical risk surges
              </p>
            </div>
          </div>

          {/* Search, Filter & Simulate Broadcast Button */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search recipient, zone, alert..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
                className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-44 sm:w-56"
              />
            </div>

            {/* Channel Filter */}
            <select
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value)
                setPage(0)
              }}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="ALL">All Channels</option>
              <option value="SMS">SMS Only</option>
              <option value="Email">Email Only</option>
              <option value="SMS + Email">SMS + Email</option>
            </select>

            {/* Risk Tier Filter */}
            <select
              value={riskTierFilter}
              onChange={(e) => {
                setRiskTierFilter(e.target.value)
                setPage(0)
              }}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="ALL">All Risk Tiers</option>
              <option value="CRITICAL">Critical (&ge;75)</option>
              <option value="HIGH">High (&ge;50)</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={loadNotifications}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-slate-700 cursor-pointer"
              title="Refresh Logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
            </button>

            {/* Simulate Broadcast Button */}
            <button
              onClick={handleSimulateDispatch}
              disabled={isSimulating}
              className="bg-rose-600 hover:bg-rose-500 text-white font-semibold px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 shadow cursor-pointer active:scale-95 disabled:opacity-50"
              title="Trigger simulated high-risk dispatch broadcast"
            >
              {isSimulating ? (
                <>
                  <span className="animate-spin">⟳</span>
                  <span>Broadcasting...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>Simulate Alert Dispatch</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Notification Stream Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Recipient Unit / Official</th>
                <th className="py-3 px-4">Dispatch Channel</th>
                <th className="py-3 px-4">Target Hotspot & Risk</th>
                <th className="py-3 px-4">Broadcast Payload Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {notifications.length === 0 && !isLoading && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500 font-mono text-xs">
                    No notification dispatch records match the selected criteria.
                  </td>
                </tr>
              )}

              {notifications.map((n) => (
                <tr key={n.id} className="hover:bg-slate-800/40 transition">
                  {/* Status Badge */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-mono font-semibold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/50">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      {n.status}
                    </span>
                  </td>

                  {/* Timestamp */}
                  <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-300 text-[11px]">
                    <div className="flex items-center gap-1 text-slate-300">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{n.timestamp}</span>
                    </div>
                  </td>

                  {/* Recipient */}
                  <td className="py-3 px-4 font-semibold text-white">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{n.recipient}</span>
                    </div>
                  </td>

                  {/* Channel */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    {getChannelBadge(n.channel)}
                  </td>

                  {/* Target Zone & Risk */}
                  <td className="py-3 px-4 whitespace-nowrap space-y-1">
                    <div className="font-bold text-slate-200 text-xs">
                      {n.zone_name}
                    </div>
                    <div>
                      {getRiskBadge(n.risk_tier, n.risk_score)}
                    </div>
                  </td>

                  {/* Message Preview */}
                  <td className="py-3 px-4 text-slate-300 text-[11px] max-w-md">
                    <div className="bg-slate-950/80 p-2 rounded border border-slate-800/80 font-mono text-[10px] text-slate-300 leading-relaxed">
                      {n.message_preview}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <div className="font-mono text-[11px]">
            Showing <strong className="text-white">{notifications.length}</strong> of{' '}
            <strong className="text-white">{totalRecords}</strong> notifications
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <span className="font-mono text-[11px] px-2">Page {page + 1}</span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={(page + 1) * PAGE_LIMIT >= totalRecords}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
