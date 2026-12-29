import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { fetchDashboard } from '../services/api';
import {
  CloudRain,
  Sprout,
  ArrowRight,
  MapPin,
  Globe,
  Thermometer,
  Droplets,
  Wind,
  LogIn,
  BellRing,
  SunMedium,
  Map,
} from 'lucide-react';
import Footer from '../components/layout/Footer';

export default function LandingPage() {
  const { lang, setLang, user } = useApp();
  const [preview, setPreview] = useState<any>(null);
  const [previewError, setPreviewError] = useState(false);

  const toggleLanguage = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    fetchDashboard('1')
      .then((res) => setPreview(res))
      .catch(() => setPreviewError(true));
  }, []);

  const features = [
    {
      icon: CloudRain,
      title: lang === 'en' ? 'Monsoon Onset & Rain' : 'मानसून आगमन व बारिश',
      desc:
        lang === 'en'
          ? 'Know when rain is likely to begin and how much is expected over the next 7 to 14 days.'
          : 'जानें कि बारिश कब शुरू होने की संभावना है और अगले 7 से 14 दिनों में कितनी वर्षा होगी।',
    },
    {
      icon: SunMedium,
      title: lang === 'en' ? 'Dry-Spell Tracking' : 'सूखे दौर की जानकारी',
      desc:
        lang === 'en'
          ? 'Spot dry breaks early so you can plan irrigation and protect standing crops.'
          : 'बीच के सूखे दिनों को पहले पहचानें ताकि सिंचाई की योजना समय पर बना सकें।',
    },
    {
      icon: Sprout,
      title: lang === 'en' ? 'Crop-Stage Advice' : 'फसल के अनुसार सलाह',
      desc:
        lang === 'en'
          ? 'Clear do’s and don’ts for your crop and growth stage, with Hindi voice readout.'
          : 'अपनी फसल और अवस्था के अनुसार आसान हिंदी व अंग्रेजी सलाह, आवाज़ के साथ।',
    },
    {
      icon: Map,
      title: lang === 'en' ? 'Local Weather Map' : 'स्थानीय मौसम नक्शा',
      desc:
        lang === 'en'
          ? 'Compare rainfall and dry-spell conditions across blocks and districts nearby.'
          : 'अपने आस-पास के ब्लॉकों और ज़िलों के बारिश व सूखा हालात नक्शे पर देखें।',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9F6] text-[#14241D]">
      {/* Single Clean Header */}
      <header className="mm-glass border-b border-[#E1E8E2] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="bg-[#174B37] p-2 rounded-xl">
              <CloudRain className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#14241D]">
              Monsoon Mitra
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E1E8E2] text-[#14241D] hover:bg-[#EAF4ED] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {user ? (
              <Link
                to="/dashboard"
                className="mm-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Open Dashboard' : 'डैशबोर्ड खोलें'}</span>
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
                  <span>{lang === 'en' ? 'Get Started' : 'शुरू करें'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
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
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-[#14241D] leading-[1.08]">
                {lang === 'en' ? (
                  <>
                    Monsoon &amp; weather <br />
                    guidance for{' '}
                    <span className="text-[#174B37]">your block</span>.
                  </>
                ) : (
                  <>
                    आपके ब्लॉक के लिए{' '}
                    <span className="text-[#174B37]">मानसून और मौसम</span> की सही जानकारी।
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-[#3B4F45] leading-relaxed max-w-xl">
                {lang === 'en'
                  ? 'Check local rainfall forecasts, monsoon arrival chances, dry-spell warnings, and clear crop advice in English or Hindi.'
                  : 'अपने क्षेत्र की बारिश, मानसून आगमन, सूखे दौर की चेतावनी और फसल सलाह सरल हिंदी या अंग्रेजी में पाएं।'}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="mm-btn-primary px-7 py-3.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>{lang === 'en' ? 'Check My Block' : 'मेरा ब्लॉक देखें'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="mm-btn-secondary px-7 py-3.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{lang === 'en' ? 'Sign In' : 'लॉगिन करें'}</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Live Weather Preview Card */}
            <div className="lg:col-span-5">
              <div className="mm-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E1E8E2] pb-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-[#EAF4ED] text-[#174B37]">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#14241D] truncate">
                        {preview?.location
                          ? `${preview.location.block}, ${preview.location.district}`
                          : 'Anantapur, Andhra Pradesh'}
                      </div>
                      <div className="text-[11px] text-[#61746A]">
                        {lang === 'en' ? 'Current conditions' : 'वर्तमान मौसम'}
                      </div>
                    </div>
                  </div>
                  {preview?.data_availability === 'live' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF4ED] text-[#174B37] text-[10px] font-bold uppercase border border-[#C8DECE]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#174B37]" />
                      {lang === 'en' ? 'Live' : 'लाइव'}
                    </span>
                  )}
                </div>

                {preview ? (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Thermometer className="h-3 w-3 text-[#E5A33D]" /> {lang === 'en' ? 'Temp' : 'तापमान'}
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.live_weather?.current?.temperature_c ?? '--'}°C
                        </div>
                      </div>
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Droplets className="h-3 w-3 text-[#3478B9]" /> {lang === 'en' ? 'Humidity' : 'नमी'}
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.live_weather?.current?.humidity_pct ?? '--'}%
                        </div>
                      </div>
                      <div className="bg-[#F7F9F6] rounded-xl p-3 border border-[#E1E8E2]">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#61746A] uppercase">
                          <Wind className="h-3 w-3 text-[#174B37]" /> {lang === 'en' ? '7d Rain' : '7 दिन वर्षा'}
                        </div>
                        <div className="text-lg font-extrabold text-[#14241D] font-mono-num mt-0.5">
                          {preview.kpis?.rain_7d_mm ?? 0} mm
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3.5 rounded-xl bg-[#EBF3FA] border border-[#C5DCEF]">
                        <div className="text-[10px] font-bold uppercase text-[#245A8E]">
                          {lang === 'en' ? 'Onset Chance (7d)' : 'आगमन संभावना (7 दिन)'}
                        </div>
                        <div className="text-2xl font-extrabold text-[#1D466E] font-mono-num mt-0.5">
                          {preview.data_availability === 'live' ? `${preview.kpis?.onset_probability}%` : '--'}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FDF4E3] border border-[#F0D4A0]">
                        <div className="text-[10px] font-bold uppercase text-[#8F5D10]">
                          {lang === 'en' ? 'Dry-Spell Risk (7d)' : 'सूखा जोखिम (7 दिन)'}
                        </div>
                        <div className="text-2xl font-extrabold text-[#70480B] font-mono-num mt-0.5">
                          {preview.data_availability === 'live' ? `${preview.kpis?.break_probability}%` : '--'}
                        </div>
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
                      ? lang === 'en'
                        ? 'Live weather is loading slowly. Sign in to view your location.'
                        : 'मौसम डेटा अभी लोड नहीं हो सका। कृपया थोड़ी देर बाद प्रयास करें।'
                      : lang === 'en'
                      ? 'Loading current weather...'
                      : 'वर्तमान मौसम लोड हो रहा है...'}
                  </div>
                )}

                <div className="pt-2 border-t border-[#E1E8E2] text-right">
                  <Link
                    to={user ? '/location' : '/register'}
                    className="text-xs font-bold text-[#174B37] hover:underline"
                  >
                    {lang === 'en' ? 'Select your village or block →' : 'अपना गाँव या ब्लॉक चुनें →'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="py-16 bg-white flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="mm-card rounded-2xl p-6 space-y-3">
                  <div className="inline-flex p-2.5 rounded-xl bg-[#EAF4ED] text-[#174B37]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-extrabold text-[#14241D]">{item.title}</h2>
                  <p className="text-xs sm:text-sm text-[#61746A] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#EAF4ED] border border-[#C8DECE] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#174B37] text-white flex-shrink-0">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#14241D]">
                  {lang === 'en' ? 'Timely weather & dry-spell alerts' : 'समय पर मौसम और सूखा चेतावनियाँ'}
                </h3>
                <p className="text-xs sm:text-sm text-[#3B4F45] mt-0.5">
                  {lang === 'en'
                    ? 'Set your block once and check rain, heat, frost, and crop advisories anytime.'
                    : 'एक बार अपना ब्लॉक चुनें और कभी भी बारिश, गर्मी, पाले और फसल की सलाह देखें।'}
                </p>
              </div>
            </div>
            <Link
              to={user ? '/alerts' : '/register'}
              className="mm-btn-primary px-6 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span>{lang === 'en' ? 'Set Up Alerts' : 'चेतावनी चालू करें'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
