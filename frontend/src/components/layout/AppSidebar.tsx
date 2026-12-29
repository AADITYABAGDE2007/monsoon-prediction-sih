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
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

interface AppSidebarProps {
  isOpen: boolean;
  onToggleDesktop: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
}

export default function AppSidebar({
  isOpen,
  onToggleDesktop,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
}: AppSidebarProps) {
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

  const navLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <nav className={`overflow-y-auto flex-1 space-y-1 ${collapsed ? 'p-2' : 'p-3'}`}>
      {items.map((item) => {
        const Icon = item.icon;
        const label = lang === 'en' ? item.en : item.hi;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            aria-label={label}
            className={({ isActive }) =>
              `flex items-center border transition-colors whitespace-nowrap ${
                collapsed
                  ? 'justify-center p-2.5'
                  : 'gap-3 px-3.5 py-2.5 text-[13px] font-medium'
              } ${
                isActive
                  ? 'bg-[#EAF4ED] text-[#174B37] border-[#174B37] font-semibold'
                  : 'text-[#3B4F45] border-transparent hover:bg-[#F7F9F6] hover:text-[#14241D]'
              }`
            }
          >
            <Icon className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop ChatGPT-style collapsible sidebar / slim icon rail */}
      <aside
        className={`hidden md:flex flex-col bg-white border-r border-[#E1E8E2] sticky top-16 h-[calc(100vh-4rem)] flex-shrink-0 overflow-hidden transition-[width] duration-200 ease-out ${
          isOpen ? 'w-60' : 'w-14'
        }`}
      >
        <div
          className={`h-12 border-b border-[#E1E8E2] flex items-center flex-shrink-0 ${
            isOpen ? 'justify-between px-3' : 'justify-center'
          }`}
        >
          {isOpen && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#61746A] whitespace-nowrap">
              {lang === 'en' ? 'Menu' : 'मेनू'}
            </span>
          )}
          <button
            onClick={onToggleDesktop}
            className="mm-btn-outline p-1.5 inline-flex items-center justify-center cursor-pointer flex-shrink-0"
            title={
              isOpen
                ? lang === 'en' ? 'Close sidebar' : 'साइडबार बंद करें'
                : lang === 'en' ? 'Open sidebar' : 'साइडबार खोलें'
            }
            aria-label={isOpen ? 'Close sidebar' : 'Open sidebar'}
            aria-expanded={isOpen}
          >
            {isOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>

        {navLinks(!isOpen)}
      </aside>

      {/* Mobile edge trigger button (keeps navbar completely clean) */}
      {!mobileOpen && (
        <button
          onClick={onOpenMobile}
          className="md:hidden fixed bottom-5 left-4 z-[1050] mm-btn-primary p-3 shadow-lg inline-flex items-center justify-center cursor-pointer"
          aria-label={lang === 'en' ? 'Open menu' : 'मेनू खोलें'}
          title={lang === 'en' ? 'Open menu' : 'मेनू खोलें'}
        >
          <PanelLeftOpen className="h-5 w-5" />
        </button>
      )}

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
                aria-label={lang === 'en' ? 'Close menu' : 'मेनू बंद करें'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {navLinks(false, onCloseMobile)}
          </aside>
        </div>
      )}
    </>
  );
}
