import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchForecast } from '../services/api';
import { CalendarDays, AlertCircle, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function ForecastPage() {
  const { lang, location } = useApp();
  const [horizon, setHorizon] = useState<number>(14);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchForecast(String(location.id), horizon)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(lang === 'en' ? 'Unable to load multi-horizon forecast.' : 'पूर्वानुमान लोड नहीं हो सका।');
        setLoading(false);
      });
  }, [location.id, horizon, lang]);

  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  const tooltipStyle = {
    borderRadius: '12px',
    border: '1px solid #E4E9F1',
    boxShadow: '0 8px 24px -12px rgba(15,23,42,0.15)',
    fontSize: '12px',
  };

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E9F1] pb-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5 mb-1">
            <CalendarDays className="h-4 w-4" />
            {lang === 'en' ? 'Probabilistic Multi-Horizon Outlook' : 'संभाव्यता आधारित बहु-अवधि पूर्वानुमान'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'en' ? 'Hyperlocal Forecast Horizon' : 'हाइपरलोकल पूर्वानुमान'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {location.block} Block ({location.district}, {location.state})
            {data?.data_source ? ` • ${data.data_source}` : ''}
          </p>
        </div>

        <div className="flex items-center bg-white p-1 rounded-xl border border-[#E4E9F1] shadow-2xs self-start sm:self-auto">
          {[7, 14, 16].map((d) => (
            <button
              key={d}
              onClick={() => setHorizon(d)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                horizon === d
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {d} {lang === 'en' ? 'Days' : 'दिन'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-white rounded-2xl border border-[#E4E9F1] animate-pulse" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="mm-card rounded-3xl p-8 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-red-500 mx-auto" />
          <p className="text-sm text-slate-600">{error}</p>
          <button
            onClick={loadForecast}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : (
        <>
          {/* Period Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {data.periods.map((p: any, i: number) => (
              <div key={i} className="mm-card mm-card-hover p-5 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-extrabold tracking-wider text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full uppercase">
                    {p.period}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 font-mono-num">{p.confidence}%</span>
                </div>
                <div className="text-lg font-extrabold text-slate-900">{p.rainfall}</div>
                <div className="text-xs text-slate-500 mb-4 font-mono-num">{p.rainfall_range}</div>
                <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Onset Prob:</span>
                    <span className="font-bold text-blue-700 font-mono-num">{p.onset}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Break Risk:</span>
                    <span className="font-bold text-amber-700 font-mono-num">{p.break_risk}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Peak Rain Prob:</span>
                    <span className="font-bold text-red-600 font-mono-num">{p.heavy_rain}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {data.timeline.length === 0 ? (
            <div className="mm-card rounded-2xl p-10 text-center text-sm text-slate-500">
              Upstream daily timeseries is currently unavailable. Please retry in a moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="mm-card p-6 rounded-3xl">
                <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                  {lang === 'en' ? 'Daily Rainfall Outlook (mm)' : 'दैनिक वर्षा दृष्टिकोण (मिमी)'}
                </h3>
                <p className="text-xs text-slate-500 mb-4">Projected volume over the next {data.horizon_days} days</p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.timeline}>
                      <defs>
                        <linearGradient id="fcRainGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area type="monotone" dataKey="rainfall_mm" stroke="#1d4ed8" strokeWidth={2.5} fill="url(#fcRainGrad)" name="Rainfall (mm)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mm-card p-6 rounded-3xl">
                <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                  {lang === 'en' ? 'Rain / Downpour Probability (%)' : 'वर्षा संभावना (%)'}
                </h3>
                <p className="text-xs text-slate-500 mb-4">Peak daily precipitation probability from live forecast</p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="heavy_rain_prob" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 2.5 }} name="Rain Prob %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mm-card p-6 rounded-3xl">
                <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                  {lang === 'en' ? 'Calibrated Onset Probability (%)' : 'मानसून आगमन संभावना (%)'}
                </h3>
                <p className="text-xs text-slate-500 mb-4">XGBoost Onset-7d / Onset-14d isotonic-calibrated score</p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="onset_prob" stroke="#059669" strokeWidth={2.5} dot={false} name="Onset Prob %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mm-card p-6 rounded-3xl">
                <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                  {lang === 'en' ? 'Calibrated Break / Dry-Spell Risk (%)' : 'मानसून ब्रेक (सूखा दौर) जोखिम (%)'}
                </h3>
                <p className="text-xs text-slate-500 mb-4">XGBoost Break-7d / Break-14d isotonic-calibrated score</p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="break_prob" stroke="#d97706" strokeWidth={2.5} dot={false} name="Break Risk %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
