import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { CloudRain, ExternalLink, Mail, Phone } from 'lucide-react';

export default function Footer() {
  const { lang } = useApp();

  return (
    <footer className="bg-white border-t border-[#E1E8E2] text-[#61746A] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="bg-[#174B37] p-2 rounded-xl">
                <CloudRain className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="text-base font-extrabold text-[#14241D]">Monsoon Mitra</div>
                <div className="text-[10px] font-bold text-[#174B37] uppercase tracking-wider">
                  SIH26086 • Hyperlocal Monsoon Intelligence
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed max-w-sm">
              {lang === 'en'
                ? 'Block-scale monsoon onset, break risk, rainfall forecasting, and agronomic decision support powered by isotonic-calibrated XGBoost models and live atmospheric feeds.'
                : 'कैलिब्रेटेड XGBoost मॉडल और लाइव मौसम डेटा पर आधारित ब्लॉक-स्तरीय मानसून आगमन, सूखा जोखिम एवं कृषि सलाह मंच।'}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs">
            <div className="font-extrabold text-[#14241D] uppercase tracking-wider text-[11px]">
              {lang === 'en' ? 'Platform' : 'प्लेटफ़ॉर्म'}
            </div>
            <ul className="space-y-1.5">
              <li><Link to="/dashboard" className="hover:text-[#174B37]">Farmer Dashboard</Link></li>
              <li><Link to="/onset" className="hover:text-[#174B37]">Monsoon Onset Outlook</Link></li>
              <li><Link to="/break" className="hover:text-[#174B37]">Monsoon Break Analysis</Link></li>
              <li><Link to="/map" className="hover:text-[#174B37]">Hyperlocal Risk Map</Link></li>
              <li><Link to="/methodology" className="hover:text-[#174B37]">Scientific Methodology</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-extrabold text-[#14241D] uppercase tracking-wider text-[11px]">
              {lang === 'en' ? 'Data Sources' : 'डेटा स्रोत'}
            </div>
            <ul className="space-y-1.5">
              {[
                { name: 'Open-Meteo', url: 'https://open-meteo.com' },
                { name: 'MET Norway', url: 'https://api.met.no' },
                { name: 'ERA5 / ECMWF', url: 'https://www.ecmwf.int' },
                { name: 'IMD Mausam', url: 'https://mausam.imd.gov.in' },
              ].map((s) => (
                <li key={s.name}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#174B37]"
                  >
                    <span>{s.name}</span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-extrabold text-[#14241D] uppercase tracking-wider text-[11px]">
              {lang === 'en' ? 'Contact' : 'संपर्क'}
            </div>
            <div className="space-y-2">
              <a href="tel:+917722912906" className="flex items-center gap-1.5 hover:text-[#174B37] font-mono-num">
                <Phone className="h-3.5 w-3.5 text-[#174B37]" />
                <span>+91 7722912906</span>
              </a>
              <a href="mailto:team@monsoonmitra.in" className="flex items-center gap-1.5 hover:text-[#174B37]">
                <Mail className="h-3.5 w-3.5 text-[#3478B9]" />
                <span>team@monsoonmitra.in</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[#E1E8E2] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
          <span>Monsoon Mitra • SIH26086 • Research prototype — verify critical advisories with local KVK / IMD.</span>
          <span className="font-mono-num text-[#3B4F45]">FastAPI · React 19 · XGBoost · SHAP</span>
        </div>
      </div>
    </footer>
  );
}
