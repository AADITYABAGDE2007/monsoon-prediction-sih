import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { fetchDashboard, fetchModelInfo } from '../services/api';
import {
  CloudRain,
  Sprout,
  Cpu,
  ArrowRight,
  MapPin,
  CheckCircle2,
  XCircle,
  UserPlus,
  LogIn,
  Globe,
  Thermometer,
  Droplets,
  Wind,
  ShieldCheck,
  Activity,
  BarChart3,
} from 'lucide-react';
import Footer from '../components/layout/Footer';

export default function LandingPage() {
  const { lang, setLang, user } = useApp();
  const [preview, setPreview] = useState<any>(null);
  const [modelMeta, setModelMeta] = useState<any>(null);
  const [previewError, setPreviewError] = useState(false);

  const toggleLanguage = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    fetchDashboard('1')
      .then((res) => setPreview(res))
      .catch(() => setPreviewError(true));
    fetchModelInfo()
      .then((res) => setModelMeta(res))
      .catch(() => null);
  }, []);

  const registryRows = modelMeta?.registry_models || [
    { key: 'onset_7d', label: 'Onset 7-Day', threshold: 0.21, metrics_2024: { roc_auc: 0.9146, brier_score: 0.0343, accuracy: 0.949 } },
    { key: 'onset_14d', label: 'Onset 14-Day', threshold: 0.25, metrics_2024: { roc_auc: 0.9004, brier_score: 0.0602, accuracy: 0.897 } },
    { key: 'break_7d', label: 'Break 7-Day', threshold: 0.05, metrics_2024: { roc_auc: 0.8876, brier_score: 0.0082, accuracy: 0.951 } },
    { key: 'break_14d', label: 'Break 14-Day', threshold: 0.12, metrics_2024: { roc_auc: 0.8723, brier_score: 0.0182, accuracy: 0.954 } },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F8FB] text-slate-900">
      {/* Frosted Porcelain Top Header */}
      <header className="mm-glass border-b border-[#E4E9F1] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-br from-blue-700 to-blue-500 p-2 rounded-xl shadow-sm shadow-blue-600/20">
              <CloudRain className="h-5 w-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-slate-900 block">
                MonsoonMitra
              </span>
              <span className="text-[10px] font-semibold text-blue-700 uppercase tracking-wider hidden sm:block">
                SIH26086 • Precision Agro-Climate AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="#how-it-works"
              className="hidden md:inline text-xs font-semibold text-slate-600 hover:text-blue-700 px-2.5 py-1.5 transition"
            >
              {lang === 'en' ? 'How It Works' : 'कैसे काम करता है'}
            </a>
            <a
              href="#benchmarks"
              className="hidden md:inline text-xs font-semibold text-slate-600 hover:text-blue-700 px-2.5 py-1.5 transition"
            >
              {lang === 'en' ? 'Model Proof' : 'मॉडल सटीकता'}
            </a>

            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-slate-50 border border-[#E4E9F1] text-slate-700 transition cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {user ? (
              <Link
                to="/dashboard"
                className="bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-full transition shadow-sm flex items-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Open Dashboard' : 'डैशबोर्ड खोलें'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-full transition flex items-center gap-1"
                >
                  <LogIn className="h-4 w-4 text-blue-600" />
                  <span>{lang === 'en' ? 'Login' : 'लॉगिन'}</span>
                </Link>
                <Link
                  to="/register"
                  className="bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-full transition shadow-sm shadow-blue-700/20 flex items-center gap-1.5"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">{lang === 'en' ? 'Get Started' : 'शुरू करें'}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Premium Light Editorial Hero */}
      <section className="mm-hero-surface border-b border-[#E4E9F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                <span>
                  {lang === 'en'
                    ? 'SIH26086 • Hyperlocal Monsoon Onset & Break AI'
                    : 'SIH26086 • ब्लॉक-स्तरीय मानसून आगमन एवं सूखा AI'}
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                {lang === 'en' ? (
                  <>
                    Know when to sow, <br />
                    when to{' '}
                    <span className="text-blue-700">hold irrigation</span>,{' '}
                    <br className="hidden sm:block" />
                    at block scale.
                  </>
                ) : (
                  <>
                    कब बुवाई करें और कब{' '}
                    <span className="text-blue-700">सिंचाई रोकें</span> —{' '}
                    सीधे अपने ब्लॉक स्तर पर जानें।
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {lang === 'en'
                  ? 'MonsoonMitra turns live atmospheric forecasts and 4 isotonic-calibrated XGBoost models (34 climate features) into simple onset/dry-spell risk scores, SHAP explanations, and bilingual crop advisories across 1,646 Indian locations.'
                  : 'मानसून मित्र लाइव वायुमंडलीय डेटा और 4 कैलिब्रेटेड XGBoost मॉडल (34 संकेत) की मदद से 1,646 भारतीय स्थानों के लिए मानसून आगमन, सूखे दौर का जोखिम, SHAP कारण और हिंदी-अंग्रेजी फसल सलाह देता है।'}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="bg-blue-700 hover:bg-blue-800 text-white px-7 py-3.5 rounded-2xl font-bold text-sm transition shadow-lg shadow-blue-700/15 flex items-center justify-center gap-2"
                  >
                    <span>{lang === 'en' ? 'Open Dashboard' : 'डैशबोर्ड खोलें'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="bg-blue-700 hover:bg-blue-800 text-white px-7 py-3.5 rounded-2xl font-bold text-sm transition shadow-lg shadow-blue-700/15 flex items-center justify-center gap-2"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>{lang === 'en' ? 'Register Your Block' : 'अपना ब्लॉक पंजीकृत करें'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="bg-white hover:bg-slate-50 border border-[#CBD5E1] text-slate-800 px-7 py-3.5 rounded-2xl font-bold text-sm transition flex items-center justify-center gap-2"
                    >
                      <LogIn className="h-4 w-4 text-blue-600" />
                      <span>{lang === 'en' ? 'Kisan Login (OTP)' : 'किसान लॉगिन (OTP)'}</span>
                    </Link>
                  </>
                )}
              </div>

              {/* Clean Trust Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 max-w-xl">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 font-mono-num">1,646</div>
                  <div className="text-xs text-slate-500 font-medium">
                    {lang === 'en' ? 'Locations • 36 States/UTs' : 'स्थान • 36 राज्य/केंद्र शासित'}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-blue-700 font-mono-num">0.915</div>
                  <div className="text-xs text-slate-500 font-medium">
                    {lang === 'en' ? 'Onset-7d ROC-AUC (2024)' : 'Onset-7d ROC-AUC (2024)'}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-emerald-700 font-mono-num">34</div>
                  <div className="text-xs text-slate-500 font-medium">
                    {lang === 'en' ? 'Atmospheric Features' : 'वायुमंडलीय संकेत'}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: LIVE Backend Preview Card */}
            <div className="lg:col-span-5">
              <div className="mm-card rounded-3xl p-6 sm:p-7 space-y-5 relative overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-700 flex-shrink-0">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {preview?.location
                          ? `${preview.location.block} Block, ${preview.location.district}`
                          : 'Anantapur Block, Anantapur'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {preview?.data_source || (previewError ? 'Connecting to API...' : 'Fetching live forecast...')}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold uppercase flex-shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>

                {preview ? (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-[#F6F8FB] rounded-2xl p-3.5 border border-[#E4E9F1]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                          <Thermometer className="h-3 w-3 text-amber-600" /> Temp
                        </div>
                        <div className="text-xl font-extrabold text-slate-900 font-mono-num mt-1">
                          {preview.live_weather?.current?.temperature_c ?? '--'}°C
                        </div>
                      </div>
                      <div className="bg-[#F6F8FB] rounded-2xl p-3.5 border border-[#E4E9F1]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                          <Droplets className="h-3 w-3 text-blue-600" /> RH
                        </div>
                        <div className="text-xl font-extrabold text-slate-900 font-mono-num mt-1">
                          {preview.live_weather?.current?.humidity_pct ?? '--'}%
                        </div>
                      </div>
                      <div className="bg-[#F6F8FB] rounded-2xl p-3.5 border border-[#E4E9F1]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                          <Wind className="h-3 w-3 text-indigo-600" /> 7d Rain
                        </div>
                        <div className="text-xl font-extrabold text-slate-900 font-mono-num mt-1">
                          {preview.kpis?.rain_7d_mm ?? 0} mm
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100">
                        <div className="text-[10px] font-bold uppercase text-blue-700">Onset 7d (XGBoost)</div>
                        <div className="text-2xl font-extrabold text-blue-900 font-mono-num mt-0.5">
                          {preview.kpis?.onset_probability ?? 0}%
                        </div>
                        <div className="text-[11px] text-blue-700/80">Threshold: 21%</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100">
                        <div className="text-[10px] font-bold uppercase text-amber-800">Break 7d (XGBoost)</div>
                        <div className="text-2xl font-extrabold text-amber-900 font-mono-num mt-0.5">
                          {preview.kpis?.break_probability ?? 0}%
                        </div>
                        <div className="text-[11px] text-amber-800/80">Threshold: 5%</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F6F8FB] border border-[#E4E9F1] space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        {preview.monsoon_status?.status}
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {lang === 'en'
                          ? preview.monsoon_status?.headline_en
                          : preview.monsoon_status?.headline_hi}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {preview.monsoon_status?.description}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3 py-6">
                    <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
                    <div className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
                    <div className="text-center text-xs text-slate-500">
                      {previewError
                        ? 'Backend is waking up — login or refresh in a few seconds.'
                        : 'Loading live weather & XGBoost prediction preview...'}
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                  <span>Real API output • location_id=1</span>
                  <Link to="/login" className="font-bold text-blue-700 hover:underline">
                    {lang === 'en' ? 'Pick your block →' : 'अपना ब्लॉक चुनें →'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Statement: Why City Apps Fail vs MonsoonMitra */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E4E9F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-widest">
              {lang === 'en' ? 'The Problem Statement' : 'समस्या जिसका हम समाधान करते हैं'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              {lang === 'en'
                ? 'Generic weather apps don’t tell farmers what to do next.'
                : 'सामान्य मौसम ऐप किसानों को सही निर्णय नहीं बताते।'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {lang === 'en'
                ? 'Indian rainfed farmers face costly decisions during sowing and mid-season dry spells. Knowing only today’s city temperature leads to premature sowing, failed germination, and wasted diesel/electricity irrigating right before rain.'
                : 'खरीफ व रबी किसानों के सामने सबसे बड़ी चुनौती सही बुवाई समय और सूखे दौर (ब्रेक) का पता न होना है। सिर्फ शहर का तापमान जानने से गलत बुवाई, फसल तनाव और बारिश से पहले व्यर्थ सिंचाई खर्च होता है।'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[#FAFBFD] border border-[#E4E9F1] p-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-rose-700 bg-rose-50 border border-rose-200/70 px-3 py-1 rounded-full">
                <XCircle className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Without MonsoonMitra' : 'सामान्य मौसम ऐप'}
              </div>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 text-rose-500 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? 'City-level temperature only — no block or panchayat resolution.' : 'सिर्फ शहर का तापमान — ब्लॉक या पंचायत स्तर की जानकारी नहीं।'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 text-rose-500 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? 'No calibrated probability for monsoon onset or 5–7 day dry spells.' : 'मानसून आगमन या 5–7 दिन के सूखे दौर की कैलिब्रेटेड संभावना नहीं।'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 text-rose-500 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? 'Black-box numbers with no crop-stage action or explanation.' : 'कोई कारण या फसल-अवस्था आधारित स्पष्ट कृषि सलाह नहीं।'}</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl bg-blue-50/40 border border-blue-200/80 p-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-blue-800 bg-white border border-blue-200 px-3 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {lang === 'en' ? 'With MonsoonMitra' : 'मानसून मित्र के साथ'}
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? '1,646 mapped rural blocks & panchayats using exact latitude/longitude.' : '1,646 मैप्ड ब्लॉक व पंचायतों के सटीक निर्देशांक पर आधारित पूर्वानुमान।'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? '4 isotonic-calibrated XGBoost models + live Open-Meteo / MET Norway forecasts.' : '4 कैलिब्रेटेड XGBoost मॉडल + लाइव Open-Meteo / MET Norway डेटा।'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>{lang === 'en' ? 'Clear Irrigate vs Hold decision, 6×6 crop advisories (Hindi TTS), & real-time SHAP.' : 'सिंचाई निर्णय, 6×6 फसल सलाह (हिंदी आवाज़ सहित) और रियल-टाइम SHAP।'}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works: 4-Step Pipeline */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-[#F6F8FB] border-b border-[#E4E9F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-widest">
              {lang === 'en' ? 'How It Works' : 'प्रणाली कैसे काम करती है'}
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900">
              {lang === 'en' ? 'From Atmospheric Physics to Farm Action' : 'वायुमंडलीय डेटा से सीधे खेत के निर्णय तक'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                icon: MapPin,
                accent: 'text-blue-700 bg-blue-50 border-blue-100',
                title_en: 'Lock Block Coordinates',
                title_hi: 'सटीक ब्लॉक चयन',
                desc_en: 'Select State → District → Block → Gram Panchayat to bind predictions to exact lat/lon.',
                desc_hi: 'राज्य → ज़िला → ब्लॉक → पंचायत चुनकर सटीक स्थान सेट करें।',
              },
              {
                step: '02',
                icon: Activity,
                accent: 'text-indigo-700 bg-indigo-50 border-indigo-100',
                title_en: 'Live Weather Ingestion',
                title_hi: 'लाइव मौसम डेटा सिंक',
                desc_en: 'Fetches rain, humidity, wind, pressure & multi-day forecast via Open-Meteo (with MET Norway failover).',
                desc_hi: 'वर्षा, नमी, हवा व दबाव का लाइव पूर्वानुमान प्राप्त करता है।',
              },
              {
                step: '03',
                icon: Cpu,
                accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
                title_en: 'XGBoost + SHAP Inference',
                title_hi: 'XGBoost + SHAP गणना',
                desc_en: 'Runs 4 calibrated models on 34 features and computes exact SHAP contributions live.',
                desc_hi: '34 संकेतों पर 4 मॉडल चलाकर हर परिणाम का कारण दिखाता है।',
              },
              {
                step: '04',
                icon: Sprout,
                accent: 'text-amber-700 bg-amber-50 border-amber-100',
                title_en: 'Actionable Advisory',
                title_hi: 'सीधी कृषि सलाह',
                desc_en: 'Outputs Irrigate / Hold guidance, 6×6 crop rules, Hindi voice audio, and WhatsApp alerts.',
                desc_hi: 'सिंचाई रोकें/करें निर्णय, हिंदी ऑडियो सलाह और व्हाट्सएप शेयर।',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="mm-card mm-card-hover rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl border ${item.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-300 font-mono-num">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'en' ? item.title_en : item.title_hi}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'en' ? item.desc_en : item.desc_hi}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Verified 2024 Model Benchmarks */}
      <section id="benchmarks" className="py-16 lg:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-widest flex items-center gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Scientific Verification (2024 Hold-Out Year)' : 'वैज्ञानिक सत्यापन (2024 टेस्ट वर्ष)'}
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900">
                {lang === 'en' ? 'Real Model Metrics — Zero Inflated Claims' : 'वास्तविक मॉडल सटीकता'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Trained chronologically on 2009–2021 • Calibrated on 2022 (Isotonic Regression) • Threshold tuned on 2023 • Evaluated on untouched 2024.
              </p>
            </div>
          </div>

          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6F8FB] border-b border-[#E4E9F1] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Model</th>
                    <th className="py-3.5 px-5">ROC-AUC</th>
                    <th className="py-3.5 px-5">Brier Score</th>
                    <th className="py-3.5 px-5">Accuracy</th>
                    <th className="py-3.5 px-5">Alert Threshold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {registryRows.map((row: any) => (
                    <tr key={row.key} className="hover:bg-[#FAFBFD] transition-colors">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{row.label}</td>
                      <td className="py-3.5 px-5 font-mono-num font-bold text-blue-700">
                        {(row.metrics_2024?.roc_auc ?? 0).toFixed(3)}
                      </td>
                      <td className="py-3.5 px-5 font-mono-num text-slate-700">
                        {(row.metrics_2024?.brier_score ?? 0).toFixed(4)}
                      </td>
                      <td className="py-3.5 px-5 font-mono-num text-emerald-700 font-semibold">
                        {((row.metrics_2024?.accuracy ?? 0) * 100).toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono-num text-xs font-semibold">
                          {((row.threshold ?? 0) * 100).toFixed(0)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Final Clean CTA Band */}
          <div className="mm-hero-surface border border-[#E4E9F1] rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {lang === 'en' ? 'Ready to explore your block’s forecast?' : 'क्या आप अपने ब्लॉक का पूर्वानुमान देखना चाहते हैं?'}
              </h3>
              <p className="text-sm text-slate-600">
                {lang === 'en'
                  ? 'Sign in with demo OTP verification to inspect live weather, 10-year ERA5 history, crop advisories, SHAP explanations, and the national block map.'
                  : 'लाइव मौसम, 10-वर्षीय ऐतिहासिक डेटा, फसल सलाह, SHAP विश्लेषण और नक्शा देखने के लिए लॉगिन करें।'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={user ? '/dashboard' : '/login'}
                className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-sm flex items-center gap-2 transition"
              >
                <span>{user ? (lang === 'en' ? 'Open Dashboard' : 'डैशबोर्ड खोलें') : (lang === 'en' ? 'Login & Explore' : 'लॉगिन करें')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
