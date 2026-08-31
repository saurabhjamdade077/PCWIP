import React, { useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import RiskMap from './components/RiskMap'
import AlertsSidebar from './components/AlertsSidebar'
import PredictionPanel from './components/PredictionPanel'
import ComplaintsFeed from './components/ComplaintsFeed'
import LoginPage from './components/LoginPage'
import UserManagement from './components/UserManagement'
import NotificationLog from './components/NotificationLog'
import { AuthProvider, useAuth } from './context/AuthContext'
import { 
  fetchHealth, 
  fetchHeatmap, 
  fetchAlerts, 
  fetchComplaints, 
  acknowledgeAlert 
} from './api'
import { 
  Layers, 
  ShieldCheck, 
  MapPin, 
  AlertTriangle, 
  Cpu, 
  Database,
  Users,
  Bell
} from 'lucide-react'

// City center coordinate mapping for quick map refocus
const CITY_COORDS = {
  'ALL': { center: [20.5937, 78.9629], zoom: 5 },
  'pune': { center: [18.5204, 73.8567], zoom: 12 },
  'mumbai': { center: [19.0760, 72.8777], zoom: 11 },
  'delhi': { center: [28.6139, 77.2090], zoom: 11 },
  'bengaluru': { center: [12.9716, 77.5946], zoom: 11 },
  'hyderabad': { center: [17.3850, 78.4867], zoom: 11 }
}

function MainDashboard() {
  const { user, isAdmin } = useAuth()

  // Global State
  const [backendOnline, setBackendOnline] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  // Data States
  const [heatmapData, setHeatmapData] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [complaintsData, setComplaintsData] = useState(null)

  // Map & Prediction Focus States (Default: India Center)
  const [focusCoords, setFocusCoords] = useState([20.5937, 78.9629])
  const [focusZoom, setFocusZoom] = useState(5)
  const [activePrediction, setActivePrediction] = useState(null)
  
  // Navigation Tabs: 'INTELLIGENCE' | 'FEED' | 'USERS' (Admin Only)
  const [activeTab, setActiveTab] = useState('INTELLIGENCE')

  // Filter States
  const [filters, setFilters] = useState({
    city: 'ALL',
    fraudType: 'ALL',
    status: 'ALL',
    startDate: '',
    endDate: ''
  })

  // Pagination for Complaints Feed
  const [page, setPage] = useState(0)
  const PAGE_LIMIT = 25

  // KPI Summary Statistics
  const [stats, setStats] = useState({
    totalComplaints: 3500,
    totalFraudAmount: 114850550,
    avgFraudAmount: 32814,
    activeAlerts: 0,
    acknowledgedAlerts: 0,
    totalClusters: 16
  })

  // Load / Refresh Data from Backend API
  const loadAllData = useCallback(async () => {
    setIsRefreshing(true)
    try {
      // 1. Health check
      const health = await fetchHealth()
      setBackendOnline(!!health)

      // 2. Fetch Heatmap GeoJSON
      const heatmap = await fetchHeatmap()
      setHeatmapData(heatmap)

      // 3. Fetch Alerts
      const alertsRes = await fetchAlerts(0.0)
      const allAlerts = alertsRes.alerts || []
      setAlerts(allAlerts)

      // 4. Fetch Complaints
      const complaintsRes = await fetchComplaints({
        city: filters.city,
        fraudType: filters.fraudType,
        status: filters.status,
        startDate: filters.startDate,
        endDate: filters.endDate,
        limit: PAGE_LIMIT,
        offset: page * PAGE_LIMIT
      })
      setComplaintsData(complaintsRes)

      // 5. Update KPI stats
      const activeAlertsCount = allAlerts.filter(a => a.status === 'ACTIVE').length
      const ackAlertsCount = allAlerts.filter(a => a.status === 'ACKNOWLEDGED').length
      const totalAmount = allAlerts.reduce((sum, a) => sum + (a.total_fraud_amount || 0), 0)

      setStats({
        totalComplaints: complaintsRes.total_records || 3500,
        totalFraudAmount: totalAmount > 0 ? totalAmount : 114850550,
        avgFraudAmount: complaintsRes.total_records ? (totalAmount / complaintsRes.total_records) : 32814,
        activeAlerts: activeAlertsCount,
        acknowledgedAlerts: ackAlertsCount,
        totalClusters: heatmap?.summary?.total_clusters || 16
      })

      setLastUpdated(new Date())
    } catch (err) {
      console.error('Error loading dashboard data:', err)
      setBackendOnline(false)
    } finally {
      setIsRefreshing(false)
    }
  }, [filters, page])

  // Initial load and polling
  useEffect(() => {
    loadAllData()
    const interval = setInterval(loadAllData, 20000)
    return () => clearInterval(interval)
  }, [loadAllData])

  // Handle City Filter change -> re-center map
  useEffect(() => {
    if (CITY_COORDS[filters.city]) {
      setFocusCoords(CITY_COORDS[filters.city].center)
      setFocusZoom(CITY_COORDS[filters.city].zoom)
    }
  }, [filters.city])

  // Acknowledge Alert Handler
  const handleAcknowledgeAlert = async (alertId, officer) => {
    await acknowledgeAlert(alertId, officer || user?.full_name || 'LEA Officer', 'Alert verified by Tactical Intervention Unit')
    const alertsRes = await fetchAlerts(0.0)
    setAlerts(alertsRes.alerts || [])
  }

  // Handle Location Focus from Alerts or Prediction
  const handleFocusLocation = (coords, zoom = 13) => {
    setActiveTab('INTELLIGENCE')
    setFocusCoords(coords)
    setFocusZoom(zoom)
  }

  // Handle Prediction Success
  const handlePredictionSuccess = (pred) => {
    setActivePrediction(pred)
    if (pred.predicted_withdrawal_lat && pred.predicted_withdrawal_lng) {
      setFocusCoords([pred.predicted_withdrawal_lat, pred.predicted_withdrawal_lng])
      setFocusZoom(12)
    }
  }

  // Reset Filters
  const handleResetFilters = () => {
    setFilters({
      city: 'ALL',
      fraudType: 'ALL',
      status: 'ALL',
      startDate: '',
      endDate: ''
    })
    setPage(0)
    setFocusCoords([20.5937, 78.9629])
    setFocusZoom(5)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* 1. Header & Global KPIs */}
      <Header
        stats={stats}
        backendOnline={backendOnline}
        isRefreshing={isRefreshing}
        onRefresh={loadAllData}
        lastUpdated={lastUpdated}
      />

      {/* 2. Main Dashboard Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-4">
        {/* Filter Controls Bar (Visible on Intelligence & Feed tabs) */}
        {activeTab !== 'USERS' && activeTab !== 'NOTIFICATIONS' && (
          <FilterBar
            filters={filters}
            setFilters={setFilters}
            onReset={handleResetFilters}
            filteredCount={complaintsData?.filtered_records || 0}
            totalCount={complaintsData?.total_records || 3500}
          />
        )}

        {/* Navigation Switcher Tabs (Role-Aware) */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2 gap-2">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            {/* Tab 1: Spatial Intelligence */}
            <button
              onClick={() => setActiveTab('INTELLIGENCE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition cursor-pointer ${
                activeTab === 'INTELLIGENCE'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Spatial Intelligence & Hotspots</span>
            </button>

            {/* Tab 2: Complaints Feed */}
            <button
              onClick={() => setActiveTab('FEED')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition cursor-pointer ${
                activeTab === 'FEED'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Telemetry Feed ({complaintsData?.filtered_records || 0})</span>
            </button>

            {/* Tab 3: Tactical Notification Log */}
            <button
              onClick={() => setActiveTab('NOTIFICATIONS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition cursor-pointer ${
                activeTab === 'NOTIFICATIONS'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Bell className="w-3.5 h-3.5 text-rose-400" />
              <span>Notification Log</span>
            </button>

            {/* Tab 4: User Management (Admin Only) */}
            {isAdmin && (
              <button
                onClick={() => setActiveTab('USERS')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition cursor-pointer ${
                  activeTab === 'USERS'
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm font-bold'
                    : 'text-purple-400/80 hover:text-purple-200 hover:bg-purple-950/40'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-purple-400" />
                <span>User Management (Admin)</span>
              </button>
            )}
          </div>

          <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2">
            <span>ROLE: <strong className="text-slate-300 uppercase">{user?.role}</strong></span>
            <span>&bull;</span>
            <span>CLEARANCE: <strong className="text-emerald-400">LEVEL-3</strong></span>
          </div>
        </div>

        {/* Tab 1: Spatial Map + Alerts + Predictor */}
        {activeTab === 'INTELLIGENCE' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 8 Cols: Geospatial Heatmap */}
            <div className="lg:col-span-8 w-full relative overflow-hidden" style={{ height: '620px', minHeight: '620px' }}>
              <RiskMap
                heatmapData={heatmapData}
                focusCoords={focusCoords}
                focusZoom={focusZoom}
                activePrediction={activePrediction}
                selectedCity={filters.city}
              />
            </div>

            {/* Right 4 Cols: Active Tactical Alerts Sidebar */}
            <div className="lg:col-span-4 w-full relative overflow-hidden" style={{ height: '620px', minHeight: '620px' }}>
              <AlertsSidebar
                alerts={alerts}
                onAcknowledge={handleAcknowledgeAlert}
                onFocusLocation={handleFocusLocation}
                isLoading={isRefreshing}
              />
            </div>

            {/* Bottom 12 Cols: Prediction Tool & Analysis */}
            <div className="lg:col-span-12">
              <PredictionPanel
                onPredictionSuccess={handlePredictionSuccess}
                onFocusMap={handleFocusLocation}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Live Complaints Feed Table */}
        {activeTab === 'FEED' && (
          <div className="space-y-4">
            <ComplaintsFeed
              complaintsData={complaintsData}
              onFocusLocation={handleFocusLocation}
              page={page}
              setPage={setPage}
              limit={PAGE_LIMIT}
            />
          </div>
        )}

        {/* Tab 3: Tactical Notification Log */}
        {activeTab === 'NOTIFICATIONS' && (
          <div className="space-y-4">
            <NotificationLog />
          </div>
        )}

        {/* Tab 4: Admin User Management (Admin Only) */}
        {activeTab === 'USERS' && isAdmin && (
          <div className="space-y-4">
            <UserManagement />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-3.5 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between max-w-7xl w-full mx-auto">
        <div className="flex items-center space-x-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          <span>PCWIP — Predictive Cybercrime Withdrawal Intelligence Platform</span>
        </div>
        <div className="mt-2 sm:mt-0 font-mono text-[11px] text-slate-500">
          AUTHORIZED SESSION &bull; USER: {user?.username} ({user?.badge_number})
        </div>
      </footer>
    </div>
  )
}

function AppContent() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#06090f] flex items-center justify-center text-slate-300 font-mono text-xs">
        <div className="flex items-center space-x-3">
          <span className="animate-spin text-cyan-400">⟳</span>
          <span>INITIALIZING PCWIP SECURE SESSION...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return <MainDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
