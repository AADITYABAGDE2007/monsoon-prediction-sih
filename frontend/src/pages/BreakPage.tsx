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
    fetchBreak(location)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setError(lang === 'en' ? 'Unable to load dry-spell forecast.' : 'सूखा दौर की जानकारी लोड नहीं हो सकी।');
        setLoading(false);
      });
  }, [location.block_id, location.lat, location.lon, lang]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={`${location.district}, ${location.state}`}
        title={lang === 'en' ? 'Dry-Spell Outlook' : 'सूखा दौर एवं वर्षा कमी'}
        subtitle={`${location.panchayat && location.panchayat !== location.block ? `${location.panchayat}, ` : ''}${location.block}`}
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
              label={lang === 'en' ? 'Dry-Spell Risk (7d)' : 'सूखा जोखिम (7 दिन)'}
              value={data.summary.break_7d_probability_pct != null ? `${data.summary.break_7d_probability_pct}%` : '--'}
              sub={
                (data.summary.break_7d_probability_pct || 0) >= 5
                  ? lang === 'en' ? 'Watch moisture' : 'नमी का ध्यान रखें'
                  : lang === 'en' ? 'Low risk' : 'कम जोखिम'
              }
              subTone={(data.summary.break_7d_probability_pct || 0) >= 5 ? 'amber' : 'forest'}
              icon={SunMedium}
              iconColor="text-[#E5A33D]"
            />
            <StatCard
              label={lang === 'en' ? 'Dry-Spell Risk (14d)' : 'सूखा जोखिम (14 दिन)'}
              value={data.summary.break_14d_probability_pct != null ? `${data.summary.break_14d_probability_pct}%` : '--'}
              sub={
                (data.summary.break_14d_probability_pct || 0) >= 12
                  ? lang === 'en' ? 'Plan irrigation' : 'सिंचाई की तैयारी करें'
                  : lang === 'en' ? 'Low risk' : 'कम जोखिम'
              }
              subTone={(data.summary.break_14d_probability_pct || 0) >= 12 ? 'amber' : 'forest'}
              icon={SunMedium}
              iconColor="text-[#E5A33D]"
            />
            <StatCard
              label={lang === 'en' ? 'Dry Days Ahead (14d)' : 'आने वाले सूखे दिन (14 दिन)'}
              value={`${data.summary.expected_dry_spell_days_next_14d} d`}
              sub={
                lang === 'en'
                  ? `Dry streak so far: ${data.summary.current_consecutive_dry_days} d`
                  : `अब तक सूखा क्रम: ${data.summary.current_consecutive_dry_days} दिन`
              }
              subTone="neutral"
              icon={Calendar}
            />
            <StatCard
              label={lang === 'en' ? 'Rainfall Shortfall (7d)' : 'वर्षा कमी (7 दिन)'}
              value={`${data.summary.expected_deficit_7d_mm} mm`}
              sub={
                lang === 'en'
                  ? `14-day shortfall: ${data.summary.expected_deficit_14d_mm} mm`
                  : `14-दिन की कमी: ${data.summary.expected_deficit_14d_mm} मिमी`
              }
              subTone={data.summary.expected_deficit_7d_mm > 15 ? 'amber' : 'neutral'}
              icon={Droplets}
              iconColor="text-[#3478B9]"
            />
          </div>

          {data.daily_dry_flags?.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#14241D]">
                    {lang === 'en' ? 'Next 14 Days: Dry vs Rainy Days' : 'अगले 14 दिन: सूखे और बारिश के दिन'}
                  </h3>
                  <p className="text-xs text-[#61746A]">
                    {lang === 'en' ? 'Values show daily expected rain (mm)' : 'संख्या प्रतिदिन अनुमानित बारिश (मिमी) दिखाती है'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="amber">{lang === 'en' ? 'Dry (<2.5 mm)' : 'सूखा (<2.5 मिमी)'}</StatusBadge>
                  <StatusBadge tone="rain">{lang === 'en' ? 'Rainy (≥2.5 mm)' : 'बारिश (≥2.5 मिमी)'}</StatusBadge>
                </div>
              </div>

              <div className="grid grid-cols-7 lg:grid-cols-14 gap-2">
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

          <div className="p-4 rounded-2xl bg-[#FDF4E3] border border-[#F0D4A0] text-xs text-[#70480B] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#E5A33D] flex-shrink-0 mt-0.5" />
            <span>
              {lang === 'en'
                ? 'During dry spells, apply mulch to keep soil moist and water crops in the evening to reduce loss.'
                : 'सूखे दौर में मिट्टी की नमी बचाने के लिए मल्चिंग करें और शाम को सिंचाई करें।'}
            </span>
          </div>

          {data.historical_breaks?.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">
                  {lang === 'en' ? 'Dry Spells in Past Monsoon Seasons' : 'पिछले वर्षों में सूखे दौर'}
                </h3>
                <p className="text-xs text-[#61746A]">
                  {lang === 'en' ? 'Periods of 5 or more dry days in a row (June–September)' : 'लगातार 5 या अधिक सूखे दिनों की संख्या (जून–सितंबर)'}
                </p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.historical_breaks}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }} />
                    <Bar dataKey="breaks" fill="#E5A33D" radius={[6, 6, 0, 0]} name={lang === 'en' ? 'Dry Spells' : 'सूखे दौर'} />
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
