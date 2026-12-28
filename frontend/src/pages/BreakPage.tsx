import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchBreak } from '../services/api';
import { PageHeader, StatCard, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { SunMedium, Droplets, Calendar, Info } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function BreakPage() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchBreak(String(location.id))
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setError('Unable to load monsoon break / dry-spell analysis.');
        setLoading(false);
      });
  }, [location.id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Dry-Spell & Break Monitoring' : 'मानसून ब्रेक / सूखा दौर विश्लेषण'}
        title={lang === 'en' ? 'Monsoon Break & Dry-Spell Risk' : 'संभावित सूखा दौर एवं वर्षा कमी'}
        subtitle={`${location.block} Block (${location.district}, ${location.state})`}
        icon={SunMedium}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : error || !data ? (
        <ErrorState message={error || 'Unavailable'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={lang === 'en' ? 'Break Prob (7d)' : 'ब्रेक संभावना (7 दिन)'}
              value={data.summary.break_7d_probability_pct != null ? `${data.summary.break_7d_probability_pct}%` : 'N/A'}
              sub={`Threshold: ${data.thresholds.break_7d_pct}%`}
              subTone={(data.summary.break_7d_probability_pct || 0) >= 5 ? 'amber' : 'forest'}
              icon={SunMedium}
              iconColor="text-[#E5A33D]"
            />
            <StatCard
              label={lang === 'en' ? 'Break Prob (14d)' : 'ब्रेक संभावना (14 दिन)'}
              value={data.summary.break_14d_probability_pct != null ? `${data.summary.break_14d_probability_pct}%` : 'N/A'}
              sub={`Threshold: ${data.thresholds.break_14d_pct}%`}
              subTone={(data.summary.break_14d_probability_pct || 0) >= 12 ? 'amber' : 'forest'}
              icon={SunMedium}
              iconColor="text-[#E5A33D]"
            />
            <StatCard
              label={lang === 'en' ? 'Expected Dry Run (14d)' : 'संभावित सूखे दिन (14 दिन)'}
              value={`${data.summary.expected_dry_spell_days_next_14d} d`}
              sub={`Current dry streak: ${data.summary.current_consecutive_dry_days} d`}
              subTone="neutral"
              icon={Calendar}
            />
            <StatCard
              label={lang === 'en' ? '7d Rainfall Deficit' : '7-दिन वर्षा कमी'}
              value={`${data.summary.expected_deficit_7d_mm} mm`}
              sub={`14d deficit: ${data.summary.expected_deficit_14d_mm} mm`}
              subTone={data.summary.expected_deficit_7d_mm > 15 ? 'amber' : 'neutral'}
              icon={Droplets}
              iconColor="text-[#3478B9]"
            />
          </div>

          {/* 14-day Wet/Dry Visual Strip */}
          {data.daily_dry_flags?.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#14241D]">
                    14-Day Wet vs. Dry Spell Strip
                  </h3>
                  <p className="text-xs text-[#61746A]">
                    Dry day defined as &lt; 2.5 mm forecasted precipitation
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="amber">Dry (&lt;2.5 mm)</StatusBadge>
                  <StatusBadge tone="rain">Wet (≥2.5 mm)</StatusBadge>
                </div>
              </div>

              <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
                {data.daily_dry_flags.map((d: any) => (
                  <div
                    key={d.date}
                    className={`rounded-xl p-2 text-center border text-[10px] ${
                      d.is_dry
                        ? 'bg-[#FDF4E3] border-[#F0D4A0] text-[#8F5D10]'
                        : 'bg-[#EBF3FA] border-[#C5DCEF] text-[#245A8E]'
                    }`}
                  >
                    <div className="font-bold">{d.date.split(' ')[0]}</div>
                    <div className="font-mono-num mt-0.5">{d.rainfall_mm}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Uncertainty Note */}
          <div className="p-4 rounded-2xl bg-[#FDF4E3] border border-[#F0D4A0] text-xs text-[#70480B] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#E5A33D] flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong>Uncertainty &amp; Reference:</strong> {data.uncertainty?.note} Rainfall deficit is compared against
              seasonal reference ({data.summary.seasonal_7d_reference_mm} mm / 7d, {data.summary.seasonal_14d_reference_mm} mm / 14d).
              <div className="font-mono-num text-[11px]">
                2024 Hold-out Brier Score — Break 7d: {data.uncertainty?.brier_2024?.break_7d}, Break 14d: {data.uncertainty?.brier_2024?.break_14d}
              </div>
            </div>
          </div>

          {/* Historical Breaks Chart */}
          {data.historical_breaks?.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">Historical Break Spells per Season (2016–2025)</h3>
                <p className="text-xs text-[#61746A]">Runs of ≥ 5 consecutive dry days during June–September</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.historical_breaks}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }} />
                    <Bar dataKey="breaks" fill="#E5A33D" radius={[6, 6, 0, 0]} name="Dry Spells (≥5d)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
