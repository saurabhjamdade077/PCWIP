import React, { useState, useEffect } from 'react'
import { 
  Users, 
  ShieldCheck, 
  UserCheck, 
  Key, 
  ShieldAlert, 
  Lock, 
  BadgeCheck,
  Building2,
  RefreshCw,
  Search
} from 'lucide-react'
import { fetchSystemUsers } from '../api'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [errorMsg, setErrorMsg] = useState(null)

  const loadUsers = async () => {
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const data = await fetchSystemUsers()
      setUsers(data || [])
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Failed to load user directory')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const filteredUsers = users.filter(u => 
    u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.badge_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.unit?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const adminCount = users.filter(u => u.role === 'Admin').length
  const officerCount = users.filter(u => u.role === 'LEA Officer').length

  return (
    <div className="space-y-4">
      {/* Header & KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              TOTAL AUTHORIZED PERSONNEL
            </span>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {users.length} Users
            </div>
            <span className="text-[11px] text-slate-400">All Cyber Cell Nodes</span>
          </div>
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              LEA FIELD OFFICERS
            </span>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
              {officerCount} Officers
            </div>
            <span className="text-[11px] text-slate-400">Tactical Patrol & Response</span>
          </div>
          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
              SYSTEM ADMINISTRATORS
            </span>
            <div className="text-2xl font-bold font-mono text-purple-400 mt-1">
              {adminCount} Admins
            </div>
            <span className="text-[11px] text-slate-400">Root & Policy Control</span>
          </div>
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* User Directory Table Card */}
      <div className="bg-slate-900/95 border-2 border-slate-700/80 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-white/10 overflow-hidden">
        {/* Table Controls */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              USER ACCESS DIRECTORY & SECURITY CLEARANCE
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search name, badge, unit..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 w-48 sm:w-64"
              />
            </div>

            <button
              onClick={loadUsers}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-slate-700"
              title="Refresh Directory"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="m-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Officer / Administrator</th>
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Security Role</th>
                <th className="py-3 px-4">Badge Number</th>
                <th className="py-3 px-4">Command Unit / Division</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Provisioned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filteredUsers.map((u) => {
                const isAdmin = u.role === 'Admin'

                return (
                  <tr key={u.username} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${isAdmin ? 'bg-purple-500/15 text-purple-300' : 'bg-cyan-500/15 text-cyan-300'}`}>
                        {isAdmin ? <ShieldAlert className="w-3.5 h-3.5" /> : <BadgeCheck className="w-3.5 h-3.5" />}
                      </div>
                      <span>{u.full_name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      @{u.username}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                        isAdmin 
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' 
                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {u.badge_number}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {u.unit}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-medium">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span> {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                      {u.created_at}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
