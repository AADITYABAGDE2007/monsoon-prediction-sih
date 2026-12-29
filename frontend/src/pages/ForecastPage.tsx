import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchForecast } from '../services/api';
import { PageHeader, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { CalendarDays } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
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

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchForecast(location, horizon)
      .then((res) => { setData(res); setLoading(false); })
      .catch(() => {
        setError(lang === 'en' ? 'Unable to load rainfall forecast.' : 'वर्षा पूर्वानुमान लोड नहीं हो सका।');
        setLoading(false);
      });
  }, [location.block_id, location.lat, location.lon, horizon, lang]);

  useEffect(() => { load(); }, [load]);

  const tt = { borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' };

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={`${location.district}, ${location.state}`}
        title={lang === 'en' ? 'Rainfall Forecast' : 'वर्षा पूर्वानुमान'}
        subtitle={`${location.panchayat && location.panchayat !== location.block ? `${location.panchayat}, ` : ''}${location.block}`}
        icon={CalendarDays}
        actions={
          <div className="flex items-center bg-white p-1 border border-[#E1E8E2] gap-1">
            {[7, 14, 16].map((d) => (
              <button
                key={d}
                onClick={() => setHorizon(d)}
                className={`px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                  horizon === d ? 'mm-btn-primary' : 'mm-btn-outline'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        }
      />

      {loading ? <LoadingSkeleton /> : error || !data ? <ErrorState message={error || 'Unavailable'} onRetry={load} /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.periods.map((p: any, idx: number) => (
              <div key={idx} className="mm-card rounded-2xl p-5 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#174B37]">{p.period}</div>
                <div className="text-lg font-extrabold text-[#14241D]">{p.rainfall}</div>
                <div className="text-xs font-mono-num text-[#61746A]">{p.rainfall_range}</div>
                <div className="pt-2 border-t border-[#E1E8E2] space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#61746A]">{lang === 'en' ? 'Onset:' : 'आगमन:'}</span>
                    <span className="font-mono-num font-bold text-[#3478B9]">{p.onset}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#61746A]">{lang === 'en' ? 'Dry-Spell:' : 'सूखा:'}</span>
                    <span className="font-mono-num font-bold text-[#9E6710]">{p.break_risk}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#61746A]">{lang === 'en' ? 'Rain Chance:' : 'बारिश संभावना:'}</span>
                    <span className="font-mono-num font-bold text-[#174B37]">{p.heavy_rain}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {data.timeline?.length === 0 ? (
            <div className="mm-card rounded-2xl p-10 text-center text-sm text-[#61746A]">
              {lang === 'en' ? 'Daily forecast is updating. Please try again shortly.' : 'दैनिक पूर्वानुमान अभी उपलब्ध नहीं है।'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="mm-card rounded-2xl p-6 space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#14241D]">
                    {lang === 'en' ? 'Daily Rainfall vs Usual (mm)' : 'दैनिक वर्षा बनाम सामान्य (मिमी)'}
                  </h3>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.timeline}>
                      <defs>
                        <linearGradient id="fcBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3478B9" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#3478B9" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tt} />
                      <Area type="monotone" dataKey="rainfall_mm" stroke="#3478B9" strokeWidth={2.5} fill="url(#fcBlue)" name={lang === 'en' ? 'Expected (mm)' : 'अनुमानित (मिमी)'} />
                      <Line type="monotone" dataKey="normal_mm" stroke="#174B37" strokeDasharray="4 4" strokeWidth={1.5} dot={false} name={lang === 'en' ? 'Usual (mm)' : 'सामान्य (मिमी)'} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mm-card rounded-2xl p-6 space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#14241D]">
                    {lang === 'en' ? 'Daily Rain Chance (%)' : 'दैनिक बारिश की संभावना (%)'}
                  </h3>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tt} />
                      <Line type="monotone" dataKey="heavy_rain_prob" stroke="#174B37" strokeWidth={2.5} dot={{ r: 2.5 }} name={lang === 'en' ? 'Chance %' : 'संभावना %'} />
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
