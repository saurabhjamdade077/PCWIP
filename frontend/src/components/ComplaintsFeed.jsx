import React, { useState } from 'react'
import { Database, ChevronLeft, ChevronRight, MapPin, Tag, Shield } from 'lucide-react'

export default function ComplaintsFeed({ complaintsData, onFocusLocation, page, setPage, limit }) {
  const data = complaintsData?.data || []
  const total = complaintsData?.filtered_records || 0
  const totalPages = Math.ceil(total / limit) || 1

  const formatCurrency = (val) => {
    if (!val) return '₹0'
    return `₹${val.toLocaleString('en-IN')}`
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Resolved':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
      case 'Under Investigation':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    }
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col">
      {/* Feed Header */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Database className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">
            Incident Telemetry Feed (Live Complaints)
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Showing {data.length} of {total.toLocaleString('en-IN')} cases
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/40 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              <th className="py-2.5 px-3">Complaint ID</th>
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3">Fraud Type</th>
              <th className="py-2.5 px-3">Amount</th>
              <th className="py-2.5 px-3">Victim Location</th>
              <th className="py-2.5 px-3">Withdrawal Node</th>
              <th className="py-2.5 px-3">Channel</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
            {data.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-8 text-slate-500 text-xs font-sans">
                  No incident records found matching active filter criteria.
                </td>
              </tr>
            ) : (
              data.map((c) => (
                <tr key={c.complaint_id} className="hover:bg-slate-800/40 transition">
                  <td className="py-2 px-3 font-semibold text-slate-200">
                    {c.complaint_id}
                  </td>
                  <td className="py-2 px-3 text-slate-400">
                    {c.timestamp}
                  </td>
                  <td className="py-2 px-3 font-sans text-slate-200">
                    {c.fraud_type}
                  </td>
                  <td className="py-2 px-3 font-bold text-amber-300">
                    {formatCurrency(c.fraud_amount)}
                  </td>
                  <td className="py-2 px-3 text-slate-400">
                    {c.victim_lat.toFixed(3)}, {c.victim_lng.toFixed(3)}
                  </td>
                  <td className="py-2 px-3 text-slate-400">
                    {c.withdrawal_lat.toFixed(3)}, {c.withdrawal_lng.toFixed(3)}
                  </td>
                  <td className="py-2 px-3 font-sans text-cyan-300">
                    {c.withdrawal_type}
                  </td>
                  <td className="py-2 px-3 font-sans">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusBadge(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      onClick={() => onFocusLocation([c.withdrawal_lat, c.withdrawal_lng], 13)}
                      className="text-slate-400 hover:text-cyan-400 transition p-1 bg-slate-950 rounded border border-slate-800"
                      title="Inspect on Map"
                    >
                      <MapPin className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs">
        <span className="text-slate-400 text-[11px] font-mono">
          Page {page + 1} of {totalPages}
        </span>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPage(p => (p + 1 < totalPages ? p + 1 : p))}
            disabled={page + 1 >= totalPages}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
