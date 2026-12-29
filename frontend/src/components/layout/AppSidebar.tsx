import React, { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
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
  CloudRain,
  X,
} from 'lucide-react';

interface AppSidebarProps {
  isOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function AppSidebar({ isOpen, mobileOpen, onCloseMobile }: AppSidebarProps) {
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

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const navLinks = (onNavigate?: () => void) => (
    <nav className="p-3 space-y-1 overflow-y-auto flex-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 text-[13px] font-medium border transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#EAF4ED] text-[#174B37] border-[#174B37] font-semibold'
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
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        aria-hidden={!isOpen}
        className={`hidden md:flex flex-col bg-white sticky top-16 h-[calc(100vh-4rem)] flex-shrink-0 overflow-hidden transition-[width,border-color] duration-250 ease-out ${
          isOpen ? 'w-60 border-r border-[#E1E8E2]' : 'w-0 border-r-0 pointer-events-none'
        }`}
      >
        <div className="w-60 flex flex-col h-full">{navLinks()}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-[1100] flex">
          <div
            className="fixed inset-0 bg-[#14241D]/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-white border-r border-[#C8D4CA] shadow-2xl flex flex-col">
            <div className="h-16 px-4 border-b border-[#E1E8E2] flex items-center justify-between flex-shrink-0">
              <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-2.5">
                <div className="bg-[#174B37] p-1.5">
                  <CloudRain className="h-4 w-4 text-white" />
                </div>
                <span className="text-base font-extrabold tracking-tight text-[#14241D]">
                  Monsoon Mitra
                </span>
              </Link>
              <button
                onClick={onCloseMobile}
                className="mm-btn-outline p-2 cursor-pointer"
                aria-label={lang === 'en' ? 'Close sidebar' : 'साइडबार बंद करें'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {navLinks(onCloseMobile)}
          </aside>
        </div>
      )}
    </>
  );
}
