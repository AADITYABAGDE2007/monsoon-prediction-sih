import axios from 'axios';

const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl) {
    const trimmed = String(envUrl).replace(/\/+$/, '');
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    return `https://${trimmed}`;
  }
  if (typeof window !== 'undefined' && window.location.hostname.includes('onrender.com')) {
    return 'https://monsoonmitra-backend.onrender.com';
  }
  return 'http://localhost:8000';
};

export const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

// Attach Bearer access token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mm_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Silent refresh on expired access token
let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    if (
      error?.response?.status === 401 &&
      original &&
      !original._retry &&
      !String(original.url || '').includes('/auth/login') &&
      !String(original.url || '').includes('/auth/refresh') &&
      !String(original.url || '').includes('/auth/verify-otp')
    ) {
      const refreshToken = localStorage.getItem('mm_refresh_token');
      if (refreshToken) {
        original._retry = true;
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}/api/v1/auth/refresh`, { refresh_token: refreshToken })
            .then((res) => {
              const { access_token, refresh_token: nextRefresh, user } = res.data;
              if (access_token) localStorage.setItem('mm_token', access_token);
              if (nextRefresh) localStorage.setItem('mm_refresh_token', nextRefresh);
              if (user) localStorage.setItem('mm_user', JSON.stringify(user));
              return access_token as string;
            })
            .catch(() => {
              localStorage.removeItem('mm_token');
              localStorage.removeItem('mm_refresh_token');
              localStorage.removeItem('mm_user');
              return null;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const nextAccess = await refreshPromise;
        if (nextAccess) {
          original.headers = original.headers || {};
          original.headers.Authorization = `Bearer ${nextAccess}`;
          return api(original);
        }
      }
    }
    return Promise.reject(error);
  }
);

// System & Model Info
export const fetchHealth = () => api.get('/health').then((r) => r.data);
export const fetchReady = () => api.get('/ready').then((r) => r.data);
export const fetchModelInfo = () => api.get('/api/v1/model-info').then((r) => r.data);
export const predict = (features: Record<string, number>) => api.post('/api/v1/predict', features).then((r) => r.data);

// Authentication & Session
export const registerAccount = (payload: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  role: 'farmer' | 'researcher';
  preferred_language: 'en' | 'hi';
  location_id: number;
}) => api.post('/api/v1/auth/register', payload).then((r) => r.data);

export const loginAccount = (identifier: string, password: string) =>
  api.post('/api/v1/auth/login', { identifier, password }).then((r) => r.data);

export const fetchMe = () => api.get('/api/v1/auth/me').then((r) => r.data);

export const sendOtp = (phone: string) => api.post('/api/v1/auth/send-otp', { phone }).then((r) => r.data);
export const verifyOtp = (
  phone: string,
  otp: string,
  name?: string,
  locationId?: number,
  role: 'farmer' | 'researcher' = 'farmer'
) => api.post('/api/v1/auth/verify-otp', { phone, otp, name, location_id: locationId, role }).then((r) => r.data);

// Locations
export const fetchLocationStats = () => api.get('/api/v1/locations/stats').then((r) => r.data);
export const fetchStates = () => api.get('/api/v1/locations/states').then((r) => r.data.states);
export const fetchDistricts = (state: string) =>
  api.get(`/api/v1/locations/districts?state=${encodeURIComponent(state)}`).then((r) => r.data.districts);
export const fetchBlocks = (district: string) =>
  api.get(`/api/v1/locations/blocks?district=${encodeURIComponent(district)}`).then((r) => r.data.blocks);
export const fetchPanchayats = (block: string) =>
  api.get(`/api/v1/locations/panchayats?block=${encodeURIComponent(block)}`).then((r) => r.data.panchayats);
export const searchLocations = (query: string) =>
  api.get(`/api/v1/locations/search?q=${encodeURIComponent(query)}`).then((r) => r.data.results);
export const fetchNearestLocation = (lat: number, lon: number) =>
  api.get(`/api/v1/locations/nearest?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`).then((r) => r.data);

// Farmer & Shared Forecast APIs
export const fetchDashboard = (locationId?: string) =>
  api.get(`/api/v1/dashboard${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchLiveWeather = (locationId?: string) =>
  api.get(`/api/v1/weather/live${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchOnset = (locationId?: string) =>
  api.get(`/api/v1/onset${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchBreak = (locationId?: string) =>
  api.get(`/api/v1/break${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchForecast = (locationId?: string, days: number = 16) =>
  api.get(`/api/v1/forecast?days=${days}${locationId ? `&location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchAdvisory = (crop: string, growthStage: string, locationId?: string) =>
  api
    .get(
      `/api/v1/advisory?crop=${encodeURIComponent(crop)}&growth_stage=${encodeURIComponent(growthStage)}${
        locationId ? `&location_id=${locationId}` : ''
      }`
    )
    .then((r) => r.data);
export const fetchHistory = (locationId?: string) =>
  api.get(`/api/v1/history${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const fetchClimateSignals = () => api.get('/api/v1/climate-signals').then((r) => r.data);

// Alerts & Preferences
export const fetchAlerts = (locationId?: string) =>
  api.get(`/api/v1/alerts${locationId ? `?location_id=${locationId}` : ''}`).then((r) => r.data);
export const acknowledgeAlert = (alertId: string) =>
  api.post('/api/v1/alerts/acknowledge', { alert_id: alertId }).then((r) => r.data);
export const fetchGatewayStatus = () => api.get('/api/v1/alerts/gateway-status').then((r) => r.data);
export const subscribeToAlerts = (phoneNumber: string, blockId: string, name: string, language: string) =>
  api
    .post('/api/v1/alerts/subscribe', { phone_number: phoneNumber, block_id: blockId, name, language })
    .then((r) => r.data);
export const fetchAlertPreferences = () => api.get('/api/v1/alerts/preferences').then((r) => r.data);
export const updateAlertPreferences = (payload: Record<string, any>) =>
  api.put('/api/v1/alerts/preferences', payload).then((r) => r.data);

// Geospatial & SHAP Explainability
export const fetchMapData = (date?: string, state?: string) => {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (state && state !== 'ALL') params.set('state', state);
  const qs = params.toString();
  return api.get(`/api/v1/map/data${qs ? `?${qs}` : ''}`).then((r) => r.data);
};
export const fetchExplainability = (blockId: string, model: string = 'onset_7d', locationId?: string) =>
  api
    .get(
      `/api/v1/production/block/${encodeURIComponent(blockId)}/explainability?model=${encodeURIComponent(model)}${
        locationId ? `&location_id=${encodeURIComponent(locationId)}` : ''
      }`
    )
    .then((r) => r.data);

// Researcher / Government Monitoring APIs (RBAC Protected)
export const fetchResearchOverview = (date?: string) =>
  api.get(`/api/v1/research/overview${date ? `?date=${encodeURIComponent(date)}` : ''}`).then((r) => r.data);
export const fetchResearchModelPerformance = () =>
  api.get('/api/v1/research/model-performance').then((r) => r.data);
export const fetchResearchSpatialBlocks = (params: {
  date?: string;
  state?: string;
  risk?: string;
  search?: string;
  page?: number;
  page_size?: number;
}) => {
  const qs = new URLSearchParams();
  if (params.date) qs.set('date', params.date);
  if (params.state) qs.set('state', params.state);
  if (params.risk) qs.set('risk', params.risk);
  if (params.search) qs.set('search', params.search);
  if (params.page) qs.set('page', String(params.page));
  if (params.page_size) qs.set('page_size', String(params.page_size));
  return api.get(`/api/v1/research/spatial-blocks?${qs.toString()}`).then((r) => r.data);
};
export const fetchResearchUncertainty = () => api.get('/api/v1/research/uncertainty').then((r) => r.data);
export const fetchResearchDataQuality = () => api.get('/api/v1/research/data-quality').then((r) => r.data);
export const fetchResearchAuditLogs = (limit = 25) =>
  api.get(`/api/v1/research/audit-logs?limit=${limit}`).then((r) => r.data);
