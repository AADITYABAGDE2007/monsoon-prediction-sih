import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  MapPin,
  CloudSun,
  CalendarDays,
  SunMedium,
  Sprout,
  BellRing,
  Map,
  History,
  Activity,
  Cpu,
  BookOpen,
  Settings,
  BarChart3,
  Database,
} from 'lucide-react';

export default function AppSidebar() {
  const { lang, isResearcher } = useApp();

  const sections = [
    {
      heading: lang === 'en' ? 'Farmer Workspace' : 'किसान कार्यक्षेत्र',
      visible: true,
      items: [
        { to: '/dashboard', icon: LayoutDashboard, en: 'Home Dashboard', hi: 'मुख्य डैशबोर्ड' },
        { to: '/location', icon: MapPin, en: 'Location', hi: 'स्थान चयन' },
        { to: '/onset', icon: CloudSun, en: 'Monsoon Onset', hi: 'मानसून आगमन' },
        { to: '/forecast', icon: CalendarDays, en: 'Rainfall Forecast', hi: 'वर्षा पूर्वानुमान' },
        { to: '/break', icon: SunMedium, en: 'Monsoon Break', hi: 'सूखा / ब्रेक' },
        { to: '/advisory', icon: Sprout, en: 'Farming Advisory', hi: 'कृषि सलाह' },
        { to: '/alerts', icon: BellRing, en: 'Alerts', hi: 'चेतावनियाँ' },
        { to: '/map', icon: Map, en: 'Hyperlocal Map', hi: 'मानसून नक्शा' },
      ],
    },
    {
      heading: lang === 'en' ? 'Researcher Console' : 'शोध एवं निगरानी',
      visible: isResearcher,
      items: [
        { to: '/researcher', icon: BarChart3, en: 'Research Overview', hi: 'शोध अवलोकन' },
        { to: '/researcher/models', icon: Cpu, en: 'Model Performance', hi: 'मॉडल प्रदर्शन' },
        { to: '/researcher/data-quality', icon: Database, en: 'Data Quality', hi: 'डेटा गुणवत्ता' },
        { to: '/explainability', icon: BookOpen, en: 'SHAP Attribution', hi: 'SHAP विश्लेषण' },
      ],
    },
    {
      heading: lang === 'en' ? 'Climate Archive & System' : 'जलवायु संग्रह व सिस्टम',
      visible: true,
      items: [
        { to: '/history', icon: History, en: 'Historical Comparison', hi: 'ऐतिहासिक तुलना' },
        { to: '/climate-signals', icon: Activity, en: 'Climate Signals', hi: 'जलवायु संकेत' },
        { to: '/methodology', icon: BookOpen, en: 'Methodology', hi: 'मॉडल प्रणाली' },
        { to: '/settings', icon: Settings, en: 'Settings', hi: 'सेटिंग्स' },
      ],
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E1E8E2] flex-shrink-0 hidden md:flex flex-col justify-between sticky top-16 h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-5 overflow-y-auto">
        {sections
          .filter((s) => s.visible)
          .map((section) => (
            <div key={section.heading} className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#61746A] px-3 pb-1">
                {section.heading}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/researcher'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all border ${
                        isActive
                          ? 'bg-[#EAF4ED] text-[#174B37] border-[#C8DECE] font-semibold'
                          : 'text-[#3B4F45] border-transparent hover:bg-[#F7F9F6] hover:text-[#14241D]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span>{lang === 'en' ? item.en : item.hi}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
      </div>

      <div className="p-4 border-t border-[#E1E8E2] bg-[#F7F9F6]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#174B37]" />
          <div className="text-xs font-bold text-[#14241D]">Monsoon Mitra • SIH26086</div>
        </div>
        <div className="text-[11px] text-[#61746A] mt-0.5">
          XGBoost v1.0 • Calibrated &amp; Monitored
        </div>
      </div>
    </aside>
  );
}
