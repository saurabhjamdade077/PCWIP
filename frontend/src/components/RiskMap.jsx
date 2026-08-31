import React, { useEffect, useRef, useState } from 'react'
import { 
  MapContainer, 
  TileLayer, 
  CircleMarker, 
  Circle, 
  Popup, 
  Tooltip,
  Marker, 
  Polyline, 
  useMap 
} from 'react-leaflet'
import { 
  ShieldAlert, 
  Zap, 
  Layers, 
  Maximize2,
  Navigation,
  RotateCcw,
  MapPin,
  Eye
} from 'lucide-react'
import L from 'leaflet'

// Available Tile Providers
const TILE_PROVIDERS = {
  dark: {
    name: 'Tactical Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap'
  },
  osm: {
    name: 'Street View',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  },
  satellite: {
    name: 'Satellite Intel',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics'
  }
}

const INDIA_CENTER = [20.5937, 78.9629]
const INDIA_DEFAULT_ZOOM = 5

// Controller: Handles mounting, size invalidation, flyTo, and fitBounds
function MapController({ center, zoom, features, triggerFitAll, triggerResetIndia }) {
  const map = useMap()
  const isInitialMount = useRef(true)

  // 1. Critical Size Invalidation & Initial Centering on India
  useEffect(() => {
    // Invalidate immediately and in intervals to stabilize Leaflet canvas
    map.invalidateSize()
    map.setView(INDIA_CENTER, INDIA_DEFAULT_ZOOM, { animate: false })

    const t1 = setTimeout(() => {
      map.invalidateSize()
      map.setView(INDIA_CENTER, INDIA_DEFAULT_ZOOM, { animate: false })
    }, 150)

    const t2 = setTimeout(() => {
      map.invalidateSize()
    }, 500)

    const handleResize = () => {
      map.invalidateSize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      window.removeEventListener('resize', handleResize)
    }
  }, [map])

  // 2. Smooth FlyTo when focus coordinates change after mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }
    if (center && center.length === 2 && !isNaN(center[0]) && !isNaN(center[1])) {
      map.flyTo(center, zoom || 11, { duration: 1.2, easeLinearity: 0.25 })
    }
  }, [center, zoom, map])

  // 3. Fit bounds to all cluster points
  useEffect(() => {
    if (triggerFitAll > 0 && features && features.length > 0) {
      const latLngs = features.map(f => [f.geometry.coordinates[1], f.geometry.coordinates[0]])
      const bounds = L.latLngBounds(latLngs)
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 11, animate: true })
    }
  }, [triggerFitAll, features, map])

  // 4. Reset directly to India View
  useEffect(() => {
    if (triggerResetIndia > 0) {
      map.flyTo(INDIA_CENTER, INDIA_DEFAULT_ZOOM, { duration: 1.0 })
    }
  }, [triggerResetIndia, map])

  return null
}

// Custom Leaflet DivIcon for Victim Marker
const victimIcon = L.divIcon({
  className: 'custom-victim-pin',
  html: `
    <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 34px; height: 34px;">
      <div style="position: absolute; width: 28px; height: 28px; background: rgba(6, 182, 212, 0.35); border: 2px solid #06b6d4; border-radius: 50%;"></div>
      <div style="width: 12px; height: 12px; background: #06b6d4; border-radius: 50%; box-shadow: 0 0 12px #06b6d4; border: 2px solid #fff;"></div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17]
})

// Custom Leaflet DivIcon for Predicted Withdrawal Marker
const predictedTargetIcon = L.divIcon({
  className: 'custom-target-pin',
  html: `
    <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">
      <div class="radar-ping" style="position: absolute; width: 36px; height: 36px; background: rgba(239, 68, 68, 0.4); border: 2px solid #ef4444; border-radius: 50%;"></div>
      <div style="width: 14px; height: 14px; background: #ef4444; border-radius: 50%; box-shadow: 0 0 14px #ef4444; border: 2px solid #fff;"></div>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 20]
})

export default function RiskMap({ 
  heatmapData, 
  focusCoords, 
  focusZoom, 
  activePrediction,
  selectedCity 
}) {
  const mapRef = useRef(null)
  const [tileMode, setTileMode] = useState('dark')
  const [triggerFitAll, setTriggerFitAll] = useState(0)
  const [triggerResetIndia, setTriggerResetIndia] = useState(0)

  // Color mapping by Risk Tier / Score
  const getClusterColor = (score, tier) => {
    if (tier === 'CRITICAL' || score >= 75) return '#ef4444' // Red
    if (tier === 'HIGH' || score >= 50) return '#f97316'     // Orange
    if (tier === 'MEDIUM' || score >= 30) return '#f59e0b'   // Amber
    return '#10b981'                                         // Emerald
  }

  const formatCurrency = (val) => {
    if (!val) return '₹0'
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`
    return `₹${val.toLocaleString('en-IN')}`
  }

  const features = heatmapData?.features || []

  return (
    <div 
      className="w-full rounded-2xl border-2 border-slate-700/80 bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-white/10 flex flex-col relative overflow-hidden"
      style={{ height: '620px', minHeight: '620px', maxHeight: '620px', position: 'relative', overflow: 'hidden' }}
    >
      {/* 1. Structured Tactical Header Bar (Distinct Visual Separation) */}
      <div 
        className="bg-slate-950 px-4 py-3 border-b-2 border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 relative z-20"
        style={{ minHeight: '58px' }}
      >
        {/* Left: Title, Hotspot Count & Legend */}
        <div className="flex items-center space-x-3 flex-wrap gap-y-1.5">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
              <Layers className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-white tracking-wider uppercase font-mono">
                GEOSPATIAL WITHDRAWAL HOTSPOTS
              </span>
              <span className="ml-2 text-[10px] font-mono bg-cyan-500/15 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30 font-semibold">
                {features.length} ACTIVE CLUSTERS
              </span>
            </div>
          </div>

          {/* Legend Badges */}
          <div className="flex items-center space-x-2 text-[11px] text-slate-400 pl-2 border-l border-slate-800">
            <span className="inline-flex items-center gap-1 bg-red-950/40 text-red-300 px-2 py-0.5 rounded border border-red-800/50 font-mono text-[10px]">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span> Critical (&ge;75)
            </span>
            <span className="inline-flex items-center gap-1 bg-orange-950/40 text-orange-300 px-2 py-0.5 rounded border border-orange-800/50 font-mono text-[10px]">
              <span className="h-2 w-2 rounded-full bg-orange-500"></span> High (&ge;50)
            </span>
            <span className="inline-flex items-center gap-1 bg-amber-950/40 text-amber-300 px-2 py-0.5 rounded border border-amber-800/50 font-mono text-[10px]">
              <span className="h-2 w-2 rounded-full bg-amber-400"></span> Medium (&ge;30)
            </span>
          </div>
        </div>

        {/* Right: Map Layer Switcher & View Actions */}
        <div className="flex items-center space-x-2">
          {/* Layer Selector */}
          <div className="bg-slate-900 p-1 rounded-lg border border-slate-800 flex items-center space-x-1 text-xs">
            {Object.entries(TILE_PROVIDERS).map(([key, provider]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTileMode(key)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                  tileMode === key
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {provider.name}
              </button>
            ))}
          </div>

          {/* Fit All Hotspots Button */}
          <button
            type="button"
            onClick={() => setTriggerFitAll(prev => prev + 1)}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-800 transition flex items-center gap-1 text-[11px] font-medium"
            title="Fit all hotspot clusters in view"
          >
            <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Fit All</span>
          </button>

          {/* Reset to India Center Button */}
          <button
            type="button"
            onClick={() => setTriggerResetIndia(prev => prev + 1)}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-800 transition flex items-center gap-1 text-[11px] font-medium"
            title="Reset map view to India"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">India View</span>
          </button>
        </div>
      </div>

      {/* 2. Map Canvas Viewport (Strict containment, no bleed) */}
      <div 
        className="relative w-full flex-1 bg-[#070a10] overflow-hidden"
        style={{ position: 'relative', width: '100%', height: 'calc(620px - 58px)', overflow: 'hidden' }}
      >
        {/* Active Prediction Banner (Floating inside bottom-left of map canvas) */}
        {activePrediction && (
          <div className="absolute bottom-4 left-4 z-[400] bg-slate-950/95 backdrop-blur-md px-4 py-3 rounded-xl border-2 border-rose-500/60 shadow-[0_10px_30px_rgba(0,0,0,0.9)] max-w-sm pointer-events-auto">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="flex items-center gap-1.5 text-rose-400 font-bold text-xs font-mono">
                <Zap className="w-4 h-4 text-rose-400 animate-pulse" /> PREDICTED CASHOUT TARGET
              </span>
              <span className="text-[10px] font-mono bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded border border-rose-500/40 font-bold">
                {activePrediction.confidence_score}% CONFIDENCE
              </span>
            </div>
            <div className="text-[11px] text-slate-300 space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Target Node:</span>
                <strong className="text-white">Hotspot #{activePrediction.cluster_id} [{activePrediction.risk_tier}]</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Distance from Victim:</span>
                <strong className="text-cyan-300">{activePrediction.distance_from_victim_km} km</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Expected Method:</span>
                <span className="text-amber-300 font-sans font-medium">{activePrediction.top_withdrawal_type}</span>
              </div>
            </div>
          </div>
        )}

        {/* Leaflet Map */}
        <MapContainer
          center={INDIA_CENTER}
          zoom={INDIA_DEFAULT_ZOOM}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%', position: 'relative', overflow: 'hidden' }}
          className="h-full w-full"
          ref={mapRef}
        >
          <MapController 
            center={focusCoords} 
            zoom={focusZoom} 
            features={features}
            triggerFitAll={triggerFitAll}
            triggerResetIndia={triggerResetIndia}
          />

          {/* Tile Layer */}
          <TileLayer
            attribution={TILE_PROVIDERS[tileMode].attribution}
            url={TILE_PROVIDERS[tileMode].url}
            maxZoom={19}
          />

          {/* 1. Hotspot Clusters Circles */}
          {features.map((f, idx) => {
            const coords = [f.geometry.coordinates[1], f.geometry.coordinates[0]] // [lat, lng]
            const p = f.properties
            const color = getClusterColor(p.risk_score, p.risk_tier)
            const radiusMeters = Math.max(1200, (p.radius_km || 1.8) * 1000)

            return (
              <React.Fragment key={`cluster-${p.cluster_id || idx}`}>
                {/* Outer Spread Area */}
                <Circle
                  center={coords}
                  radius={radiusMeters}
                  pathOptions={{
                    color: color,
                    fillColor: color,
                    fillOpacity: 0.16,
                    weight: 2,
                    dashArray: p.risk_tier === 'CRITICAL' ? '4, 4' : undefined
                  }}
                />

                {/* Center Intensity Node */}
                <CircleMarker
                  center={coords}
                  radius={Math.min(22, Math.max(10, (p.risk_score / 100) * 22))}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2,
                    fillColor: color,
                    fillOpacity: 0.95
                  }}
                >
                  {/* Hover Tooltip */}
                  <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
                    <div className="text-[11px] font-sans font-semibold text-slate-900">
                      Hotspot #{p.cluster_id} &bull; {p.risk_tier} (Risk {p.risk_score}/100)
                    </div>
                  </Tooltip>

                  {/* Click Popup */}
                  <Popup>
                    <div className="text-xs p-1 space-y-2 max-w-[260px]">
                      <div className="flex items-center justify-between border-b border-slate-700 pb-1.5">
                        <span className="font-bold text-white flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Hotspot #{p.cluster_id}
                        </span>
                        <span 
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold"
                          style={{
                            backgroundColor: `${color}20`,
                            color: color,
                            border: `1px solid ${color}60`
                          }}
                        >
                          {p.risk_tier} ({p.risk_score}/100)
                        </span>
                      </div>

                      <div className="space-y-1 text-slate-300 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Total Incidents:</span>
                          <strong className="text-white font-mono">{p.complaint_count} cases</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Total Scam Loss:</span>
                          <strong className="text-amber-300 font-mono">{formatCurrency(p.total_fraud_amount)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Avg Scam Loss:</span>
                          <span className="text-slate-300 font-mono">₹{Math.round(p.avg_fraud_amount || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Primary Channel:</span>
                          <span className="text-cyan-300 font-medium">{p.top_withdrawal_type}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Top Fraud Type:</span>
                          <span className="text-slate-200">{p.top_fraud_type}</span>
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-slate-800 text-[10px] font-mono text-slate-400 flex justify-between">
                        <span>Centroid:</span>
                        <span>{coords[0].toFixed(4)}, {coords[1].toFixed(4)}</span>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              </React.Fragment>
            )
          })}

          {/* 2. Active Prediction Vector Overlay */}
          {activePrediction && activePrediction.victim_lat && activePrediction.predicted_withdrawal_lat && (
            <>
              {/* Victim Marker */}
              <Marker
                position={[activePrediction.victim_lat, activePrediction.victim_lng]}
                icon={victimIcon}
              >
                <Popup>
                  <div className="text-xs p-1">
                    <strong className="text-cyan-400 block mb-1">📍 Incident Victim Location</strong>
                    <div className="text-slate-300 text-[11px]">
                      Amount: ₹{activePrediction.fraud_amount?.toLocaleString('en-IN')}<br />
                      Type: {activePrediction.fraud_type}
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Predicted Withdrawal Target Marker */}
              <Marker
                position={[activePrediction.predicted_withdrawal_lat, activePrediction.predicted_withdrawal_lng]}
                icon={predictedTargetIcon}
              >
                <Popup>
                  <div className="text-xs p-1">
                    <strong className="text-rose-400 block mb-1">🎯 Predicted Withdrawal Node</strong>
                    <div className="text-slate-300 text-[11px]">
                      Zone: Hotspot #{activePrediction.cluster_id}<br />
                      Confidence: {activePrediction.confidence_score}%<br />
                      Risk Score: {activePrediction.risk_score}/100 [{activePrediction.risk_tier}]<br />
                      Expected Method: {activePrediction.top_withdrawal_type}
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Connecting Vector Line */}
              <Polyline
                positions={[
                  [activePrediction.victim_lat, activePrediction.victim_lng],
                  [activePrediction.predicted_withdrawal_lat, activePrediction.predicted_withdrawal_lng]
                ]}
                pathOptions={{
                  color: '#f43f5e',
                  weight: 3.5,
                  dashArray: '6, 8',
                  opacity: 0.95
                }}
              />
            </>
          )}
        </MapContainer>
      </div>
    </div>
  )
}
