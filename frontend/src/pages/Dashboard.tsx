import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchDashboard } from '../services/api';
import { Link } from 'react-router-dom';
import {
  CloudRain,
  Sun,
  ShieldAlert,
  TrendingUp,
  Droplets,
  Gauge,
  ChevronRight,
  Calendar,
  AlertTriangle,
  Sprout,
  ArrowRight,
  Flame,
  Snowflake,
  Thermometer,
  Wind,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Cpu,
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
      .then((dashRes) => {
        setData(dashRes);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(
          lang === 'en'
            ? 'Could not load forecast data from backend. Please retry.'
            : 'सर्वर से पूर्वानुमान डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।'
        );
        setLoading(false);
      });
  }, [location.id, lang]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-6">
        <div className="h-10 w-64 bg-slate-200/70 rounded-xl animate-pulse" />
        <div className="h-28 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 bg-white rounded-2xl border border-[#E4E9F1] animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto p-8 my-12 mm-card rounded-3xl text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-red-50 text-red-600 border border-red-100">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {lang === 'en' ? 'Unable to Fetch Forecast' : 'पूर्वानुमान लोड नहीं हुआ'}
        </h2>
        <p className="text-sm text-slate-500">{error}</p>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          <span>{lang === 'en' ? 'Retry' : 'पुनः प्रयास करें'}</span>
        </button>
      </div>
    );
  }

  const kpis = data.kpis || {};
  const liveWeather = data.live_weather;
  const onsetProb = kpis.onset_probability ?? 0;
  const breakProb = kpis.break_probability ?? 0;
  const heavyRainProb = kpis.heavy_rain_risk ?? 0;
  const rain7d = kpis.rain_7d_mm ?? 0;
  const anomaly = kpis.rainfall_anomaly ?? 0;
  const currentRain = liveWeather?.current?.current_rain_mm ?? 0;
  const maxTemp7d = kpis.max_temp_7d;
  const minTemp7d = kpis.min_temp_7d;

  // Accurate Smart Irrigation Decision Logic
  let irrigation = {
    badge: lang === 'en' ? 'Balanced Moisture' : 'संतुलित नमी',
    title: lang === 'en' ? 'Monitor Soil Moisture Before Irrigating' : 'सिंचाई से पहले मिट्टी की नमी जांचें',
    desc:
      lang === 'en'
        ? `Light rainfall (${rain7d} mm) expected over the next 7 days in ${location.block}. Irrigate only if topsoil feels dry below 5 cm.`
        : `${location.block} में अगले 7 दिनों में हल्की वर्षा (${rain7d} मिमी) संभावित है। ऊपरी 5 सेमी मिट्टी सूखने पर ही हल्की सिंचाई दें।`,
    tag: lang === 'en' ? 'Check Field' : 'खेत जांचें',
    cardClass: 'bg-white border-[#E4E9F1]',
    pillClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    btnClass: 'bg-blue-700 hover:bg-blue-800 text-white',
  };

  if (currentRain >= 5 || heavyRainProb >= 60 || rain7d >= 35) {
    irrigation = {
      badge: lang === 'en' ? 'Rain Forecast High' : 'अधिक वर्षा संभावना',
      title: lang === 'en' ? 'Hold Irrigation — Rain Expected Soon' : 'आज सिंचाई रोकें — बारिश की संभावना है',
      desc:
        lang === 'en'
          ? `Forecast indicates ${rain7d} mm rainfall over 7 days (${heavyRainProb}% heavy rain risk). Keep pump off and clear drainage channels to prevent root rot.`
          : `अगले 7 दिनों में ${rain7d} मिमी बारिश (${heavyRainProb}% जोखिम) का पूर्वानुमान है। पंप बंद रखें और जल निकासी नालियां साफ रखें।`,
      tag: lang === 'en' ? 'Saves Diesel / Power' : 'डीजल/बिजली बचत',
      cardClass: 'bg-emerald-50/50 border-emerald-200/80',
      pillClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      btnClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    };
  } else if (rain7d < 5 && (breakProb >= 35 || !kpis.is_monsoon_season)) {
    irrigation = {
      badge: lang === 'en' ? 'Dry Window Ahead' : 'शुष्क मौसम संभावित',
      title: lang === 'en' ? 'Light Evening Irrigation Recommended' : 'शाम को हल्की सिंचाई की सलाह',
      desc:
        lang === 'en'
          ? `Only ${rain7d} mm rain expected in ${location.block} over the next 7 days. Water after 5:00 PM to cut evaporation and consider mulching.`
          : `${location.block} में अगले 7 दिनों में केवल ${rain7d} मिमी बारिश संभावित है। वाष्पीकरण घटाने के लिए शाम 5 बजे के बाद हल्की सिंचाई करें।`,
      tag: lang === 'en' ? 'Protect Soil Moisture' : 'नमी सुरक्षा',
      cardClass: 'bg-amber-50/55 border-amber-200/80',
      pillClass: 'bg-amber-100 text-amber-900 border-amber-200',
      btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    };
  }

  // Dynamic KPI subtitles (never contradictory!)
  const onsetSub = onsetProb >= 50 ? 'High' : onsetProb >= 21 ? 'Above Threshold' : 'Low (Off/Pre-onset)';
  const onsetSubCls = onsetProb >= 21 ? 'text-blue-700' : 'text-slate-500';
  const breakSub = breakProb >= 40 ? 'Elevated Risk' : breakProb >= 5 ? 'Above Threshold' : 'Low Risk';
  const breakSubCls = breakProb >= 40 ? 'text-red-600' : breakProb >= 5 ? 'text-amber-700' : 'text-emerald-700';
  const heavySub = heavyRainProb >= 60 ? 'Warning Active' : heavyRainProb >= 30 ? 'Moderate' : 'Low';
  const heavySubCls = heavyRainProb >= 60 ? 'text-red-600' : heavyRainProb >= 30 ? 'text-amber-700' : 'text-emerald-700';
  const anomalyLabel = anomaly > 10 ? 'Above Normal' : anomaly < -10 ? 'Below Normal' : 'Near Normal';
  const anomalyText = `${anomaly > 0 ? '+' : ''}${anomaly}%`;
  const anomalySubCls = anomaly > 10 ? 'text-blue-700' : anomaly < -10 ? 'text-amber-700' : 'text-emerald-700';

  const statusTone =
    data.monsoon_status.status === 'Active Rain'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : data.monsoon_status.status === 'Moderate'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';

  const heatwaveActive = maxTemp7d !== null && maxTemp7d !== undefined && maxTemp7d >= 38;
  const frostActive = minTemp7d !== null && minTemp7d !== undefined && minTemp7d <= 6;

  return (
    <div className="p-5 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E9F1] pb-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-1 flex-wrap">
            <span>{location.state}</span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span>{location.district}</span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="text-slate-900">{location.block} Block</span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="text-slate-500 font-normal">{location.panchayat}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'en' ? 'Block Climate Dashboard' : 'ब्लॉक मौसम एवं मानसून डैशबोर्ड'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {data.data_source} • {data.model_version}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-[#E4E9F1] rounded-xl transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? 'Refresh' : 'रीफ्रेश'}</span>
          </button>
          <Link
            to="/location"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded-xl shadow-xs transition"
          >
            <span>{lang === 'en' ? 'Change Location' : 'स्थान बदलें'}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 1. Smart Irrigation Advisor */}
      <div className={`p-5 sm:p-6 rounded-3xl border shadow-xs ${irrigation.cardClass}`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${irrigation.pillClass}`}>
                {lang === 'en' ? 'Daily Irrigation Decision' : 'दैनिक सिंचाई निर्णय'}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E4E9F1] text-slate-700">
                {irrigation.badge}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> {irrigation.tag}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{irrigation.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">{irrigation.desc}</p>
          </div>
          <Link
            to="/advisory"
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition whitespace-nowrap ${irrigation.btnClass}`}
          >
            <span>{lang === 'en' ? 'Open Crop Advisory' : 'फसल सलाह खोलें'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Luminous Premium White Current Conditions & Status Banner */}
      <div className="mm-card rounded-3xl p-6 sm:p-7 mm-hero-surface">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${statusTone}`}>
                {data.monsoon_status.status}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E4E9F1] text-slate-600 inline-flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${data.weather_status === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {data.weather_status === 'success' ? 'Live Weather Synced' : 'Offline Baseline'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {lang === 'en' ? data.monsoon_status.headline_en : data.monsoon_status.headline_hi}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {data.monsoon_status.description}
            </p>
          </div>

          {liveWeather && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              {[
                { icon: Thermometer, color: 'text-amber-600', label: 'Temp', val: liveWeather.current.temperature_c != null ? `${liveWeather.current.temperature_c}°C` : '--' },
                { icon: Droplets, color: 'text-blue-600', label: 'Humidity', val: liveWeather.current.humidity_pct != null ? `${liveWeather.current.humidity_pct}%` : '--' },
                { icon: Wind, color: 'text-indigo-600', label: 'Wind', val: liveWeather.current.wind_speed_kmh != null ? `${liveWeather.current.wind_speed_kmh} km/h` : '--' },
                { icon: CloudRain, color: 'text-emerald-600', label: 'Rain Now', val: `${liveWeather.current.current_rain_mm ?? 0} mm` },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-white/90 border border-[#E4E9F1] rounded-2xl px-4 py-3 min-w-[105px]">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                      <Icon className={`h-3 w-3 ${stat.color}`} />
                      <span>{stat.label}</span>
                    </div>
                    <div className="text-base font-extrabold text-slate-900 font-mono-num mt-1">{stat.val}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. Dynamic Thermal Caution Cards (only highlighted when live temp hits threshold) */}
      {(heatwaveActive || frostActive) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {heatwaveActive && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white border border-amber-200 text-amber-600 flex-shrink-0">
                <Flame className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-extrabold text-amber-900 text-sm">
                  {lang === 'en' ? `Heatwave Caution (Max ${maxTemp7d}°C)` : `लू / ताप चेतावनी (अधिकतम ${maxTemp7d}°C)`}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'en'
                    ? 'Daytime temperature crosses 38°C within 7 days. Apply organic mulch and avoid midday sprays.'
                    : 'आगामी 7 दिनों में तापमान 38°C से ऊपर जा सकता है। मल्चिंग करें और दोपहर में छिड़काव न करें।'}
                </p>
              </div>
            </div>
          )}
          {frostActive && (
            <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white border border-sky-200 text-sky-600 flex-shrink-0">
                <Snowflake className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-extrabold text-sky-900 text-sm">
                  {lang === 'en' ? `Frost Caution (Min ${minTemp7d}°C)` : `पाला चेतावनी (न्यूनतम ${minTemp7d}°C)`}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'en'
                    ? 'Night temperature may dip to 6°C or below. Light evening irrigation protects mustard, potato, and gram crops.'
                    : 'रात का तापमान 6°C या नीचे जा सकता है। सरसों, आलू और चने की फसल को पाले से बचाने हेतु शाम को हल्की सिंचाई करें।'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. 6 KPI Cards with Accurate Subtitles */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? 'Onset (7d)' : 'आगमन (7 दिन)'}</span>
            <CloudRain className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{onsetProb}%</div>
          <div className={`text-[11px] font-semibold mt-1 ${onsetSubCls}`}>{onsetSub}</div>
        </div>

        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? 'Break (7d)' : 'सूखा (7 दिन)'}</span>
            <Sun className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{breakProb}%</div>
          <div className={`text-[11px] font-semibold mt-1 ${breakSubCls}`}>{breakSub}</div>
        </div>

        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? 'Heavy Rain' : 'भारी वर्षा'}</span>
            <ShieldAlert className="h-4 w-4 text-red-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{heavyRainProb}%</div>
          <div className={`text-[11px] font-semibold mt-1 ${heavySubCls}`}>{heavySub}</div>
        </div>

        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? '7d Anomaly' : '7-दिन विचलन'}</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{anomalyText}</div>
          <div className={`text-[11px] font-semibold mt-1 ${anomalySubCls}`}>{anomalyLabel}</div>
        </div>

        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? '7d Forecast' : '7-दिन वर्षा'}</span>
            <Droplets className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{rain7d} <span className="text-sm font-semibold text-slate-500">mm</span></div>
          <div className="text-[11px] font-medium text-slate-500 mt-1">14d: {kpis.rain_14d_mm ?? 0} mm</div>
        </div>

        <div className="mm-card mm-card-hover p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">{lang === 'en' ? 'Confidence' : 'विश्वसनीयता'}</span>
            <Gauge className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono-num">{kpis.confidence ?? 0}%</div>
          <div className="text-[11px] font-medium text-slate-500 mt-1">
            {data.weather_status === 'success' ? 'Live Feed Active' : 'Degraded Feed'}
          </div>
        </div>
      </div>

      {/* 5. Horizon Outlook Summary Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            {lang === 'en' ? 'Multi-Horizon Forecast & Model Signals' : 'बहु-अवधि पूर्वानुमान एवं मॉडल संकेत'}
          </h3>
          <Link to="/explainability" className="text-xs font-bold text-indigo-700 hover:underline inline-flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? 'Why these probabilities? (SHAP) →' : 'SHAP कारण देखें →'}</span>
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.forecast_windows.map((win: any, idx: number) => (
            <div key={idx} className="mm-card mm-card-hover p-5 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{win.window}</span>
              <div className="text-lg font-extrabold text-slate-900 mt-1 font-mono-num">{win.status}</div>
              <div className="text-xs text-slate-500 mt-3 pt-2.5 border-t border-slate-100 flex justify-between">
                <span>{idx >= 2 ? 'Policy:' : 'Expected:'}</span>
                <span className="font-semibold text-slate-800 font-mono-num">{win.rainfall_mm}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1 flex justify-between">
                <span>Risk Level:</span>
                <span className={`font-bold ${win.risk === 'High' || win.risk === 'Elevated' ? 'text-red-600' : win.risk === 'Moderate' ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {win.risk}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Daily Forecast Chart */}
      <div className="mm-card p-6 rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {data.rainfall_chart.length > 0
                ? lang === 'en'
                  ? `${data.rainfall_chart.length}-Day Daily Rainfall Forecast`
                  : `${data.rainfall_chart.length}-दिवसीय दैनिक वर्षा पूर्वानुमान`
                : lang === 'en'
                ? 'Daily Rainfall Forecast'
                : 'दैनिक वर्षा पूर्वानुमान'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'en'
                ? `Projected daily precipitation (mm/day) for ${location.block} Block`
                : `${location.block} ब्लॉक हेतु दैनिक वर्षा पूर्वानुमान (मिमी/दिन)`}
            </p>
          </div>
          <span className="text-[11px] font-bold font-mono-num px-2.5 py-1 rounded-full bg-[#F0F4F9] text-slate-600 border border-[#E4E9F1]">
            mm / day
          </span>
        </div>

        {data.rainfall_chart.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.rainfall_chart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rainGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#E4E9F1' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E4E9F1',
                    boxShadow: '0 8px 24px -12px rgba(15,23,42,0.15)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rainfall_mm"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#rainGradLight)"
                  name="Forecast Rain (mm)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-slate-500 bg-[#F6F8FB] rounded-2xl border border-[#E4E9F1]">
            {lang === 'en'
              ? 'Upstream forecast timeseries temporarily unavailable. Click Refresh to retry.'
              : 'पूर्वानुमान श्रृंखला अभी उपलब्ध नहीं है। कृपया रीफ्रेश करें।'}
          </div>
        )}
      </div>

      {/* 7. Bottom Dual Preview Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="mm-card p-6 rounded-3xl flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1.5">
                <Sprout className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Crop Advisory Preview' : 'फसल सलाह सारांश'}
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {data.crop_preview.crop} • {data.crop_preview.stage}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed bg-[#F6F8FB] p-4 rounded-2xl border border-[#E4E9F1]">
              {lang === 'en' ? data.crop_preview.advisory_en : data.crop_preview.advisory_hi}
            </p>
          </div>
          <Link
            to="/advisory"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition"
          >
            {lang === 'en' ? 'Explore All 6 Crops & Voice Audio' : 'सभी 6 फसलें व हिंदी ऑडियो सलाह देखें'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mm-card p-6 rounded-3xl flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2.5 py-1 rounded-full border border-red-200 inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Active Alerts' : 'सक्रिय चेतावनियाँ'}
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                {data.alerts_preview.length} {data.alerts_preview.length === 1 ? 'Alert' : 'Alerts'}
              </span>
            </div>
            <div className="space-y-2.5">
              {data.alerts_preview.map((alt: any, idx: number) => (
                <div key={idx} className="p-3.5 bg-[#F6F8FB] rounded-2xl border border-[#E4E9F1] flex items-start gap-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase mt-0.5 flex-shrink-0 ${
                    alt.severity === 'HIGH'
                      ? 'bg-red-100 text-red-700'
                      : alt.severity === 'MODERATE'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}>
                    {alt.severity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900">
                      {lang === 'en' ? alt.message_en : alt.message_hi}
                    </p>
                    <span className="text-[10px] text-slate-400">{alt.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Link
            to="/alerts"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 text-xs font-bold text-slate-800 bg-[#F6F8FB] hover:bg-slate-100 border border-[#CBD5E1] rounded-xl transition"
          >
            {lang === 'en' ? 'Open Alerts Center' : 'चेतावनी केंद्र खोलें'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
