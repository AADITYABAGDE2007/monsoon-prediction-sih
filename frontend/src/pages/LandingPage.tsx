import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { fetchDashboard, fetchModelInfo } from '../services/api';
import {
  CloudRain,
  Sprout,
  BarChart3,
  ArrowRight,
  MapPin,
  CheckCircle2,
  XCircle,
  Globe,
  Thermometer,
  Droplets,
  Wind,
  LogIn,
  UserPlus,
  Cpu,
  Activity,
} from 'lucide-react';
import Footer from '../components/layout/Footer';

export default function LandingPage() {
  const { lang, setLang, user, isResearcher } = useApp();
  const [preview, setPreview] = useState<any>(null);
  const [modelMeta, setModelMeta] = useState<any>(null);
  const [previewError, setPreviewError] = useState(false);

  const toggleLanguage = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    fetchDashboard('1')
      .then((res) => setPreview(res))
      .catch(() => setPreviewError(true));
    fetchModelInfo().then(setModelMeta).catch(() => null);
  }, []);

  const registryRows = modelMeta?.registry_models || [
    { key: 'onset_7d', label: 'Onset 7-Day', threshold: 0.21, metrics_2024: { roc_auc: 0.9146, brier_score: 0.0343, accuracy: 0.949 } },
    { key: 'onset_14d', label: 'Onset 14-Day', threshold: 0.25, metrics_2024: { roc_auc: 0.9004, brier_score: 0.0602, accuracy: 0.897 } },
    { key: 'break_7d', label: 'Break 7-Day', threshold: 0.05, metrics_2024: { roc_auc: 0.8876, brier_score: 0.0082, accuracy: 0.951 } },
    { key: 'break_14d', label: 'Break 14-Day', threshold: 0.12, metrics_2024: { roc_auc: 0.8723, brier_score: 0.0182, accuracy: 0.954 } },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9F6] text-[#14241D]">
      {/* Minimal Header */}
      <header className="mm-glass border-b border-[#E1E8E2] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#174B37] p-2 rounded-xl">
              <CloudRain className="h-5 w-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-[#14241D] block">
                Monsoon Mitra
              </span>
              <span className="text-[10px] font-bold text-[#174B37] uppercase tracking-wider hidden sm:block">
                SIH26086 • Hyperlocal Climate AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a href="#experiences" className="hidden md:inline text-xs font-semibold text-[#3B4F45] hover:text-[#174B37]">
              {lang === 'en' ? 'Experiences' : 'सुविधाएँ'}
            </a>
            <a href="#how-it-works" className="hidden md:inline text-xs font-semibold text-[#3B4F45] hover:text-[#174B37]">
              {lang === 'en' ? 'How It Works' : 'कैसे काम करता है'}
            </a>
            <a href="#validation" className="hidden md:inline text-xs font-semibold text-[#3B4F45] hover:text-[#174B37]">
              {lang === 'en' ? 'Validation' : 'सत्यापन'}
            </a>

            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E1E8E2] text-[#14241D] hover:bg-[#EAF4ED] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {user ? (
              <Link
                to={isResearcher ? '/researcher' : '/dashboard'}
                className="mm-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Open Workspace' : 'डैशबोर्ड खोलें'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold text-[#174B37] hover:bg-[#EAF4ED] px-3 py-1.5 rounded-full inline-flex items-center gap-1"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{lang === 'en' ? 'Sign In' : 'लॉगिन'}</span>
                </Link>
                <Link
                  to="/register"
                  className="mm-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{lang === 'en' ? 'Register' : 'पंजीकरण'}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mm-hero-surface border-b border-[#E1E8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF4ED] border border-[#C8DECE] text-[#174B37] text-xs font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#174B37]" />
                {lang === 'en'
                  ? 'Block & Village Scale Monsoon Intelligence'
                  : 'ब्लॉक एवं ग्राम स्तर मानसून पूर्वानुमान प्रणाली'}
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-[#14241D] leading-[1.08]">
                {lang === 'en' ? (
                  <>
                    Precision monsoon <br />
                    intelligence for{' '}
                    <span className="text-[#174B37]">every block</span>{' '}
                    &amp; village.
                  </>
                ) : (
                  <>
                    हर ब्लॉक और गाँव के लिए{' '}
                    <span className="text-[#174B37]">सटीक मानसून</span> जानकारी।
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-[#3B4F45] leading-relaxed max-w-2xl">
                {lang === 'en'
                  ? 'Forecasts issued only at state or district level miss local rainfall swings. Monsoon Mitra unites live atmospheric data, isotonic-calibrated XGBoost models, and clear sowing advisories in one platform for farmers and researchers.'
                  : 'सिर्फ राज्य या ज़िले के मौसम पूर्वानुमान से गाँव स्तर की बारिश का अंदाज़ा नहीं लग पाता। मानसून मित्र लाइव डेटा और कैलिब्रेटेड XGBoost मॉडल से किसानों और शोधकर्ताओं दोनों को सटीक जानकारी देता है।'}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="mm-btn-primary px-7 py-3.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <Sprout className="h-4 w-4" />
                  <span>{lang === 'en' ? 'Open Farmer Experience' : 'किसान डैशबोर्ड शुरू करें'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={user && isResearcher ? '/researcher' : '/login?role=researcher'}
                  className="mm-btn-secondary px-7 py-3.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>{lang === 'en' ? 'Researcher Monitoring' : 'शोधकर्ता कंसोल'}</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#DCE4DD] max-w-lg">
                <div>
                  <div className="text-2xl font-extrabold text-[#14241D] font-mono-num">1,646</div>
                  <div className="text-xs text-[#61746A]">Mapped locations</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#3478B9] font-mono-num">0.915</div>
                  <div className="text-xs text-[#61746A]">Onset-7d ROC-AUC</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#174B37] font-mono-num">34</div>
                  <div className="text-xs text-[#61746A]">Climate features</div>
                </div>
              </div>
            </div>

            {/* Live API Snapshot Card */}
            <div className="lg:col-span-5">
              <div className="mm-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E1E8E2] pb-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-[#EAF4ED] text-[#174B37]">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#14241D] truncate">
                        {preview?.location
                          ? `${preview.location.block}, ${preview.location.district}`
                          : 'Anantapur, Andhra Pradesh'}
                      </div>
                      <div className="text-[11px] text-[#61746A] truncate">
                        {preview?.data_source || (previewError ? 'Upstream unavailable' : 'Syncing live weather...')}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF4ED] text-[#174B37] text-[10px] font-bold uppercase border border-[#C8DECE]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#174B37]" />
                    {preview?.data_availability === 'live' ? 'Live' : 'Status'}
                  </span>
                </div>

                {preview ? (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Thermometer className="h-3 w-3 text-[#E5A33D]" /> Temp
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.live_weather?.current?.temperature_c ?? '--'}°C
                        </div>
                      </div>
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Droplets className="h-3 w-3 text-[#3478B9]" /> RH
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.live_weather?.current?.humidity_pct ?? '--'}%
                        </div>
                      </div>
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Wind className="h-3 w-3 text-[#174B37]" /> 7d Rain
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.kpis?.rain_7d_mm ?? 0} mm
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3.5 rounded-xl bg-[#EBF3FA] border border-[#C5DCEF]">
                        <div className="text-[10px] font-bold uppercase text-[#245A8E]">Onset 7d (Calibrated)</div>
                        <div className="text-2xl font-extrabold text-[#1D466E] font-mono-num">
                          {preview.data_availability === 'live' ? `${preview.kpis?.onset_probability}%` : 'N/A'}
                        </div>
                        <div className="text-[11px] text-[#3478B9]">Threshold 21%</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FDF4E3] border border-[#F0D4A0]">
                        <div className="text-[10px] font-bold uppercase text-[#8F5D10]">Break 7d (Calibrated)</div>
                        <div className="text-2xl font-extrabold text-[#70480B] font-mono-num">
                          {preview.data_availability === 'live' ? `${preview.kpis?.break_probability}%` : 'N/A'}
                        </div>
                        <div className="text-[11px] text-[#9E6710]">Threshold 5%</div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] space-y-1">
                      <div className="text-xs font-bold text-[#14241D]">
                        {lang === 'en' ? preview.monsoon_status?.headline_en : preview.monsoon_status?.headline_hi}
                      </div>
                      <p className="text-xs text-[#61746A] leading-relaxed">{preview.monsoon_status?.description}</p>
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center text-xs text-[#61746A]">
                    {previewError
                      ? 'Backend service is waking up. Please sign in or refresh shortly.'
                      : 'Fetching live atmospheric reading from backend...'}
                  </div>
                )}

                <div className="text-[11px] text-[#61746A] flex items-center justify-between pt-2 border-t border-[#E1E8E2]">
                  <span>Zero fabricated forecasts</span>
                  <Link to="/login" className="font-bold text-[#174B37] hover:underline">
                    Select your block →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Experiences Section */}
      <section id="experiences" className="py-16 bg-white border-b border-[#E1E8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#174B37]">
              {lang === 'en' ? 'One Platform, Two Experiences' : 'एक प्लेटफ़ॉर्म, दो अनुभव'}
            </span>
            <h2 className="text-3xl font-extrabold text-[#14241D]">
              {lang === 'en' ? 'Built for Both Farmers and Climate Analysts' : 'किसानों और शोधकर्ताओं दोनों के लिए डिज़ाइन किया गया'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#C8DECE] bg-[#EAF4ED]/60 p-7 space-y-4">
              <div className="inline-flex p-2.5 rounded-xl bg-[#174B37] text-white">
                <Sprout className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-extrabold text-[#14241D]">
                {lang === 'en' ? 'Farmer Experience' : 'किसान अनुभव'}
              </h3>
              <p className="text-sm text-[#3B4F45] leading-relaxed">
                {lang === 'en'
                  ? 'Clear, bilingual (English & Hindi) guidance translating forecasts into simple sowing, irrigation, and dry-spell actions.'
                  : 'सरल हिंदी और अंग्रेजी में बुवाई, सिंचाई और सूखे दौर से बचाव के स्पष्ट निर्णय।'}
              </p>
              <ul className="space-y-2 text-xs text-[#14241D]">
                {[
                  'Onset outlook across 4-day, 7-day, and 14-day windows',
                  'Daily & weekly rainfall forecast vs historical baseline',
                  'Dry-spell duration & break probability alerts',
                  '6×6 crop-stage advisory with Hindi Voice TTS & WhatsApp share',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#174B37] flex-shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#C5DCEF] bg-[#EBF3FA]/55 p-7 space-y-4">
              <div className="inline-flex p-2.5 rounded-xl bg-[#3478B9] text-white">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-extrabold text-[#14241D]">
                {lang === 'en' ? 'Researcher & Monitoring Console' : 'शोधकर्ता एवं निगरानी कंसोल'}
              </h3>
              <p className="text-sm text-[#3B4F45] leading-relaxed">
                {lang === 'en'
                  ? 'Role-protected analytical workspace sharing the same backend and frozen models for spatial diagnostics, evaluation, and audit transparency.'
                  : 'ब्लॉक-स्तरीय स्थानिक विश्लेषण, मॉडल मूल्यांकन, अनिश्चितता और डेटा गुणवत्ता ऑडिट के लिए सुरक्षित कंसोल।'}
              </p>
              <ul className="space-y-2 text-xs text-[#14241D]">
                {[
                  'Spatial risk distribution across 1,631 matched blocks & snapshot dates',
                  '2024 hold-out metrics (ROC-AUC, PR-AUC, Brier, Precision, Recall)',
                  'Global & live local SHAP TreeExplainer attribution',
                  'Honest calibration-domain warnings & dataset ID-alignment audit',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#3478B9] flex-shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & How It Works */}
      <section id="how-it-works" className="py-16 bg-[#F7F9F6] border-b border-[#E1E8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-[#9E6710]">
                Problem Statement
              </span>
              <h2 className="text-3xl font-extrabold text-[#14241D]">
                Why district-level forecasts fall short.
              </h2>
              <p className="text-sm text-[#3B4F45] leading-relaxed">
                Two blocks in the same district often experience very different rainfall onset and dry spells.
                Without localized probability and agronomic guidance, farmers risk premature sowing or unnecessary irrigation.
              </p>
              <div className="space-y-2 pt-2 text-xs text-[#3B4F45]">
                <div className="flex items-start gap-2">
                  <XCircle className="h-4 w-4 text-[#B42318] mt-0.5 flex-shrink-0" />
                  <span>Generic apps show only city temperature with no onset/break model.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#174B37] mt-0.5 flex-shrink-0" />
                  <span>Monsoon Mitra combines hyperlocal coordinates, calibrated ML, and clear uncertainty notes.</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { num: '01', icon: MapPin, title: 'Select Block / Village', desc: 'State → District → Block → Panchayat locks exact latitude & longitude.' },
                { num: '02', icon: Activity, title: 'Ingest Live Weather', desc: 'Open-Meteo (ECMWF/GFS) with MET Norway failover and 10-year ERA5 history.' },
                { num: '03', icon: Cpu, title: 'Calibrated XGBoost + SHAP', desc: 'Runs 4 frozen models on 34 features with isotonic calibration & live attribution.' },
                { num: '04', icon: Sprout, title: 'Farmer & Research Action', desc: 'Simple irrigation/sowing advisories for farmers; spatial diagnostics for analysts.' },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="mm-card rounded-2xl p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-xl bg-[#EAF4ED] text-[#174B37]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-[11px] font-bold font-mono-num text-[#61746A]">STEP {step.num}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#14241D]">{step.title}</h3>
                    <p className="text-xs text-[#61746A] leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Verified 2024 Model Performance */}
      <section id="validation" className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#3478B9]">
              Chronological Validation (2024 Hold-Out Year)
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14241D]">
              Verified Frozen Model Registry
            </h2>
            <p className="text-xs sm:text-sm text-[#61746A]">
              Trained on 2009–2021 · Isotonic calibration fitted on 2022 · Thresholds selected on 2023 · Tested on untouched 2024.
            </p>
          </div>

          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F9F6] border-b border-[#E1E8E2] text-[11px] font-bold uppercase tracking-wider text-[#61746A]">
                    <th className="py-3 px-5">Model</th>
                    <th className="py-3 px-5">ROC-AUC</th>
                    <th className="py-3 px-5">Brier Score</th>
                    <th className="py-3 px-5">Accuracy</th>
                    <th className="py-3 px-5">Decision Threshold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {registryRows.map((row: any) => (
                    <tr key={row.key} className="hover:bg-[#F7F9F6]">
                      <td className="py-3 px-5 font-bold text-[#14241D]">{row.label}</td>
                      <td className="py-3 px-5 font-mono-num font-bold text-[#3478B9]">
                        {(row.metrics_2024?.roc_auc ?? 0).toFixed(3)}
                      </td>
                      <td className="py-3 px-5 font-mono-num text-[#3B4F45]">
                        {(row.metrics_2024?.brier_score ?? 0).toFixed(4)}
                      </td>
                      <td className="py-3 px-5 font-mono-num font-semibold text-[#174B37]">
                        {((row.metrics_2024?.accuracy ?? 0) * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-5 font-mono-num text-xs font-bold text-[#14241D]">
                        {((row.threshold ?? 0) * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
