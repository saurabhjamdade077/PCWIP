import React, { useState } from 'react'
import { 
  AlertTriangle, 
  CheckCircle2, 
  MapPin, 
  ShieldAlert, 
  Clock, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  UserCheck
} from 'lucide-react'

export default function AlertsSidebar({ 
  alerts, 
  onAcknowledge, 
  onFocusLocation, 
  isLoading 
}) {
  const [activeTab, setActiveTab] = useState('ACTIVE')
  const [acknowledgingId, setAcknowledgingId] = useState(null)
  const [officerName, setOfficerName] = useState('Duty Officer (Cyber Cell)')

  const filteredAlerts = alerts.filter(a => {
    if (activeTab === 'ACTIVE') return a.status === 'ACTIVE'
    return a.status === 'ACKNOWLEDGED'
  })

  const handleAckClick = async (alertId) => {
    setAcknowledgingId(alertId)
    try {
      await onAcknowledge(alertId, officerName)
    } finally {
      setAcknowledgingId(null)
    }
  }

  const formatCurrency = (val) => {
    if (!val) return '₹0'
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`
    return `₹${val.toLocaleString('en-IN')}`
  }

  const activeCount = alerts.filter(a => a.status === 'ACTIVE').length
  const ackCount = alerts.filter(a => a.status === 'ACKNOWLEDGED').length

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col h-full shadow-sm overflow-hidden">
      {/* Sidebar Header */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="relative">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            {activeCount > 0 && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
            )}
          </div>
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">
            High-Risk Tactical Alerts
          </h2>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]">
          <button
            onClick={() => setActiveTab('ACTIVE')}
            className={`px-2.5 py-1 rounded-md transition font-medium ${
              activeTab === 'ACTIVE'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            onClick={() => setActiveTab('ACKNOWLEDGED')}
            className={`px-2.5 py-1 rounded-md transition font-medium ${
              activeTab === 'ACKNOWLEDGED'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Resolved ({ackCount})
          </button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[580px]">
        {filteredAlerts.length === 0 ? (
          <div className="text-center py-10 px-4 text-slate-500 text-xs">
            <CheckCircle2 className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-60" />
            <p>No {activeTab.toLowerCase()} alerts matching current threshold.</p>
          </div>
        ) : (
          filteredAlerts.map(alert => {
            const isCritical = alert.risk_tier === 'CRITICAL' || alert.risk_score >= 75
            const isAck = alert.status === 'ACKNOWLEDGED'

            return (
              <div
                key={alert.id}
                className={`rounded-lg border p-3 transition relative ${
                  isCritical 
                    ? 'bg-rose-950/20 border-rose-900/40 hover:border-rose-700/60' 
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Alert Title & Tier */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                        isCritical 
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}>
                        {alert.risk_tier} ({alert.risk_score})
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        Node #{alert.cluster_id}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-white mt-1">
                      {alert.title}
                    </h3>
                  </div>

                  <button
                    onClick={() => onFocusLocation([alert.centroid_lat, alert.centroid_lng], 13)}
                    className="text-slate-400 hover:text-cyan-400 transition p-1 bg-slate-900 rounded border border-slate-800"
                    title="Focus on Map"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-2 my-2.5 text-[11px] bg-slate-900/60 p-2 rounded border border-slate-800/80 font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px]">INCIDENTS</span>
                    <strong className="text-slate-200">{alert.complaint_count} cases</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">TOTAL FRAUD</span>
                    <strong className="text-amber-300">{formatCurrency(alert.total_fraud_amount)}</strong>
                  </div>
                </div>

                {/* Footer / Action */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1 text-[10px]">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {alert.created_at ? alert.created_at.split(' ')[0] : 'Today'}
                  </span>

                  {!isAck ? (
                    <button
                      onClick={() => handleAckClick(alert.id)}
                      disabled={acknowledgingId === alert.id}
                      className="inline-flex items-center gap-1 bg-rose-600/90 hover:bg-rose-600 text-white px-2.5 py-1 rounded text-xs font-medium transition active:scale-95 disabled:opacity-50"
                    >
                      {acknowledgingId === alert.id ? (
                        <span className="inline-block animate-spin">⟳</span>
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Acknowledge</span>
                    </button>
                  ) : (
                    <span className="text-emerald-400 text-[10px] font-mono flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> {alert.acknowledged_by || 'Acknowledged'}
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
