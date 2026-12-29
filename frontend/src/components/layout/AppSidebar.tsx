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
  Settings,
} from 'lucide-react';

export default function AppSidebar() {
  const { lang } = useApp();

  const items = [
    { to: '/dashboard', icon: LayoutDashboard, en: 'Overview', hi: 'मुख्य डैशबोर्ड' },
    { to: '/location', icon: MapPin, en: 'My Location', hi: 'मेरा स्थान' },
    { to: '/onset', icon: CloudSun, en: 'Monsoon Onset', hi: 'मानसून आगमन' },
    { to: '/forecast', icon: CalendarDays, en: 'Rainfall Forecast', hi: 'वर्षा पूर्वानुमान' },
    { to: '/break', icon: SunMedium, en: 'Dry Spells', hi: 'सूखा / ब्रेक' },
    { to: '/advisory', icon: Sprout, en: 'Crop Advisory', hi: 'कृषि सलाह' },
    { to: '/alerts', icon: BellRing, en: 'Alerts', hi: 'चेतावनियाँ' },
    { to: '/map', icon: Map, en: 'Weather Map', hi: 'मौसम नक्शा' },
    { to: '/history', icon: History, en: 'Past Seasons', hi: 'पिछले साल' },
    { to: '/settings', icon: Settings, en: 'Settings', hi: 'सेटिंग्स' },
  ];

  return (
    <aside className="w-60 bg-white border-r border-[#E1E8E2] flex-shrink-0 hidden md:flex flex-col sticky top-16 h-[calc(100vh-4rem)]">
      <nav className="p-3.5 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all border ${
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
      </nav>
    </aside>
  );
}
