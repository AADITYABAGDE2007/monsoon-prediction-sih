import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { CloudRain, Mail, Phone } from 'lucide-react';

export default function Footer() {
  const { lang } = useApp();

  return (
    <footer className="bg-white border-t border-[#E1E8E2] text-[#61746A] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#174B37] p-2 rounded-xl">
              <CloudRain className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#14241D]">Monsoon Mitra</div>
              <div className="text-xs text-[#61746A]">
                {lang === 'en'
                  ? 'Local rainfall outlook, dry-spell alerts & crop advice'
                  : 'आपके क्षेत्र का वर्षा पूर्वानुमान, सूखा चेतावनी और फसल सलाह'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
            <Link to="/forecast" className="hover:text-[#174B37]">
              {lang === 'en' ? 'Forecast' : 'पूर्वानुमान'}
            </Link>
            <Link to="/advisory" className="hover:text-[#174B37]">
              {lang === 'en' ? 'Crop Advisory' : 'कृषि सलाह'}
            </Link>
            <Link to="/alerts" className="hover:text-[#174B37]">
              {lang === 'en' ? 'Alerts' : 'चेतावनियाँ'}
            </Link>
            <a href="tel:+917722912906" className="inline-flex items-center gap-1 hover:text-[#174B37] font-mono-num">
              <Phone className="h-3.5 w-3.5 text-[#174B37]" />
              <span>+91 7722912906</span>
            </a>
            <a href="mailto:team@monsoonmitra.in" className="inline-flex items-center gap-1 hover:text-[#174B37]">
              <Mail className="h-3.5 w-3.5 text-[#3478B9]" />
              <span>team@monsoonmitra.in</span>
            </a>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E1E8E2] text-[11px] text-[#61746A]">
          {lang === 'en'
            ? '© Monsoon Mitra. For critical farm decisions, always confirm with your local Krishi Vigyan Kendra (KVK) or IMD bulletin.'
            : '© मानसून मित्र। महत्वपूर्ण कृषि निर्णयों के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या मौसम बुलेटिन की भी पुष्टि करें।'}
        </div>
      </div>
    </footer>
  );
}
