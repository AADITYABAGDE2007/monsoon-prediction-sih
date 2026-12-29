import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchDashboard } from '../services/api';
import { Link } from 'react-router-dom';
import { PageHeader, StatCard, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import {
  CloudRain,
  CloudSun,
  SunMedium,
  ShieldAlert,
  TrendingUp,
  Droplets,
  ChevronRight,
  AlertTriangle,
  Sprout,
  ArrowRight,
  Thermometer,
  Wind,
  RefreshCw,
  Flame,
  Snowflake,
  LayoutDashboard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function Dashboard() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchDashboard(location)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setError(
          lang === 'en'
            ? 'Could not load forecast right now. Please try again.'
            : 'अभी मौसम की जानकारी लोड नहीं हो सकी। कृपया पुनः प्रयास करें।'
        );
        setLoading(false);
      });
  }, [location.block_id, location.lat, location.lon, location.panchayat, location.block, location.district, location.state, lang]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8"><LoadingSkeleton rows={4} /></div>;
  if (error || !data) return <ErrorState message={error || 'Data unavailable'} onRetry={loadData} />;

  const kpis = data.kpis || {};
  const liveWeather = data.live_weather;
  const isLive = data.data_availability === 'live';
  const onsetProb = kpis.onset_probability ?? 0;
  const breakProb = kpis.break_probability ?? 0;
  const heavyRainProb = kpis.heavy_rain_risk ?? 0;
  const rain7d = kpis.rain_7d_mm ?? 0;
  const anomaly = kpis.rainfall_anomaly ?? 0;

  let decision = {
    tone: 'forest' as 'forest' | 'amber' | 'neutral',
    bg: 'bg-[#EAF4ED]/65 border-[#C8DECE]',
    badge: lang === 'en' ? 'Check Soil' : 'नमी जांचें',
    title: lang === 'en' ? 'Check topsoil moisture before irrigating' : 'सिंचाई से पहले मिट्टी की नमी जांचें',
    desc:
      lang === 'en'
        ? `About ${rain7d} mm of rain is expected over the next 7 days in ${location.block}. Irrigate only if soil feels dry 5 cm down.`
        : `${location.block} में अगले 7 दिनों में लगभग ${rain7d} मिमी बारिश संभावित है। 5 सेमी नीचे मिट्टी सूखी होने पर ही सिंचाई करें।`,
  };

  if (!isLive) {
    decision = {
      tone: 'neutral',
      bg: 'bg-white border-[#E1E8E2]',
      badge: lang === 'en' ? 'Updating' : 'अपडेट हो रहा है',
      title: lang === 'en' ? 'Live weather is temporarily unavailable' : 'मौसम डेटा अभी उपलब्ध नहीं है',
      desc:
        lang === 'en'
          ? 'Please refresh in a few moments to see the latest irrigation guidance.'
          : 'ताज़ा सिंचाई सलाह देखने के लिए कृपया थोड़ी देर बाद रीफ्रेश करें।',
    };
  } else if (heavyRainProb >= 60 || rain7d >= 35) {
    decision = {
      tone: 'forest',
      bg: 'bg-[#EAF4ED] border-[#B7D4BF]',
      badge: lang === 'en' ? 'Hold Irrigation' : 'सिंचाई रोकें',
      title: lang === 'en' ? 'Hold irrigation — rain expected soon' : 'आज सिंचाई रोकें — बारिश संभावित है',
      desc:
        lang === 'en'
          ? `${rain7d} mm rainfall expected in 7 days. Keep pumps off and clear field drainage channels.`
          : `अगले 7 दिनों में ${rain7d} मिमी बारिश का अनुमान है। पंप बंद रखें और खेत की नालियां साफ रखें।`,
    };
  } else if (rain7d < 5 && (breakProb >= 5 || !kpis.is_monsoon_season)) {
    decision = {
      tone: 'amber',
      bg: 'bg-[#FDF4E3]/75 border-[#F0D4A0]',
      badge: lang === 'en' ? 'Dry Spell' : 'शुष्क मौसम',
      title: lang === 'en' ? 'Light evening irrigation recommended' : 'शाम को हल्की सिंचाई करें',
      desc:
        lang === 'en'
          ? `Only ${rain7d} mm expected over 7 days in ${location.block}. Water after 5:00 PM to reduce evaporation and apply mulch.`
          : `${location.block} में अगले 7 दिनों में केवल ${rain7d} मिमी वर्षा संभावित है। शाम 5 बजे के बाद हल्की सिंचाई करें।`,
    };
  }

  return (
    <div className="p-5 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <PageHeader
        eyebrow={`${location.district}, ${location.state}`}
        title={lang === 'en' ? `${location.panchayat || location.block} Overview` : `${location.panchayat || location.block} मौसम अवलोकन`}
        subtitle={
          location.panchayat && location.panchayat.toLowerCase() !== location.block.toLowerCase()
            ? `${location.block} · ${Number(location.lat).toFixed(3)}°N, ${Number(location.lon).toFixed(3)}°E`
            : `${Number(location.lat).toFixed(3)}°N, ${Number(location.lon).toFixed(3)}°E`
        }
        icon={LayoutDashboard}
        actions={
          <>
            <button
              onClick={loadData}
              className="mm-btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'Refresh' : 'रीफ्रेश'}</span>
            </button>
            <Link
              to="/location"
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold mm-btn-primary"
            >
              <span>{lang === 'en' ? 'Change Location' : 'स्थान बदलें'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      {/* Today's Action Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${decision.bg}`}>
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge tone={decision.tone}>{decision.badge}</StatusBadge>
            <span className="text-[11px] font-semibold text-[#61746A]">
              {lang === 'en' ? 'Today’s Advice' : 'आज की सलाह'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#14241D]">{decision.title}</h2>
          <p className="text-xs sm:text-sm text-[#3B4F45] leading-relaxed max-w-3xl">{decision.desc}</p>
        </div>
        <Link
          to="/advisory"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 mm-btn-primary text-xs font-bold whitespace-nowrap"
        >
          <span>{lang === 'en' ? 'Crop Advisory' : 'फसल सलाह'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Weather Strip */}
      <div className="mm-card mm-hero-surface rounded-2xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <StatusBadge tone={isLive ? 'forest' : 'amber'}>
            {isLive ? data.monsoon_status.status : lang === 'en' ? 'Updating' : 'अपडेट'}
          </StatusBadge>
          <h3 className="text-xl font-extrabold text-[#14241D]">
            {lang === 'en' ? data.monsoon_status.headline_en : data.monsoon_status.headline_hi}
          </h3>
          <p className="text-xs sm:text-sm text-[#61746A]">{data.monsoon_status.description}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
          {[
            { icon: Thermometer, color: 'text-[#E5A33D]', label: lang === 'en' ? 'Temp' : 'तापमान', val: liveWeather?.current?.temperature_c != null ? `${liveWeather.current.temperature_c}°C` : '--' },
            { icon: Droplets, color: 'text-[#3478B9]', label: lang === 'en' ? 'Humidity' : 'नमी', val: liveWeather?.current?.humidity_pct != null ? `${liveWeather.current.humidity_pct}%` : '--' },
            { icon: Wind, color: 'text-[#174B37]', label: lang === 'en' ? 'Wind' : 'हवा', val: liveWeather?.current?.wind_speed_kmh != null ? `${liveWeather.current.wind_speed_kmh} km/h` : '--' },
            { icon: CloudRain, color: 'text-[#3478B9]', label: lang === 'en' ? 'Rain Now' : 'अभी बारिश', val: isLive ? `${liveWeather?.current?.current_rain_mm ?? 0} mm` : '--' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-white border border-[#E1E8E2] rounded-xl px-4 py-3 min-w-[100px]">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#61746A]">
                  <Icon className={`h-3 w-3 ${item.color}`} />
                  <span>{item.label}</span>
                </div>
                <div className="text-base font-extrabold text-[#14241D] font-mono-num mt-0.5">{item.val}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Heat / Frost Warnings */}
      {((kpis.max_temp_7d != null && kpis.max_temp_7d >= 38) || (kpis.min_temp_7d != null && kpis.min_temp_7d <= 6)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kpis.max_temp_7d != null && kpis.max_temp_7d >= 38 && (
            <div className="p-4 rounded-2xl bg-[#FDF4E3] border border-[#F0D4A0] flex items-start gap-3">
              <Flame className="h-5 w-5 text-[#E5A33D] flex-shrink-0 mt-0.5" />
              <div className="text-xs text-[#70480B]">
                <div className="font-bold text-sm">
                  {lang === 'en' ? `Heat Caution (Max ${kpis.max_temp_7d}°C)` : `लू चेतावनी (अधिकतम ${kpis.max_temp_7d}°C)`}
                </div>
                <p>
                  {lang === 'en'
                    ? 'Apply mulching and avoid midday chemical sprays.'
                    : 'मल्चिंग बनाए रखें और दोपहर में छिड़काव से बचें।'}
                </p>
              </div>
            </div>
          )}
          {kpis.min_temp_7d != null && kpis.min_temp_7d <= 6 && (
            <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] flex items-start gap-3">
              <Snowflake className="h-5 w-5 text-[#3478B9] flex-shrink-0 mt-0.5" />
              <div className="text-xs text-[#1D466E]">
                <div className="font-bold text-sm">
                  {lang === 'en' ? `Frost Caution (Min ${kpis.min_temp_7d}°C)` : `पाला चेतावनी (न्यूनतम ${kpis.min_temp_7d}°C)`}
                </div>
                <p>
                  {lang === 'en'
                    ? 'Light evening irrigation protects mustard, potato, and gram crops.'
                    : 'सरसों, आलू और चने की फसल को बचाने के लिए शाम को हल्की सिंचाई करें।'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Key Outlook Numbers */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label={lang === 'en' ? 'Onset Chance (4 Days)' : 'आगमन (4 दिन)'}
          value={isLive && kpis.onset_4d_proxy != null ? `${kpis.onset_4d_proxy}%` : '--'}
          sub={`${kpis.rain_4d_mm ?? 0} mm rain`}
          subTone="forest"
          icon={CloudSun}
        />
        <StatCard
          label={lang === 'en' ? 'Onset Chance (7 Days)' : 'आगमन (7 दिन)'}
          value={isLive ? `${onsetProb}%` : '--'}
          sub={
            onsetProb >= 21
              ? lang === 'en' ? 'Likely soon' : 'संभावना अधिक'
              : lang === 'en' ? 'Low chance' : 'संभावना कम'
          }
          subTone={onsetProb >= 21 ? 'rain' : 'neutral'}
          icon={CloudRain}
          iconColor="text-[#3478B9]"
        />
        <StatCard
          label={lang === 'en' ? 'Dry-Spell Risk (7d)' : 'सूखा जोखिम (7 दिन)'}
          value={isLive ? `${breakProb}%` : '--'}
          sub={
            lang === 'en'
              ? `${kpis.expected_dry_days_14d ?? 0} dry days ahead`
              : `${kpis.expected_dry_days_14d ?? 0} सूखे दिन संभावित`
          }
          subTone={breakProb >= 5 ? 'amber' : 'forest'}
          icon={SunMedium}
          iconColor="text-[#E5A33D]"
        />
        <StatCard
          label={lang === 'en' ? 'Heavy Rain Risk' : 'भारी वर्षा जोखिम'}
          value={isLive ? `${heavyRainProb}%` : '--'}
          sub={
            heavyRainProb >= 60
              ? lang === 'en' ? 'Stay alert' : 'सावधान रहें'
              : lang === 'en' ? 'Normal' : 'सामान्य'
          }
          subTone={heavyRainProb >= 60 ? 'danger' : 'neutral'}
          icon={ShieldAlert}
          iconColor={heavyRainProb >= 60 ? 'text-[#B42318]' : 'text-[#61746A]'}
        />
        <StatCard
          label={lang === 'en' ? 'Next 7 Days Rain' : 'अगले 7 दिन वर्षा'}
          value={isLive ? `${rain7d} mm` : '--'}
          sub={
            isLive
              ? anomaly > 10
                ? lang === 'en' ? 'Above normal' : 'सामान्य से अधिक'
                : anomaly < -10
                ? lang === 'en' ? 'Below normal' : 'सामान्य से कम'
                : lang === 'en' ? 'Near normal' : 'सामान्य के करीब'
              : '--'
          }
          subTone={anomaly > 10 ? 'rain' : anomaly < -10 ? 'amber' : 'neutral'}
          icon={TrendingUp}
          iconColor="text-[#3478B9]"
        />
      </div>

      {/* Rainfall Chart */}
      <div className="mm-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#14241D]">
              {lang === 'en' ? 'Upcoming Daily Rainfall' : 'आगामी दैनिक वर्षा'}
            </h3>
            <p className="text-xs text-[#61746A]">
              {lang === 'en' ? 'Expected rain in mm per day' : 'प्रतिदिन अनुमानित बारिश (मिमी में)'}
            </p>
          </div>
          <Link to="/forecast" className="text-xs font-bold text-[#3478B9] hover:underline">
            {lang === 'en' ? 'View 14-day forecast →' : '14 दिन का पूर्वानुमान →'}
          </Link>
        </div>

        {data.rainfall_chart?.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.rainfall_chart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rainBlueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3478B9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3478B9" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#61746A' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="rainfall_mm"
                  stroke="#3478B9"
                  strokeWidth={2.5}
                  fill="url(#rainBlueFill)"
                  name={lang === 'en' ? 'Rainfall (mm)' : 'वर्षा (मिमी)'}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-[#61746A] bg-[#F7F9F6] rounded-xl border border-[#E1E8E2]">
            {lang === 'en' ? 'Rainfall chart is updating. Please refresh shortly.' : 'वर्षा चार्ट अभी अपडेट हो रहा है। कृपया थोड़ी देर बाद देखें।'}
          </div>
        )}
      </div>

      {/* Crop Advice & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="mm-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="forest">
                <Sprout className="h-3.5 w-3.5" /> {lang === 'en' ? 'Crop Advice' : 'कृषि सलाह'}
              </StatusBadge>
              <span className="text-xs font-semibold text-[#61746A]">
                {data.crop_preview.crop} · {data.crop_preview.stage}
              </span>
            </div>
            <p className="text-sm text-[#3B4F45] bg-[#F7F9F6] p-4 rounded-xl border border-[#E1E8E2] leading-relaxed">
              {lang === 'en' ? data.crop_preview.advisory_en : data.crop_preview.advisory_hi}
            </p>
          </div>
          <Link to="/advisory" className="mm-btn-secondary w-full py-2.5 text-xs font-bold text-center inline-flex items-center justify-center gap-1.5">
            <span>{lang === 'en' ? 'Open Crop Advisory' : 'पूरी कृषि सलाह देखें'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mm-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="amber">
                <AlertTriangle className="h-3.5 w-3.5" /> {lang === 'en' ? 'Alerts' : 'चेतावनियाँ'}
              </StatusBadge>
              <span className="text-xs font-mono-num text-[#61746A]">
                {data.alerts_preview.length}
              </span>
            </div>
            <div className="space-y-2">
              {data.alerts_preview.length === 0 ? (
                <p className="text-xs text-[#61746A] bg-[#F7F9F6] p-4 rounded-xl border border-[#E1E8E2]">
                  {lang === 'en' ? 'No active alerts right now.' : 'अभी कोई सक्रिय चेतावनी नहीं है।'}
                </p>
              ) : (
                data.alerts_preview.slice(0, 3).map((alt: any, idx: number) => (
                  <div key={idx} className="p-3 bg-[#F7F9F6] rounded-xl border border-[#E1E8E2] flex items-start gap-2.5">
                    <StatusBadge
                      tone={alt.severity === 'HIGH' ? 'danger' : alt.severity === 'MODERATE' ? 'amber' : 'neutral'}
                    >
                      {alt.severity}
                    </StatusBadge>
                    <p className="text-xs font-semibold text-[#14241D]">
                      {lang === 'en' ? alt.message_en : alt.message_hi}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
          <Link to="/alerts" className="mm-btn-secondary w-full py-2.5 text-xs font-bold text-center inline-flex items-center justify-center gap-1.5">
            <span>{lang === 'en' ? 'View All Alerts' : 'सभी चेतावनियाँ देखें'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
