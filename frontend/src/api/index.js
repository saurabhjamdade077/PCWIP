/**
 * PCWIP REST API Client
 * Connects React frontend directly to FastAPI backend services
 */

const BACKEND_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const API_BASE = `${BACKEND_URL}/api`

// Helper to get auth header
function getAuthHeaders() {
  const token = localStorage.getItem('pcwip_auth_token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

export async function loginUser(username, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || 'Authentication failed. Please check your credentials.')
  }
  return await res.json()
}

export async function fetchCurrentUser() {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: getAuthHeaders()
  })
  if (!res.ok) throw new Error('Failed to retrieve user profile')
  return await res.json()
}

export async function fetchSystemUsers() {
  const res = await fetch(`${API_BASE}/auth/users`, {
    headers: getAuthHeaders()
  })
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || 'Failed to fetch user directory')
  }
  return await res.json()
}

export async function fetchHealth() {
  try {
    const res = await fetch(`${BACKEND_URL}/health`)
    if (!res.ok) throw new Error(`Health check failed: ${res.statusText}`)
    return await res.json()
  } catch (err) {
    console.error('API Health check error:', err)
    return null
  }
}

export async function fetchComplaints(params = {}) {
  const query = new URLSearchParams()
  if (params.startDate) query.append('start_date', params.startDate)
  if (params.endDate) query.append('end_date', params.endDate)
  if (params.fraudType && params.fraudType !== 'ALL') query.append('fraud_type', params.fraudType)
  if (params.withdrawalType && params.withdrawalType !== 'ALL') query.append('withdrawal_type', params.withdrawalType)
  if (params.status && params.status !== 'ALL') query.append('status', params.status)
  if (params.city && params.city !== 'ALL') query.append('city', params.city)
  if (params.limit) query.append('limit', params.limit)
  if (params.offset) query.append('offset', params.offset)

  const url = `${API_BASE}/complaints?${query.toString()}`
  const res = await fetch(url, {
    headers: getAuthHeaders()
  })
  if (!res.ok) throw new Error(`Failed to fetch complaints: ${res.statusText}`)
  return await res.json()
}

export async function fetchHeatmap() {
  const res = await fetch(`${API_BASE}/heatmap`, {
    headers: getAuthHeaders()
  })
  if (!res.ok) throw new Error(`Failed to fetch heatmap: ${res.statusText}`)
  return await res.json()
}

export async function fetchAlerts(minRiskScore = 0.0, status = null) {
  const query = new URLSearchParams()
  if (minRiskScore > 0) query.append('min_risk_score', minRiskScore)
  if (status && status !== 'ALL') query.append('status', status)

  const url = `${API_BASE}/alerts?${query.toString()}`
  const res = await fetch(url, {
    headers: getAuthHeaders()
  })
  if (!res.ok) throw new Error(`Failed to fetch alerts: ${res.statusText}`)
  return await res.json()
}

export async function acknowledgeAlert(alertId, acknowledgedBy = 'Duty Officer', notes = '') {
  const url = `${API_BASE}/alerts/${alertId}/acknowledge`
  const res = await fetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      acknowledged_by: acknowledgedBy,
      notes: notes || 'Reviewed by Cyber Crime Intelligence Unit'
    })
  })
  if (!res.ok) throw new Error(`Failed to acknowledge alert #${alertId}: ${res.statusText}`)
  return await res.json()
}

export async function predictWithdrawal(payload) {
  const url = `${API_BASE}/predict`
  const res = await fetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || `Prediction request failed: ${res.statusText}`)
  }
  return await res.json()
}

export async function fetchNotifications(params = {}) {
  const query = new URLSearchParams()
  if (params.recipient) query.append('recipient', params.recipient)
  if (params.channel && params.channel !== 'ALL') query.append('channel', params.channel)
  if (params.riskTier && params.riskTier !== 'ALL') query.append('risk_tier', params.riskTier)
  if (params.search) query.append('search', params.search)
  if (params.limit) query.append('limit', params.limit)
  if (params.offset) query.append('offset', params.offset)

  const url = `${API_BASE}/notifications?${query.toString()}`
  const res = await fetch(url, {
    headers: getAuthHeaders()
  })
  if (!res.ok) throw new Error(`Failed to fetch notifications: ${res.statusText}`)
  return await res.json()
}

export async function simulateNotificationDispatch(payload = {}) {
  const url = `${API_BASE}/notifications/simulate`
  const res = await fetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || `Simulation dispatch failed: ${res.statusText}`)
  }
  return await res.json()
}
