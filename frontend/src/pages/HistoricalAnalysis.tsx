import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchHistory } from '../services/api';
import { PageHeader, StatCard, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { History as HistoryIcon, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, CartesianGrid, ReferenceLine } from 'recharts';

export default function HistoricalAnalysis() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchHistory(location)
      .then((res) => { setData(res); setLoading(false); })
      .catch(() => { setError('Unable to load past rainfall records right now.'); setLoading(false); });
  }, [location.block_id, location.lat, location.lon]);

  useEffect(() => { load(); }, [load]);

  const tt = { borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' };

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Past 10 Monsoon Seasons' : 'पिछले 10 मानसून सत्र'}
        title={lang === 'en' ? 'Past Seasons Rainfall' : 'पिछले वर्षों की मानसून वर्षा'}
        subtitle={`${location.block}, ${location.district}, ${location.state}`}
        icon={HistoryIcon}
        actions={
          <button onClick={load} className="mm-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" /> {lang === 'en' ? 'Refresh' : 'रीफ्रेश'}
          </button>
        }
      />

      {loading ? <LoadingSkeleton /> : error || !data || data.unavailable || !data.annual_series?.length ? (
        <ErrorState message={error || data?.label || 'Historical archive unavailable.'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label={lang === 'en' ? 'Avg Monsoon Rain' : 'औसत मानसून वर्षा'} value={`${data.kpis.avg_monsoon_rainfall} mm`} sub={lang === 'en' ? '10-year average' : '10 साल का औसत'} />
            <StatCard label={lang === 'en' ? 'Typical Arrival' : 'औसत आगमन'} value={data.kpis.avg_onset_date} sub={lang === 'en' ? `${data.kpis.avg_break_periods} dry spells/yr` : `${data.kpis.avg_break_periods} सूखे दौर/वर्ष`} subTone="rain" />
            <StatCard label={lang === 'en' ? 'Wettest Year' : 'सबसे अधिक बारिश'} value={data.kpis.wettest_year} sub={`${data.kpis.wettest_rainfall} mm`} subTone="forest" />
            <StatCard label={lang === 'en' ? 'Driest Year' : 'सबसे कम बारिश'} value={data.kpis.driest_year} sub={`${data.kpis.driest_rainfall} mm`} subTone="danger" />
          </div>

          <div className="mm-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-extrabold text-[#14241D]">{lang === 'en' ? 'Yearly Monsoon Rainfall (mm)' : 'वार्षिक मानसून वर्षा (मिमी)'}</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.annual_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tt} />
                  <ReferenceLine y={data.kpis.avg_monsoon_rainfall} stroke="#174B37" strokeDasharray="4 4" />
                  <Bar dataKey="rainfall" fill="#3478B9" radius={[6, 6, 0, 0]} name="JJAS Rain (mm)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="mm-card rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-extrabold text-[#14241D]">Rainfall Anomaly (%)</h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.annual_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tt} />
                    <ReferenceLine y={0} stroke="#94a3b8" />
                    <Line type="monotone" dataKey="anomaly" stroke="#E5A33D" strokeWidth={2.5} dot={{ r: 3 }} name="Anomaly %" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mm-card rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-extrabold text-[#14241D]">Onset Date &amp; Break Spells</h3>
              <div className="overflow-y-auto max-h-60">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F7F9F6] sticky top-0 text-[10px] font-bold uppercase text-[#61746A]">
                    <tr>
                      <th className="py-2 px-3">Year</th>
                      <th className="py-2 px-3">Rain (mm)</th>
                      <th className="py-2 px-3">Onset</th>
                      <th className="py-2 px-3">Breaks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E8E2]">
                    {data.annual_series.map((r: any) => (
                      <tr key={r.year}>
                        <td className="py-2 px-3 font-mono-num font-bold text-[#14241D]">{r.year}</td>
                        <td className="py-2 px-3 font-mono-num">{r.rainfall}</td>
                        <td className="py-2 px-3 font-semibold text-[#3478B9]">{r.onset_date}</td>
                        <td className="py-2 px-3 font-mono-num font-bold text-[#9E6710]">{r.breaks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
