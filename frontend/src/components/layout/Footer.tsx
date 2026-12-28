import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  CloudRain,
  ExternalLink,
  Mail,
  Phone,
  ShieldCheck,
  Sprout,
  MapPin,
  Radio,
  MessageCircle,
  Cpu,
} from 'lucide-react';

export default function Footer() {
  const { lang } = useApp();

  return (
    <footer className="bg-white text-slate-600 border-t border-[#E4E9F1] mt-auto">
      {/* Subtle Value Strip */}
      <div className="border-b border-slate-100 bg-[#FAFBFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: CloudRain,
                color: 'bg-blue-50 text-blue-700',
                title: lang === 'en' ? '7–14 Day Onset & Break' : '7–14 दिवसीय आगमन व ब्रेक',
                sub: lang === 'en' ? 'Isotonic-calibrated XGBoost' : 'कैलिब्रेटेड XGBoost मॉडल',
              },
              {
                icon: Sprout,
                color: 'bg-emerald-50 text-emerald-700',
                title: lang === 'en' ? '6×6 Crop Advisory' : '6 फसल × 6 अवस्था सलाह',
                sub: lang === 'en' ? 'Hindi voice TTS & WhatsApp' : 'हिंदी आवाज़ व व्हाट्सएप शेयर',
              },
              {
                icon: Cpu,
                color: 'bg-indigo-50 text-indigo-700',
                title: lang === 'en' ? 'Real-Time SHAP AI' : 'पारदर्शी SHAP विश्लेषण',
                sub: lang === 'en' ? '34-feature live attribution' : '34 वायुमंडलीय संकेतों का प्रभाव',
              },
              {
                icon: Radio,
                color: 'bg-amber-50 text-amber-700',
                title: lang === 'en' ? 'Multi-Source Live Feed' : 'लाइव मौसम डेटा सिंक',
                sub: lang === 'en' ? 'Open-Meteo + MET Norway' : 'Open-Meteo + MET Norway',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E4E9F1]"
                >
                  <div className={`p-2.5 rounded-xl ${item.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{item.title}</h4>
                    <p className="text-[11px] text-slate-500">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="bg-gradient-to-br from-blue-700 to-blue-500 p-2.5 rounded-xl shadow-sm">
                <CloudRain className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-lg font-extrabold tracking-tight text-slate-900 block">
                  MonsoonMitra
                </span>
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-widest block">
                  SIH26086 • Climate Decision AI
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              {lang === 'en'
                ? 'Hyperlocal monsoon onset, dry-spell risk, and agronomic decision support system built with calibrated XGBoost models, SHAP explainability, and live meteorological feeds.'
                : 'कैलिब्रेटेड XGBoost मॉडल, SHAP पारदर्शिता और लाइव मौसम डेटा के साथ बना ग्राम व ब्लॉक-स्तरीय मानसून एवं कृषि निर्णय मंच।'}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>SIH26086 Project</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span>1,646 Locations • 36 States/UTs</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              {lang === 'en' ? 'Platform Modules' : 'मुख्य सेवाएँ'}
            </h3>
            <ul className="space-y-2 text-xs">
              {[
                { to: '/dashboard', en: 'Dashboard', hi: 'लाइव मौसम डैशबोर्ड' },
                { to: '/forecast', en: 'Forecast Horizon', hi: 'बहु-अवधि पूर्वानुमान' },
                { to: '/advisory', en: 'Crop Advisory', hi: 'फसल कृषि सलाह' },
                { to: '/map', en: 'Hyperlocal Risk Map', hi: 'हाइपरलोकल नक्शा' },
                { to: '/history', en: 'Historical ERA5 Series', hi: 'ऐतिहासिक विश्लेषण' },
                { to: '/alerts', en: 'Live Alerts Center', hi: 'मौसम चेतावनी केंद्र' },
                { to: '/explainability', en: 'Explainable AI (SHAP)', hi: 'SHAP AI विश्लेषण' },
              ].map((lnk) => (
                <li key={lnk.to}>
                  <Link
                    to={lnk.to}
                    className="text-slate-600 hover:text-blue-700 transition-colors flex items-center justify-between group"
                  >
                    <span>{lang === 'en' ? lnk.en : lnk.hi}</span>
                    <span className="text-slate-300 group-hover:text-blue-600 transition-colors">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              {lang === 'en' ? 'Data Sources' : 'डेटा स्रोत'}
            </h3>
            <ul className="space-y-2 text-xs">
              {[
                { name: 'Open-Meteo API', url: 'https://open-meteo.com' },
                { name: 'MET Norway', url: 'https://api.met.no' },
                { name: 'ERA5 Reanalysis', url: 'https://www.ecmwf.int' },
                { name: 'IMD Mausam', url: 'https://mausam.imd.gov.in' },
                { name: 'ICAR Krishi', url: 'https://icar.org.in' },
              ].map((src) => (
                <li key={src.name}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-600 hover:text-blue-700 transition-colors flex items-center gap-1.5"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              {lang === 'en' ? 'Support & Contact' : 'संपर्क एवं सहायता'}
            </h3>
            <div className="bg-[#F6F8FB] p-4 rounded-2xl border border-[#E4E9F1] space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    {lang === 'en' ? 'Project Helpline' : 'सहायता नंबर'}
                  </span>
                  <a
                    href="tel:+917722912906"
                    className="text-sm font-bold text-slate-900 hover:text-emerald-700 font-mono-num"
                  >
                    +91 7722912906
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://wa.me/917722912906"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] text-center transition flex items-center justify-center gap-1"
                >
                  <MessageCircle className="h-3 w-3" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href="mailto:team@monsoonmitra.in"
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-[#E4E9F1] text-slate-700 font-semibold text-[11px] text-center transition flex items-center justify-center gap-1"
                >
                  <Mail className="h-3 w-3 text-blue-600" />
                  <span>Email</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-slate-100 bg-[#FAFBFD] py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">MonsoonMitra</span>
            <span>•</span>
            <span>SIH26086 • Research Prototype — Verify critical advisories with local KVK/IMD</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
            <span className="bg-white border border-[#E4E9F1] px-2.5 py-0.5 rounded-md text-slate-600">FastAPI</span>
            <span className="bg-white border border-[#E4E9F1] px-2.5 py-0.5 rounded-md text-slate-600">React 19</span>
            <span className="bg-white border border-[#E4E9F1] px-2.5 py-0.5 rounded-md text-slate-600">XGBoost</span>
            <span className="bg-white border border-[#E4E9F1] px-2.5 py-0.5 rounded-md text-slate-600">SHAP</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
