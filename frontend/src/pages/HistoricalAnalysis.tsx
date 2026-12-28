import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchHistory } from '../services/api';
import { History as HistoryIcon, RefreshCw, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

export default function HistoricalAnalysis() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchHistory(String(location.id))
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Unable to load historical ERA5 monsoon data.');
        setLoading(false);
      });
  }, [location.id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const tooltipStyle = {
    borderRadius: '12px',
    border: '1px solid #E4E9F1',
    boxShadow: '0 8px 24px -12px rgba(15,23,42,0.15)',
    fontSize: '12px',
  };

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E9F1] pb-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5 mb-1">
            <HistoryIcon className="h-4 w-4" />
            {lang === 'en' ? 'ERA5 Reanalysis (June–September)' : 'ERA5 ऐतिहासिक विश्लेषण (जून–सितंबर)'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'en' ? 'Historical Monsoon Analysis (2016–2025)' : 'ऐतिहासिक मानसून विश्लेषण (2016–2025)'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {location.block} Block ({location.district}, {location.state}) • {Number(location.lat).toFixed(2)}°N, {Number(location.lon).toFixed(2)}°E
          </p>
        </div>
        <button
          onClick={loadHistory}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-[#E4E9F1] rounded-xl cursor-pointer self-start"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{lang === 'en' ? 'Refresh' : 'रीफ्रेश'}</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-[#E4E9F1] animate-pulse" />
            ))}
          </div>
          <div className="h-72 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
        </div>
      ) : error || !data || data.unavailable || !data.annual_series?.length ? (
        <div className="mm-card rounded-3xl p-8 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-amber-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">{error || data?.label || 'Historical data unavailable.'}</p>
          <button
            onClick={loadHistory}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="mm-card p-5 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg JJAS Rainfall</span>
              <div className="text-2xl font-extrabold text-slate-900 font-mono-num mt-1">{data.kpis.avg_monsoon_rainfall} mm</div>
              <span className="text-[11px] text-slate-500">10-Year Block Mean</span>
            </div>
            <div className="mm-card p-5 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg Onset Date</span>
              <div className="text-2xl font-extrabold text-blue-700 font-mono-num mt-1">{data.kpis.avg_onset_date}</div>
              <span className="text-[11px] text-slate-500">Avg Breaks: {data.kpis.avg_break_periods}/yr</span>
            </div>
            <div className="mm-card p-5 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Wettest Year</span>
              <div className="text-2xl font-extrabold text-emerald-700 font-mono-num mt-1">{data.kpis.wettest_year}</div>
              <span className="text-[11px] text-emerald-700 font-semibold font-mono-num">
                +{data.kpis.wettest_anomaly}% ({data.kpis.wettest_rainfall} mm)
              </span>
            </div>
            <div className="mm-card p-5 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Driest Year</span>
              <div className="text-2xl font-extrabold text-rose-600 font-mono-num mt-1">{data.kpis.driest_year}</div>
              <span className="text-[11px] text-rose-600 font-semibold font-mono-num">
                {data.kpis.driest_anomaly}% ({data.kpis.driest_rainfall} mm)
              </span>
            </div>
          </div>

          <div className="mm-card p-6 rounded-3xl">
            <h3 className="text-base font-extrabold text-slate-900 mb-0.5">
              {lang === 'en' ? 'Annual Monsoon Precipitation (mm)' : 'वार्षिक मानसूनी वर्षा (मिमी)'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              June–September total vs {data.kpis.avg_monsoon_rainfall} mm block mean
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.annual_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <ReferenceLine y={data.kpis.avg_monsoon_rainfall} stroke="#64748b" strokeDasharray="4 4" />
                  <Bar dataKey="rainfall" fill="#1d4ed8" radius={[8, 8, 0, 0]} name="JJAS Rain (mm)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="mm-card p-6 rounded-3xl">
              <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                {lang === 'en' ? 'Rainfall Percentage Anomaly (%)' : 'वर्षा विचलन प्रतिशत (%)'}
              </h3>
              <p className="text-xs text-slate-500 mb-4">Deviation from this block’s 10-year mean</p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.annual_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <ReferenceLine y={0} stroke="#94a3b8" />
                    <Line type="monotone" dataKey="anomaly" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3 }} name="Anomaly %" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mm-card p-6 rounded-3xl">
              <h3 className="text-sm font-extrabold text-slate-900 mb-0.5">
                {lang === 'en' ? 'Yearly Onset & Break Spells' : 'वार्षिक आगमन तिथि एवं सूखा दौर'}
              </h3>
              <p className="text-xs text-slate-500 mb-4">Runs of ≥ 5 consecutive dry days (&lt; 2.5 mm/day)</p>
              <div className="overflow-y-auto max-h-60">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F6F8FB] sticky top-0 text-[10px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="py-2 px-3">Year</th>
                      <th className="py-2 px-3">Rain (mm)</th>
                      <th className="py-2 px-3">Onset</th>
                      <th className="py-2 px-3">Breaks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.annual_series.map((row: any) => (
                      <tr key={row.year}>
                        <td className="py-2 px-3 font-bold text-slate-900 font-mono-num">{row.year}</td>
                        <td className="py-2 px-3 font-mono-num text-slate-700">{row.rainfall}</td>
                        <td className="py-2 px-3 text-blue-700 font-semibold">{row.onset_date}</td>
                        <td className="py-2 px-3 font-mono-num font-bold text-amber-700">{row.breaks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">{data.label}</p>
        </>
      )}
    </div>
  );
}
