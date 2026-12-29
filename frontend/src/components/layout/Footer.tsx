import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { CloudRain, Mail, Phone, MapPin, Globe } from 'lucide-react';

export default function Footer() {
  const { lang, setLang } = useApp();

  return (
    <footer className="bg-[#174B37] text-white mt-auto border-t border-[#103526]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="bg-white/15 border border-white/25 p-2">
                <CloudRain className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-tight text-white">Monsoon Mitra</div>
                <div className="text-[11px] text-[#CBE4D5]">
                  {lang === 'en' ? 'Local Monsoon & Crop Guidance' : 'स्थानीय मानसून और फसल सलाह'}
                </div>
              </div>
            </Link>
            <p className="text-xs sm:text-sm text-[#D7EAE0] leading-relaxed max-w-sm">
              {lang === 'en'
                ? 'Block-level rainfall forecasts, monsoon arrival updates, dry-spell alerts, and practical crop advice in English and Hindi.'
                : 'ब्लॉक स्तर का वर्षा पूर्वानुमान, मानसून आगमन, सूखा चेतावनियाँ और सरल हिंदी व अंग्रेजी में फसल सलाह।'}
            </p>
            <div className="space-y-2 text-xs text-[#E4F2EA] pt-1">
              <a href="tel:+917722912906" className="flex items-center gap-2 hover:text-white transition-colors font-mono-num">
                <Phone className="h-3.5 w-3.5 text-[#9EE0BE]" />
                <span>+91 7722912906</span>
              </a>
              <a href="mailto:team@monsoonmitra.in" className="flex items-center gap-2 hover:text-white transition-colors">
                <Mail className="h-3.5 w-3.5 text-[#9EE0BE]" />
                <span>team@monsoonmitra.in</span>
              </a>
              <div className="flex items-center gap-2 text-[#CBE4D5]">
                <MapPin className="h-3.5 w-3.5 text-[#9EE0BE]" />
                <span>{lang === 'en' ? 'India' : 'भारत'}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {lang === 'en' ? 'Quick Links' : 'त्वरित लिंक'}
            </h4>
            <ul className="space-y-2 text-xs text-[#D7EAE0]">
              <li><Link to="/" className="hover:text-white hover:underline">{lang === 'en' ? 'Home' : 'होम'}</Link></li>
              <li><Link to="/dashboard" className="hover:text-white hover:underline">{lang === 'en' ? 'Overview' : 'मुख्य डैशबोर्ड'}</Link></li>
              <li><Link to="/onset" className="hover:text-white hover:underline">{lang === 'en' ? 'Monsoon Onset' : 'मानसून आगमन'}</Link></li>
              <li><Link to="/forecast" className="hover:text-white hover:underline">{lang === 'en' ? 'Rainfall Forecast' : 'वर्षा पूर्वानुमान'}</Link></li>
              <li><Link to="/break" className="hover:text-white hover:underline">{lang === 'en' ? 'Dry Spells' : 'सूखा दौर'}</Link></li>
            </ul>
          </div>

          {/* Features */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {lang === 'en' ? 'Services' : 'सुविधाएँ'}
            </h4>
            <ul className="space-y-2 text-xs text-[#D7EAE0]">
              <li><Link to="/advisory" className="hover:text-white hover:underline">{lang === 'en' ? 'Crop Advisory' : 'कृषि सलाह'}</Link></li>
              <li><Link to="/alerts" className="hover:text-white hover:underline">{lang === 'en' ? 'Weather Alerts' : 'मौसम चेतावनियाँ'}</Link></li>
              <li><Link to="/map" className="hover:text-white hover:underline">{lang === 'en' ? 'Weather Map' : 'मौसम नक्शा'}</Link></li>
              <li><Link to="/history" className="hover:text-white hover:underline">{lang === 'en' ? 'Past Seasons' : 'पिछले साल'}</Link></li>
              <li><Link to="/location" className="hover:text-white hover:underline">{lang === 'en' ? 'Change Location' : 'स्थान बदलें'}</Link></li>
            </ul>
          </div>

          {/* Support & Language */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {lang === 'en' ? 'Account & Advisory' : 'खाता व मार्गदर्शन'}
            </h4>
            <ul className="space-y-2 text-xs text-[#D7EAE0]">
              <li><Link to="/settings" className="hover:text-white hover:underline">{lang === 'en' ? 'Settings & Preferences' : 'सेटिंग्स एवं प्राथमिकताएँ'}</Link></li>
              <li><Link to="/login" className="hover:text-white hover:underline">{lang === 'en' ? 'Sign In' : 'लॉगिन'}</Link></li>
              <li><Link to="/register" className="hover:text-white hover:underline">{lang === 'en' ? 'Create Account' : 'नया खाता बनाएं'}</Link></li>
            </ul>
            <p className="text-[11px] text-[#CBE4D5] leading-relaxed pt-2 border-t border-white/15">
              {lang === 'en'
                ? 'For critical sowing or irrigation decisions, please also confirm with your local Krishi Vigyan Kendra (KVK) or IMD weather bulletin.'
                : 'महत्वपूर्ण बुवाई या सिंचाई निर्णयों के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या मौसम बुलेटिन की भी पुष्टि करें।'}
            </p>
            <button
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              className="mm-btn-footer inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer mt-1"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'हिंदी में देखें' : 'View in English'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 pt-5 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#CBE4D5]">
          <span>© 2026 Monsoon Mitra. {lang === 'en' ? 'All rights reserved.' : 'सर्वाधिकार सुरक्षित।'}</span>
          <div className="flex items-center gap-5">
            <Link to="/settings" className="hover:text-white transition-colors">
              {lang === 'en' ? 'Preferences' : 'प्राथमिकताएँ'}
            </Link>
            <a href="mailto:team@monsoonmitra.in" className="hover:text-white transition-colors">
              {lang === 'en' ? 'Contact' : 'संपर्क'}
            </a>
            <a href="tel:+917722912906" className="hover:text-white transition-colors">
              {lang === 'en' ? 'Help' : 'सहायता'}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
