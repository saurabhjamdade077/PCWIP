import React, { useState } from 'react'
import { 
  Zap, 
  Cpu, 
  MapPin, 
  ShieldAlert, 
  Navigation, 
  Calendar,
  IndianRupee,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Building2
} from 'lucide-react'
import { predictWithdrawal } from '../api'

const CITIES = [
  { name: 'Pune (Shivaji Nagar / Deccan)', lat: 18.5204, lng: 73.8567 },
  { name: 'Mumbai (Kurla / Andheri)', lat: 19.0760, lng: 72.8777 },
  { name: 'Delhi NCR (Karol Bagh / Connaught)', lat: 28.6139, lng: 77.2090 },
  { name: 'Bengaluru (Majestic / Koramangala)', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad (Charminar / Secunderabad)', lat: 17.3850, lng: 78.4867 },
]

const FRAUD_TYPES = [
  'UPI Fraud',
  'Phishing',
  'Fake Investment',
  'Loan App Fraud',
  'OTP Fraud'
]

const AMOUNT_PRESETS = [10000, 25000, 50000, 150000, 500000]

export default function PredictionPanel({ onPredictionSuccess, onFocusMap }) {
  // Form State
  const [selectedCityIndex, setSelectedCityIndex] = useState(0) // Pune default
  const [customCoords, setCustomCoords] = useState(false)
  const [victimLat, setVictimLat] = useState('18.5204')
  const [victimLng, setVictimLng] = useState('73.8567')
  const [fraudType, setFraudType] = useState('UPI Fraud')
  const [fraudAmount, setFraudAmount] = useState('25000')
  
  // Default datetime to current local ISO format for datetime-local
  const getNowDateTimeLocal = () => {
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    return now.toISOString().slice(0, 16)
  }
  const [incidentDateTime, setIncidentDateTime] = useState(getNowDateTimeLocal())

  // Async & UI State
  const [isPredicting, setIsPredicting] = useState(false)
  const [predictionResult, setPredictionResult] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  // Handle City Dropdown Change
  const handleCityChange = (e) => {
    const val = e.target.value
    if (val === 'CUSTOM') {
      setCustomCoords(true)
    } else {
      setCustomCoords(false)
      const idx = parseInt(val, 10)
      setSelectedCityIndex(idx)
      setVictimLat(CITIES[idx].lat.toString())
      setVictimLng(CITIES[idx].lng.toString())
    }
  }

  // Handle Submit Form
  const handlePredict = async (e) => {
    e.preventDefault()
    setIsPredicting(true)
    setErrorMsg(null)

    try {
      // Format datetime to YYYY-MM-DD HH:MM:SS
      const formattedTimestamp = incidentDateTime 
        ? incidentDateTime.replace('T', ' ') + ':00' 
        : '2026-08-28 12:00:00'

      const payload = {
        victim_lat: parseFloat(victimLat),
        victim_lng: parseFloat(victimLng),
        fraud_amount: parseFloat(fraudAmount),
        fraud_type: fraudType,
        timestamp: formattedTimestamp
      }

      const res = await predictWithdrawal(payload)
      setPredictionResult(res)

      if (onPredictionSuccess && res.primary_prediction) {
        const primary = res.primary_prediction
        onPredictionSuccess({
          ...primary,
          victim_lat: parseFloat(victimLat),
          victim_lng: parseFloat(victimLng),
          fraud_amount: parseFloat(fraudAmount),
          fraud_type: fraudType
        })
      }
    } catch (err) {
      console.error('Prediction API Error:', err)
      setErrorMsg(err.message || 'Prediction request failed. Ensure FastAPI backend is running.')
    } finally {
      setIsPredicting(false)
    }
  }

  const formatCurrency = (val) => {
    if (!val) return '₹0'
    return `₹${val.toLocaleString('en-IN')}`
  }

  const getRiskTierBadge = (tier) => {
    switch (tier) {
      case 'CRITICAL':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      case 'HIGH':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/40'
      case 'MEDIUM':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      default:
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    }
  }

  return (
    <div className="bg-slate-900/95 border-2 border-slate-700/80 rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-white/10 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-800 gap-2">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
            <Cpu className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              PREDICTIVE CASHOUT & WITHDRAWAL ENGINE
            </h2>
            <p className="text-xs text-slate-400">
              Infer probable physical ATM / Bank cash-out nodes using Trained Random Forest & DBSCAN
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono bg-indigo-500/15 text-indigo-300 px-2.5 py-1 rounded-md border border-indigo-500/30 font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            ML MODEL: ACTIVE (16 Clusters)
          </span>
        </div>
      </div>

      {/* Form & Prediction Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Complaint Inputs Form (7 cols) */}
        <form onSubmit={handlePredict} className="lg:col-span-7 space-y-4 bg-slate-950/80 p-4 rounded-xl border border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* 1. Victim Location Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-400" /> Victim Location (City)
              </label>
              <select
                value={customCoords ? 'CUSTOM' : selectedCityIndex}
                onChange={handleCityChange}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {CITIES.map((c, idx) => (
                  <option key={idx} value={idx}>
                    {c.name}
                  </option>
                ))}
                <option value="CUSTOM">Custom Coordinates (Manual Lat/Lng)</option>
              </select>
            </div>

            {/* 2. Fraud Type Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Fraud Category
              </label>
              <select
                value={fraudType}
                onChange={(e) => setFraudType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {FRAUD_TYPES.map(ft => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Coordinates inputs (if selected) */}
          {customCoords && (
            <div className="grid grid-cols-2 gap-3 p-2.5 bg-slate-900/60 rounded-lg border border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Custom Latitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={victimLat}
                  onChange={(e) => setVictimLat(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Custom Longitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={victimLng}
                  onChange={(e) => setVictimLng(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {/* 3. Fraud Amount & Quick Preset Chips */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-400" /> Fraud Amount (INR)
              </label>
              <div className="flex gap-1.5">
                {AMOUNT_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setFraudAmount(amt.toString())}
                    className="text-[10px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700 transition"
                  >
                    ₹{amt >= 100000 ? `${amt / 100000}L` : `${amt / 1000}k`}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              required
              min="500"
              max="5000000"
              value={fraudAmount}
              onChange={(e) => setFraudAmount(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              placeholder="Enter incident fraud loss amount"
            />
          </div>

          {/* 4. Incident DateTime Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-purple-400" /> Incident Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={incidentDateTime}
              onChange={(e) => setIncidentDateTime(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={isPredicting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-indigo-900/30 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isPredicting ? (
              <>
                <span className="inline-block animate-spin">⟳</span>
                <span className="tracking-wide uppercase font-mono">Running ML Inference Model...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 text-amber-300" />
                <span className="tracking-wide uppercase font-mono">Predict Withdrawal Zone</span>
              </>
            )}
          </button>
        </form>

        {/* Right Column: Prediction Results Card (5 cols) */}
        <div className="lg:col-span-5 h-full">
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          {!predictionResult && !errorMsg && (
            <div className="bg-slate-950/80 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 space-y-2.5 flex flex-col items-center justify-center h-full min-h-[300px]">
              <div className="p-3 bg-slate-900 rounded-full border border-slate-800">
                <Navigation className="w-6 h-6 text-slate-600" />
              </div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Awaiting Complaint Parameters
              </h3>
              <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                Select victim location, fraud type, amount and timestamp, then click "Predict Withdrawal Zone" to run predictive spatial inference.
              </p>
            </div>
          )}

          {predictionResult && predictionResult.primary_prediction && (
            <div className="bg-slate-950 border-2 border-indigo-500/50 rounded-xl p-4 space-y-3.5 shadow-2xl">
              {/* Card Header */}
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Target Hotspot Identified
                  </span>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${getRiskTierBadge(predictionResult.primary_prediction.risk_tier)}`}>
                  {predictionResult.primary_prediction.risk_tier} (Risk {predictionResult.primary_prediction.risk_score}/100)
                </span>
              </div>

              {/* Landmark & Area Name */}
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 space-y-1">
                <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-cyan-400" /> Predicted Cashout Node
                </div>
                <div className="text-xs font-bold text-white">
                  {predictionResult.primary_prediction.area_name || `Cluster #${predictionResult.primary_prediction.cluster_id}`}
                </div>
                <div className="text-[11px] font-mono text-cyan-300">
                  Centroid: {predictionResult.primary_prediction.predicted_withdrawal_lat.toFixed(4)}, {predictionResult.primary_prediction.predicted_withdrawal_lng.toFixed(4)}
                </div>
              </div>

              {/* Confidence Score Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Confidence Score:</span>
                  <span className="text-emerald-400 font-bold">
                    {predictionResult.primary_prediction.confidence_score}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-700 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                    style={{ width: `${Math.min(100, predictionResult.primary_prediction.confidence_score)}%` }}
                  ></div>
                </div>
              </div>

              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">DISTANCE</span>
                  <strong className="text-cyan-300">
                    {predictionResult.primary_prediction.distance_from_victim_km} km
                  </strong>
                </div>
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">LIKELY METHOD</span>
                  <strong className="text-amber-300 font-sans">
                    {predictionResult.primary_prediction.top_withdrawal_type}
                  </strong>
                </div>
              </div>

              {/* Alternative Predictions */}
              {predictionResult.alternative_predictions && predictionResult.alternative_predictions.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-slate-500 block">
                    Alternative Probable Zones:
                  </span>
                  <div className="space-y-1">
                    {predictionResult.alternative_predictions.slice(0, 2).map((alt, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[11px] bg-slate-900/40 px-2 py-1 rounded border border-slate-800/60 font-mono">
                        <span className="text-slate-300 truncate max-w-[170px]">
                          #{alt.cluster_id} {alt.area_name ? alt.area_name.split('(')[0] : ''}
                        </span>
                        <span className="text-slate-400">{alt.confidence_score}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Locate on Map Button */}
              <button
                type="button"
                onClick={() => onFocusMap([
                  predictionResult.primary_prediction.predicted_withdrawal_lat,
                  predictionResult.primary_prediction.predicted_withdrawal_lng
                ], 13)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-cyan-300 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer shadow"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Focus & Track Target on Map</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
