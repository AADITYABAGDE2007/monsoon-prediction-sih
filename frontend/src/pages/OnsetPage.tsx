import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchOnset } from '../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { CloudSun, Info, Calendar } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function OnsetPage() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchOnset(String(location.id))
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setError('Unable to load monsoon onset outlook.');
        setLoading(false);
      });
  }, [location.id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Monsoon Onset Intelligence' : 'मानसून आगमन विश्लेषण'}
        title={lang === 'en' ? 'Expected Monsoon Onset Outlook' : 'मानसून आगमन संभावना'}
        subtitle={`${location.block} Block (${location.district}, ${location.state})`}
        icon={CloudSun}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : error || !data ? (
        <ErrorState message={error || 'Unavailable'} onRetry={load} />
      ) : (
        <>
          {/* Historical Typical Onset Banner */}
          <div className="mm-card rounded-2xl p-6 bg-[#EAF4ED]/50 border-[#C8DECE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#174B37] inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Historical Mean Onset Window (ERA5 2016–2025)' : 'ऐतिहासिक औसत आगमन तिथि (2016–2025)'}
              </div>
              <div className="text-2xl font-extrabold text-[#14241D] font-mono-num">
                {data.expected_onset_window}
              </div>
              <p className="text-xs text-[#3B4F45]">
                Source: {data.data_source} · Model: {data.model_version}
              </p>
            </div>
            <StatusBadge tone={data.is_monsoon_season ? 'forest' : 'amber'}>
              {data.is_monsoon_season ? 'Active Monsoon Window (JJAS)' : 'Outside Core Monsoon Season'}
            </StatusBadge>
          </div>

          {/* 3 Horizon Cards: 4d proxy, 7d ML, 14d ML */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.windows.map((w: any) => (
              <div key={w.id} className="mm-card mm-card-hover rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#61746A]">
                    {lang === 'en' ? w.label : w.label_hi}
                  </span>
                  <StatusBadge tone={w.source_type === 'calibrated_ml' ? 'rain' : 'neutral'}>
                    {w.source_type === 'calibrated_ml' ? 'XGBoost ML' : 'Forecast Proxy'}
                  </StatusBadge>
                </div>

                <div className="text-4xl font-extrabold text-[#14241D] font-mono-num">
                  {w.probability_pct !== null && w.probability_pct !== undefined
                    ? `${w.probability_pct}%`
                    : 'N/A'}
                </div>

                <div className="h-2 w-full bg-[#F0F4F1] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      w.source_type === 'calibrated_ml' ? 'bg-[#3478B9]' : 'bg-[#174B37]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, w.probability_pct || 0))}%` }}
                  />
                </div>

                <div className="flex justify-between text-xs pt-1 border-t border-[#E1E8E2]">
                  <span className="text-[#61746A]">Forecast Rain:</span>
                  <span className="font-mono-num font-bold text-[#14241D]">{w.forecast_rain_mm} mm</span>
                </div>
                {w.threshold_pct !== null && (
                  <div className="flex justify-between text-xs">
                    <span className="text-[#61746A]">Decision Threshold:</span>
                    <span className="font-mono-num font-semibold text-[#3478B9]">{w.threshold_pct}%</span>
                  </div>
                )}
                <p className="text-[11px] text-[#61746A] leading-relaxed">{w.note}</p>
              </div>
            ))}
          </div>

          {/* Uncertainty Note */}
          <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] text-xs text-[#1D466E] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#3478B9] flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong>Uncertainty &amp; Calibration:</strong> {data.uncertainty?.note}
              <div className="font-mono-num text-[11px]">
                2024 Hold-out Brier Score — Onset 7d: {data.uncertainty?.brier_2024?.onset_7d}, Onset 14d: {data.uncertainty?.brier_2024?.onset_14d}
              </div>
            </div>
          </div>

          {/* Historical Onset Chart */}
          {data.historical_onsets?.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">Historical JJAS Rainfall Context (mm)</h3>
                <p className="text-xs text-[#61746A]">Annual monsoon totals paired with derived onset dates</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.historical_onsets}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }}
                      formatter={(val: any, _n: any, props: any) => [`${val} mm (onset: ${props?.payload?.onset_date})`, 'JJAS Rain']}
                    />
                    <Bar dataKey="rainfall" fill="#3478B9" radius={[6, 6, 0, 0]} />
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
