import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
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
  ShieldCheck,
  Sprout,
  LayoutDashboard,
  Map,
  CalendarDays,
  History,
  Activity,
  BellRing,
  Cpu,
  BookOpen,
  Settings,
  SunMedium,
  CloudSun,
  BarChart3,
  Database,
} from 'lucide-react';

export default function TopNavbar() {
  const { lang, setLang, location, user, logout, isResearcher } = useApp();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const inResearchMode = pathname.startsWith('/researcher');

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

  const farmerItems = [
    { to: '/dashboard', icon: LayoutDashboard, label_en: 'Home Dashboard', label_hi: 'मुख्य डैशबोर्ड' },
    { to: '/location', icon: MapPin, label_en: 'Location', label_hi: 'स्थान चयन' },
    { to: '/onset', icon: CloudSun, label_en: 'Monsoon Onset', label_hi: 'मानसून आगमन' },
    { to: '/forecast', icon: CalendarDays, label_en: 'Rainfall Forecast', label_hi: 'वर्षा पूर्वानुमान' },
    { to: '/break', icon: SunMedium, label_en: 'Monsoon Break', label_hi: 'सूखा / ब्रेक' },
    { to: '/advisory', icon: Sprout, label_en: 'Farming Advisory', label_hi: 'कृषि सलाह' },
    { to: '/alerts', icon: BellRing, label_en: 'Alerts', label_hi: 'चेतावनियाँ' },
    { to: '/map', icon: Map, label_en: 'Hyperlocal Map', label_hi: 'मानसून नक्शा' },
    { to: '/settings', icon: Settings, label_en: 'Settings', label_hi: 'सेटिंग्स' },
  ];

  const researcherItems = [
    { to: '/researcher', icon: BarChart3, label_en: 'Research Overview', label_hi: 'शोध अवलोकन' },
    { to: '/map', icon: Map, label_en: 'Spatial Intelligence', label_hi: 'भू-स्थानिक नक्शा' },
    { to: '/history', icon: History, label_en: 'Historical Comparison', label_hi: 'ऐतिहासिक तुलना' },
    { to: '/climate-signals', icon: Activity, label_en: 'Climate Signals', label_hi: 'जलवायु संकेत' },
    { to: '/researcher/models', icon: Cpu, label_en: 'Model Performance', label_hi: 'मॉडल प्रदर्शन' },
    { to: '/explainability', icon: BookOpen, label_en: 'SHAP Attribution', label_hi: 'SHAP विश्लेषण' },
    { to: '/researcher/data-quality', icon: Database, label_en: 'Data Coverage & Quality', label_hi: 'डेटा गुणवत्ता' },
  ];

  return (
    <header className="mm-glass sticky top-0 z-50 border-b border-[#E1E8E2]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Brand & Location */}
          <div className="flex items-center gap-3.5 min-w-0">
            <Link
              to={inResearchMode && isResearcher ? '/researcher' : '/dashboard'}
              className="flex items-center gap-2.5 flex-shrink-0"
            >
              <div className="bg-[#174B37] p-2 rounded-xl shadow-xs">
                <CloudRain className="h-5 w-5 text-white" />
              </div>
              <div className="leading-tight">
                <span className="text-base font-extrabold tracking-tight text-[#14241D] block">
                  Monsoon Mitra
                </span>
                <span className="text-[10px] font-semibold text-[#174B37] tracking-wide uppercase hidden sm:block">
                  {inResearchMode ? 'Research Monitoring' : 'Hyperlocal Intelligence'}
                </span>
              </div>
            </Link>

            <Link
              to="/location"
              className="hidden lg:flex items-center gap-1.5 bg-[#EAF4ED] hover:bg-[#dceddf] border border-[#cde0d1] px-3 py-1.5 rounded-full text-xs text-[#174B37] transition-colors max-w-sm truncate"
            >
              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="font-bold truncate">{location.block}</span>
              <span className="text-[#3B4F45] truncate">({location.district})</span>
              <ChevronRight className="h-3 w-3 flex-shrink-0 opacity-70" />
            </Link>
          </div>

          {/* Center: Experience Switcher for Researchers/Admins */}
          {isResearcher && (
            <div className="hidden md:flex items-center bg-[#F0F4F1] border border-[#E1E8E2] p-1 rounded-full text-xs font-bold">
              <Link
                to="/dashboard"
                className={`px-3.5 py-1 rounded-full transition ${
                  !inResearchMode ? 'bg-white text-[#174B37] shadow-2xs' : 'text-[#61746A] hover:text-[#14241D]'
                }`}
              >
                {lang === 'en' ? 'Farmer View' : 'किसान दृश्य'}
              </Link>
              <Link
                to="/researcher"
                className={`px-3.5 py-1 rounded-full transition ${
                  inResearchMode ? 'bg-[#174B37] text-white shadow-2xs' : 'text-[#61746A] hover:text-[#14241D]'
                }`}
              >
                {lang === 'en' ? 'Researcher Console' : 'शोधकर्ता कंसोल'}
              </Link>
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-[#F7F9F6] border border-[#E1E8E2] text-[#14241D] cursor-pointer"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <Link
              to="/alerts"
              className="relative p-2 rounded-full text-[#3B4F45] hover:text-[#174B37] hover:bg-[#EAF4ED] transition-colors"
              title={lang === 'en' ? 'Weather Alerts' : 'मौसम चेतावनियाँ'}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E5A33D] ring-2 ring-white" />
            </Link>

            {user && (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white hover:bg-[#F7F9F6] border border-[#E1E8E2] cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-[#174B37] text-white text-xs font-bold flex items-center justify-center">
                    {(user?.name ? user.name[0] : 'M').toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-[#14241D] max-w-[96px] truncate">
                    {user?.name || 'User'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2.5 w-72 bg-white border border-[#E1E8E2] rounded-2xl shadow-xl shadow-[#174B37]/10 p-4 z-50 space-y-3">
                    <div className="flex items-start justify-between border-b border-[#E1E8E2] pb-3">
                      <div>
                        <div className="font-bold text-sm text-[#14241D]">{user?.name}</div>
                        <div className="text-xs text-[#61746A] font-mono-num">{user?.phone}</div>
                        <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EAF4ED] text-[#174B37] border border-[#cce0d1]">
                          <ShieldCheck className="h-3 w-3" />
                          {user?.role || 'farmer'}
                        </span>
                      </div>
                      <button
                        onClick={() => setProfileOpen(false)}
                        className="text-[#61746A] hover:text-[#14241D] p-1 rounded-lg cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="text-xs space-y-1 bg-[#F7F9F6] p-3 rounded-xl border border-[#E1E8E2]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#61746A]">
                        Selected Block
                      </div>
                      <div className="font-semibold text-[#14241D]">
                        {location.block}, {location.district}
                      </div>
                      <div className="text-[#61746A]">{location.state}</div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <Link
                        to="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-[#3B4F45] hover:bg-[#EAF4ED] hover:text-[#174B37]"
                      >
                        <Settings className="h-4 w-4" />
                        <span>{lang === 'en' ? 'Settings & Preferences' : 'सेटिंग्स एवं प्राथमिकताएँ'}</span>
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#B42318] hover:bg-[#FEF3F2] font-semibold cursor-pointer"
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
              className="md:hidden p-2 rounded-lg text-[#14241D] hover:bg-[#EAF4ED] border border-[#E1E8E2] cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenu && (
        <div className="md:hidden border-t border-[#E1E8E2] bg-white px-4 py-3 shadow-lg max-h-[78vh] overflow-y-auto space-y-3">
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#61746A] px-2">
              {lang === 'en' ? 'Farmer Experience' : 'किसान अनुभव'}
            </div>
            {farmerItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                      isActive ? 'bg-[#EAF4ED] text-[#174B37] font-semibold' : 'text-[#3B4F45] hover:bg-[#F7F9F6]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{lang === 'en' ? item.label_en : item.label_hi}</span>
                </NavLink>
              );
            })}
          </div>

          {isResearcher && (
            <div className="space-y-1 pt-2 border-t border-[#E1E8E2]">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#3478B9] px-2">
                {lang === 'en' ? 'Researcher Console' : 'शोधकर्ता कंसोल'}
              </div>
              {researcherItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenu(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-[#EAF4ED] text-[#174B37] font-semibold' : 'text-[#3B4F45] hover:bg-[#F7F9F6]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{lang === 'en' ? item.label_en : item.label_hi}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
