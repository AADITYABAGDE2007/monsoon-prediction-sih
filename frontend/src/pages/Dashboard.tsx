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
    fetchDashboard(String(location.id))
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        setError(
          lang === 'en'
            ? 'Could not reach backend forecast API. Please retry.'
            : 'सर्वर से पूर्वानुमान डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।'
        );
        setLoading(false);
      });
  }, [location.id, lang]);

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

  // Smart sowing / irrigation decision derived strictly from live forecast
  let decision = {
    tone: 'forest' as 'forest' | 'amber' | 'neutral',
    bg: 'bg-[#EAF4ED]/65 border-[#C8DECE]',
    badge: lang === 'en' ? 'Monitor Soil' : 'नमी जांचें',
    title: lang === 'en' ? 'Check Topsoil Moisture Before Irrigating' : 'सिंचाई से पहले मिट्टी की नमी जांचें',
    desc:
      lang === 'en'
        ? `Forecast shows ${rain7d} mm over the next 7 days in ${location.block}. Irrigate only if soil is dry 5 cm below the surface.`
        : `${location.block} में अगले 7 दिनों में ${rain7d} मिमी बारिश संभावित है। 5 सेमी नीचे मिट्टी सूखी होने पर ही सिंचाई करें।`,
  };

  if (!isLive) {
    decision = {
      tone: 'neutral',
      bg: 'bg-white border-[#E1E8E2]',
      badge: 'Offline Feed',
      title: lang === 'en' ? 'Live Weather Feed Unavailable' : 'लाइव मौसम डेटा अनुपलब्ध',
      desc: lang === 'en'
        ? 'No synthetic irrigation advisory is issued while live weather APIs are unreachable.'
        : 'लाइव मौसम डेटा उपलब्ध न होने के कारण अभी कोई अनुमानित सिंचाई सलाह नहीं दिखाई जा रही है।',
    };
  } else if (heavyRainProb >= 60 || rain7d >= 35) {
    decision = {
      tone: 'forest',
      bg: 'bg-[#EAF4ED] border-[#B7D4BF]',
      badge: lang === 'en' ? 'Hold Irrigation' : 'सिंचाई रोकें',
      title: lang === 'en' ? 'Hold Irrigation — Rain Expected Soon' : 'आज सिंचाई रोकें — बारिश संभावित है',
      desc:
        lang === 'en'
          ? `${rain7d} mm rainfall forecast in 7 days (${heavyRainProb}% heavy rain risk). Keep pump off and clear drainage channels.`
          : `अगले 7 दिनों में ${rain7d} मिमी बारिश (${heavyRainProb}% जोखिम) का अनुमान है। पंप बंद रखें और नालियां साफ रखें।`,
    };
  } else if (rain7d < 5 && (breakProb >= 5 || !kpis.is_monsoon_season)) {
    decision = {
      tone: 'amber',
      bg: 'bg-[#FDF4E3]/75 border-[#F0D4A0]',
      badge: lang === 'en' ? 'Dry Window' : 'शुष्क मौसम',
      title: lang === 'en' ? 'Light Evening Irrigation Recommended' : 'शाम को हल्की सिंचाई करें',
      desc:
        lang === 'en'
          ? `Only ${rain7d} mm expected over 7 days in ${location.block}. Water after 5:00 PM to reduce evaporation and apply mulch.`
          : `${location.block} में अगले 7 दिनों में केवल ${rain7d} मिमी वर्षा संभावित है। शाम 5 बजे के बाद हल्की सिंचाई करें।`,
    };
  }

  return (
    <div className="p-5 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <PageHeader
        eyebrow={`${location.state} · ${location.district} · ${location.block}`}
        title={lang === 'en' ? 'Farmer Home Dashboard' : 'किसान मुख्य डैशबोर्ड'}
        subtitle={`${location.panchayat} · ${data.data_source} · ${data.model_version}`}
        icon={LayoutDashboard}
        actions={
          <>
            <button
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#C8D4CA] text-[#14241D] hover:bg-[#EAF4ED] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'Refresh' : 'रीफ्रेश'}</span>
            </button>
            <Link
              to="/location"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold mm-btn-primary"
            >
              <span>{lang === 'en' ? 'Change Location' : 'स्थान बदलें'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      {/* Primary Action Decision Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${decision.bg}`}>
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge tone={decision.tone}>{decision.badge}</StatusBadge>
            <span className="text-[11px] font-semibold text-[#61746A]">
              {lang === 'en' ? 'Daily Farm Action' : 'दैनिक कृषि निर्णय'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#14241D]">{decision.title}</h2>
          <p className="text-xs sm:text-sm text-[#3B4F45] leading-relaxed max-w-3xl">{decision.desc}</p>
        </div>
        <Link
          to="/advisory"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl mm-btn-primary text-xs font-bold whitespace-nowrap"
        >
          <span>{lang === 'en' ? 'Crop Advisory' : 'फसल सलाह'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Weather Strip */}
      <div className="mm-card mm-hero-surface rounded-2xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <StatusBadge tone={isLive ? 'forest' : 'amber'}>
            {isLive ? data.monsoon_status.status : 'Feed Unavailable'}
          </StatusBadge>
          <h3 className="text-xl font-extrabold text-[#14241D]">
            {lang === 'en' ? data.monsoon_status.headline_en : data.monsoon_status.headline_hi}
          </h3>
          <p className="text-xs sm:text-sm text-[#61746A]">{data.monsoon_status.description}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
          {[
            { icon: Thermometer, color: 'text-[#E5A33D]', label: 'Temp', val: liveWeather?.current?.temperature_c != null ? `${liveWeather.current.temperature_c}°C` : 'N/A' },
            { icon: Droplets, color: 'text-[#3478B9]', label: 'Humidity', val: liveWeather?.current?.humidity_pct != null ? `${liveWeather.current.humidity_pct}%` : 'N/A' },
            { icon: Wind, color: 'text-[#174B37]', label: 'Wind', val: liveWeather?.current?.wind_speed_kmh != null ? `${liveWeather.current.wind_speed_kmh} km/h` : 'N/A' },
            { icon: CloudRain, color: 'text-[#3478B9]', label: 'Rain Now', val: isLive ? `${liveWeather?.current?.current_rain_mm ?? 0} mm` : 'N/A' },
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

      {/* Thermal Caution Cards when triggered by real temperatures */}
      {((kpis.max_temp_7d != null && kpis.max_temp_7d >= 38) || (kpis.min_temp_7d != null && kpis.min_temp_7d <= 6)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kpis.max_temp_7d != null && kpis.max_temp_7d >= 38 && (
            <div className="p-4 rounded-2xl bg-[#FDF4E3] border border-[#F0D4A0] flex items-start gap-3">
              <Flame className="h-5 w-5 text-[#E5A33D] flex-shrink-0 mt-0.5" />
              <div className="text-xs text-[#70480B]">
                <div className="font-bold text-sm">Heatwave Caution (Max {kpis.max_temp_7d}°C)</div>
                <p>Apply mulching and avoid midday chemical sprays.</p>
              </div>
            </div>
          )}
          {kpis.min_temp_7d != null && kpis.min_temp_7d <= 6 && (
            <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] flex items-start gap-3">
              <Snowflake className="h-5 w-5 text-[#3478B9] flex-shrink-0 mt-0.5" />
              <div className="text-xs text-[#1D466E]">
                <div className="font-bold text-sm">Frost Caution (Min {kpis.min_temp_7d}°C)</div>
                <p>Light evening irrigation protects mustard, potato, and gram crops.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5 Focused Core KPIs (Clean, minimal, zero fake confidence) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label={lang === 'en' ? 'Onset (4d Proxy)' : 'आगमन (4 दिन)'}
          value={isLive && kpis.onset_4d_proxy != null ? `${kpis.onset_4d_proxy}%` : 'N/A'}
          sub={`${kpis.rain_4d_mm ?? 0} mm rain`}
          subTone="forest"
          icon={CloudSun}
        />
        <StatCard
          label={lang === 'en' ? 'Onset (7d ML)' : 'आगमन (7 दिन)'}
          value={isLive ? `${onsetProb}%` : 'N/A'}
          sub={onsetProb >= 21 ? 'Above 21% threshold' : 'Below 21% threshold'}
          subTone={onsetProb >= 21 ? 'rain' : 'neutral'}
          icon={CloudRain}
          iconColor="text-[#3478B9]"
        />
        <StatCard
          label={lang === 'en' ? 'Break Risk (7d ML)' : 'सूखा जोखिम (7 दिन)'}
          value={isLive ? `${breakProb}%` : 'N/A'}
          sub={`${kpis.expected_dry_days_14d ?? 0} dry days / 14d`}
          subTone={breakProb >= 5 ? 'amber' : 'forest'}
          icon={SunMedium}
          iconColor="text-[#E5A33D]"
        />
        <StatCard
          label={lang === 'en' ? 'Heavy Rain Risk' : 'भारी वर्षा जोखिम'}
          value={isLive ? `${heavyRainProb}%` : 'N/A'}
          sub={heavyRainProb >= 60 ? 'Warning elevated' : 'Manageable'}
          subTone={heavyRainProb >= 60 ? 'danger' : 'neutral'}
          icon={ShieldAlert}
          iconColor={heavyRainProb >= 60 ? 'text-[#B42318]' : 'text-[#61746A]'}
        />
        <StatCard
          label={lang === 'en' ? '7d Rainfall' : '7-दिन वर्षा'}
          value={isLive ? `${rain7d} mm` : 'N/A'}
          sub={isLive ? `${anomaly > 0 ? '+' : ''}${anomaly}% vs reference` : 'Unavailable'}
          subTone={anomaly > 10 ? 'rain' : anomaly < -10 ? 'amber' : 'neutral'}
          icon={TrendingUp}
          iconColor="text-[#3478B9]"
        />
      </div>

      {/* Rainfall Trend Chart */}
      <div className="mm-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#14241D]">
              {lang === 'en' ? 'Upcoming Daily Rainfall Outlook' : 'आगामी दैनिक वर्षा पूर्वानुमान'}
            </h3>
            <p className="text-xs text-[#61746A]">
              {data.uncertainty?.note}
            </p>
          </div>
          <Link to="/forecast" className="text-xs font-bold text-[#3478B9] hover:underline">
            {lang === 'en' ? 'Full Rainfall Forecast →' : 'विस्तृत पूर्वानुमान →'}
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
                  name="Rainfall (mm)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-[#61746A] bg-[#F7F9F6] rounded-xl border border-[#E1E8E2]">
            Forecast timeseries unavailable — no placeholder chart rendered.
          </div>
        )}
      </div>

      {/* Advisory & Alerts Previews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="mm-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="forest">
                <Sprout className="h-3.5 w-3.5" /> {lang === 'en' ? 'Crop Advisory' : 'कृषि सलाह'}
              </StatusBadge>
              <span className="text-xs font-semibold text-[#61746A]">
                {data.crop_preview.crop} · {data.crop_preview.stage}
              </span>
            </div>
            <p className="text-sm text-[#3B4F45] bg-[#F7F9F6] p-4 rounded-xl border border-[#E1E8E2] leading-relaxed">
              {lang === 'en' ? data.crop_preview.advisory_en : data.crop_preview.advisory_hi}
            </p>
          </div>
          <Link to="/advisory" className="mm-btn-secondary w-full py-2.5 rounded-xl text-xs font-bold text-center inline-flex items-center justify-center gap-1.5">
            <span>{lang === 'en' ? 'Open 6×6 Crop Advisory & Voice Audio' : 'संपूर्ण कृषि सलाह व ऑडियो खोलें'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mm-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="amber">
                <AlertTriangle className="h-3.5 w-3.5" /> {lang === 'en' ? 'Active Alerts' : 'सक्रिय चेतावनियाँ'}
              </StatusBadge>
              <span className="text-xs font-mono-num text-[#61746A]">
                {data.alerts_preview.length} item(s)
              </span>
            </div>
            <div className="space-y-2">
              {data.alerts_preview.length === 0 ? (
                <p className="text-xs text-[#61746A] bg-[#F7F9F6] p-4 rounded-xl border border-[#E1E8E2]">
                  Live alert evaluation unavailable while weather feed is offline.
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
          <Link to="/alerts" className="mm-btn-secondary w-full py-2.5 rounded-xl text-xs font-bold text-center inline-flex items-center justify-center gap-1.5">
            <span>{lang === 'en' ? 'Manage Alerts & Preferences' : 'चेतावनी केंद्र खोलें'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
