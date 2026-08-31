import React from 'react'
import { Filter, RotateCcw, MapPin, Tag, Calendar, ShieldCheck } from 'lucide-react'

const CITIES = [
  { value: 'ALL', label: 'All India (All Cities)' },
  { value: 'pune', label: 'Pune' },
  { value: 'mumbai', label: 'Mumbai' },
  { value: 'delhi', label: 'Delhi NCR' },
  { value: 'bengaluru', label: 'Bengaluru' },
  { value: 'hyderabad', label: 'Hyderabad' }
]

const FRAUD_TYPES = [
  { value: 'ALL', label: 'All Fraud Types' },
  { value: 'UPI Fraud', label: 'UPI Fraud' },
  { value: 'OTP Fraud', label: 'OTP Fraud' },
  { value: 'Phishing', label: 'Phishing' },
  { value: 'Loan App Fraud', label: 'Loan App Fraud' },
  { value: 'Fake Investment', label: 'Fake Investment' }
]

const STATUSES = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'Under Investigation', label: 'Under Investigation' },
  { value: 'Reported', label: 'Reported' },
  { value: 'Resolved', label: 'Resolved' }
]

export default function FilterBar({ filters, setFilters, onReset, filteredCount, totalCount }) {
  const handleChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const isFiltered = 
    filters.city !== 'ALL' || 
    filters.fraudType !== 'ALL' || 
    filters.status !== 'ALL' || 
    filters.startDate || 
    filters.endDate

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
          <Filter className="w-4 h-4 text-cyan-400" />
          <span className="tracking-wide uppercase text-[11px]">Intelligence Filter Engine</span>
          {isFiltered && (
            <span className="text-[10px] font-mono bg-cyan-500/10 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">
              Active Filters
            </span>
          )}
        </div>

        <div className="flex items-center space-x-3 text-xs text-slate-400">
          <span className="font-mono text-slate-300">
            Showing <strong className="text-white">{filteredCount.toLocaleString('en-IN')}</strong> of {totalCount.toLocaleString('en-IN')} records
          </span>
          {isFiltered && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition bg-slate-800 px-2.5 py-1 rounded text-[11px] border border-slate-700"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* City Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-blue-400" /> City / Region
          </label>
          <select
            value={filters.city}
            onChange={(e) => handleChange('city', e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition cursor-pointer"
          >
            {CITIES.map(c => (
              <option key={c.value} value={c.value} className="bg-slate-900 text-slate-200">
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Fraud Type Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
            <Tag className="w-3 h-3 text-amber-400" /> Fraud Category
          </label>
          <select
            value={filters.fraudType}
            onChange={(e) => handleChange('fraudType', e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition cursor-pointer"
          >
            {FRAUD_TYPES.map(f => (
              <option key={f.value} value={f.value} className="bg-slate-900 text-slate-200">
                {f.label}
              </option>
            ))}
          </select>
        </div>

        {/* Case Status Filter */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" /> Case Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => handleChange('status', e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition cursor-pointer"
          >
            {STATUSES.map(s => (
              <option key={s.value} value={s.value} className="bg-slate-900 text-slate-200">
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range Quick Selector */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-purple-400" /> Date Window
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => handleChange('startDate', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
              placeholder="From"
            />
            <input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => handleChange('endDate', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
              placeholder="To"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
