import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  CloudRain,
  MapPin,
  Globe,
  Bell,
  Menu,
  X,
  ChevronRight,
  LogOut,
  Sprout,
  LayoutDashboard,
  Map,
  CalendarDays,
  History,
  BellRing,
  Settings,
  SunMedium,
  CloudSun,
} from 'lucide-react';

export default function TopNavbar() {
  const { lang, setLang, location, user, logout } = useApp();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const toggleLanguage = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setProfileOpen(false);
    setMobileMenu(false);
    logout();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label_en: 'Overview', label_hi: 'मुख्य डैशबोर्ड' },
    { to: '/location', icon: MapPin, label_en: 'My Location', label_hi: 'मेरा स्थान' },
    { to: '/onset', icon: CloudSun, label_en: 'Monsoon Onset', label_hi: 'मानसून आगमन' },
    { to: '/forecast', icon: CalendarDays, label_en: 'Rainfall Forecast', label_hi: 'वर्षा पूर्वानुमान' },
    { to: '/break', icon: SunMedium, label_en: 'Dry Spells', label_hi: 'सूखा / ब्रेक' },
    { to: '/advisory', icon: Sprout, label_en: 'Crop Advisory', label_hi: 'कृषि सलाह' },
    { to: '/alerts', icon: BellRing, label_en: 'Alerts', label_hi: 'चेतावनियाँ' },
    { to: '/map', icon: Map, label_en: 'Weather Map', label_hi: 'मौसम नक्शा' },
    { to: '/history', icon: History, label_en: 'Past Seasons', label_hi: 'पिछले साल' },
    { to: '/settings', icon: Settings, label_en: 'Settings', label_hi: 'सेटिंग्स' },
  ];

  return (
    <header className="mm-glass sticky top-0 z-50 border-b border-[#E1E8E2]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand & Active Location */}
          <div className="flex items-center gap-3.5 min-w-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 flex-shrink-0">
              <div className="bg-[#174B37] p-2">
                <CloudRain className="h-5 w-5 text-white" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-[#14241D]">
                Monsoon Mitra
              </span>
            </Link>

            <Link
              to="/location"
              className="hidden sm:flex items-center gap-1.5 mm-btn-secondary px-3 py-1.5 text-xs max-w-xs truncate"
            >
              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="font-bold truncate">{location.block}</span>
              <span className="truncate hidden md:inline opacity-80">· {location.district}</span>
              <ChevronRight className="h-3 w-3 flex-shrink-0 opacity-75" />
            </Link>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="mm-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold cursor-pointer"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <Link
              to="/alerts"
              className="mm-btn-outline p-2 inline-flex items-center justify-center"
              title={lang === 'en' ? 'Alerts' : 'चेतावनियाँ'}
            >
              <Bell className="h-4 w-4" />
            </Link>

            {user && (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="mm-btn-outline flex items-center gap-2 pl-1.5 pr-3 py-1 cursor-pointer"
                >
                  <div className="w-6 h-6 bg-[#174B37] text-white text-xs font-bold flex items-center justify-center">
                    {(user?.name ? user.name[0] : 'M').toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-bold max-w-[100px] truncate">
                    {user?.name || 'User'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-[#C8D4CA] shadow-xl shadow-[#174B37]/10 p-3.5 z-50 space-y-2.5">
                    <div className="border-b border-[#E1E8E2] pb-2.5 px-1">
                      <div className="font-bold text-sm text-[#14241D] truncate">{user?.name}</div>
                      <div className="text-xs text-[#61746A] font-mono-num">{user?.phone}</div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <Link
                        to="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="mm-btn-wipe flex items-center gap-2 px-3 py-2 font-semibold"
                      >
                        <Settings className="h-4 w-4" />
                        <span>{lang === 'en' ? 'Settings' : 'सेटिंग्स'}</span>
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="mm-btn-danger w-full flex items-center gap-2 px-3 py-2 font-bold cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{lang === 'en' ? 'Log Out' : 'लॉग आउट'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden mm-btn-outline p-2 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenu && (
        <nav className="md:hidden border-t border-[#E1E8E2] bg-white px-4 py-3 shadow-lg max-h-[78vh] overflow-y-auto space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenu(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium border ${
                    isActive
                      ? 'bg-[#EAF4ED] text-[#174B37] border-[#174B37] font-semibold'
                      : 'text-[#3B4F45] border-transparent hover:bg-[#F7F9F6]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{lang === 'en' ? item.label_en : item.label_hi}</span>
              </NavLink>
            );
          })}
        </nav>
      )}
    </header>
  );
}
