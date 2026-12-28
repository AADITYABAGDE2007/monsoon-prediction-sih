import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Map,
  CalendarDays,
  Sprout,
  History,
  Activity,
  BellRing,
  BookOpen,
  MapPin,
  Settings,
  Cpu,
} from 'lucide-react';

export default function AppSidebar() {
  const { lang } = useApp();

  const sections = [
    {
      heading_en: 'Farm Workspace',
      heading_hi: 'मुख्य सेवाएँ',
      items: [
        { to: '/dashboard', icon: LayoutDashboard, label_en: 'Dashboard', label_hi: 'डैशबोर्ड' },
        { to: '/location', icon: MapPin, label_en: 'Location Selector', label_hi: 'स्थान चयन' },
        { to: '/forecast', icon: CalendarDays, label_en: 'Forecast Horizon', label_hi: 'पूर्वानुमान' },
        { to: '/advisory', icon: Sprout, label_en: 'Crop Advisory', label_hi: 'फसल कृषि सलाह' },
        { to: '/alerts', icon: BellRing, label_en: 'Alert Center', label_hi: 'चेतावनी केंद्र' },
      ],
    },
    {
      heading_en: 'Climate Intelligence',
      heading_hi: 'जलवायु विश्लेषण',
      items: [
        { to: '/map', icon: Map, label_en: 'Hyperlocal Map', label_hi: 'हाइपरलोकल नक्शा' },
        { to: '/history', icon: History, label_en: 'Historical Analysis', label_hi: 'ऐतिहासिक विश्लेषण' },
        { to: '/climate-signals', icon: Activity, label_en: 'Climate Signals', label_hi: 'जलवायु संकेत' },
        { to: '/explainability', icon: Cpu, label_en: 'SHAP Explainability', label_hi: 'AI कारण विश्लेषण' },
      ],
    },
    {
      heading_en: 'System',
      heading_hi: 'सिस्टम',
      items: [
        { to: '/methodology', icon: BookOpen, label_en: 'AI Methodology', label_hi: 'मॉडल प्रणाली' },
        { to: '/settings', icon: Settings, label_en: 'Settings', label_hi: 'सेटिंग्स' },
      ],
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E4E9F1] flex-shrink-0 hidden md:flex flex-col justify-between sticky top-16 h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-5 overflow-y-auto">
        {sections.map((section) => (
          <div key={section.heading_en} className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-3 pb-1">
              {lang === 'en' ? section.heading_en : section.heading_hi}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all border ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 border-blue-200/80 font-semibold shadow-2xs'
                        : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-[#F6F8FB]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span>{lang === 'en' ? item.label_en : item.label_hi}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-[#E4E9F1] bg-[#FAFBFD]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
          <div className="text-xs font-bold text-slate-800">MonsoonMitra • SIH26086</div>
        </div>
        <div className="text-[11px] text-slate-500 mt-1">
          XGBoost v1.0 • Live Multi-Source Sync
        </div>
      </div>
    </aside>
  );
}
