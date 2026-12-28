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
  User,
  LogOut,
  ShieldCheck,
  Phone,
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

  const mobileNavItems = [
    { to: '/dashboard', icon: LayoutDashboard, label_en: 'Dashboard', label_hi: 'डैशबोर्ड' },
    { to: '/location', icon: MapPin, label_en: 'Location Selector', label_hi: 'स्थान चयन' },
    { to: '/map', icon: Map, label_en: 'Hyperlocal Map', label_hi: 'हाइपरलोकल नक्शा' },
    { to: '/forecast', icon: CalendarDays, label_en: 'Forecast Horizon', label_hi: 'पूर्वानुमान' },
    { to: '/advisory', icon: Sprout, label_en: 'Crop Advisory', label_hi: 'फसल कृषि सलाह' },
    { to: '/history', icon: History, label_en: 'Historical Analysis', label_hi: 'ऐतिहासिक विश्लेषण' },
    { to: '/climate-signals', icon: Activity, label_en: 'Climate Signals', label_hi: 'जलवायु संकेत' },
    { to: '/alerts', icon: BellRing, label_en: 'Alert Center', label_hi: 'चेतावनी केंद्र' },
    { to: '/explainability', icon: Cpu, label_en: 'SHAP Explainability', label_hi: 'AI कारण विश्लेषण' },
    { to: '/methodology', icon: BookOpen, label_en: 'AI Methodology', label_hi: 'मॉडल प्रणाली' },
    { to: '/settings', icon: Settings, label_en: 'Settings', label_hi: 'सेटिंग्स' },
  ];

  return (
    <header className="mm-glass sticky top-0 z-50 border-b border-[#E4E9F1]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Active Location */}
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 group flex-shrink-0">
              <div className="bg-gradient-to-br from-blue-700 to-blue-500 p-2 rounded-xl shadow-sm shadow-blue-600/20 group-hover:scale-105 transition-transform">
                <CloudRain className="h-5 w-5 text-white" />
              </div>
              <div className="leading-tight">
                <span className="text-lg font-extrabold tracking-tight text-slate-900 block">
                  MonsoonMitra
                </span>
                <span className="text-[10px] font-semibold text-blue-700 tracking-wide uppercase hidden sm:block">
                  Hyperlocal Climate AI
                </span>
              </div>
            </Link>

            <Link
              to="/location"
              className="hidden lg:flex items-center gap-1.5 bg-[#F0F4F9] hover:bg-blue-50 border border-[#E4E9F1] hover:border-blue-200 px-3 py-1.5 rounded-full text-xs text-slate-600 transition-colors max-w-md truncate"
              title={lang === 'en' ? 'Click to Change Location' : 'स्थान बदलने के लिए क्लिक करें'}
            >
              <MapPin className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
              <span className="font-semibold text-slate-900 truncate">{location.block}</span>
              <span className="text-slate-500 truncate">({location.district}, {location.state})</span>
              <ChevronRight className="h-3 w-3 text-slate-400 flex-shrink-0" />
            </Link>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-slate-50 border border-[#E4E9F1] text-slate-700 transition-colors shadow-xs cursor-pointer"
              title="Change Language"
            >
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <Link
              to="/alerts"
              className="relative p-2 rounded-full text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors"
              title={lang === 'en' ? 'Live Alerts' : 'लाइव चेतावनियाँ'}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            </Link>

            {user ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white hover:bg-slate-50 border border-[#E4E9F1] transition-colors cursor-pointer"
                  title={lang === 'en' ? 'Farmer Profile' : 'किसान प्रोफाइल'}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-700 to-blue-500 text-white text-xs font-bold flex items-center justify-center">
                    {(user?.name ? user.name[0] : 'K').toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 max-w-[100px] truncate">
                    {user?.name || 'Farmer'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 bg-white border border-[#E4E9F1] rounded-2xl shadow-xl shadow-slate-900/10 p-5 z-50">
                    <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-700 to-blue-500 flex items-center justify-center text-white font-extrabold text-base">
                          {(user?.name ? user.name[0] : 'K').toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            {user?.name || (lang === 'en' ? 'Farmer Friend' : 'किसान साथी')}
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                            <Phone className="h-3 w-3 text-blue-600" />
                            <span className="font-mono-num">{user?.phone}</span>
                          </div>
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 mt-1">
                            <ShieldCheck className="h-3 w-3" />
                            <span>{lang === 'en' ? 'Active Kisan Session' : 'सक्रिय किसान सत्र'}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setProfileOpen(false)}
                        className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="py-4 border-b border-slate-100 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        {lang === 'en' ? 'Selected Farm Location' : 'चयनित खेत का स्थान'}
                      </span>
                      <div className="p-3 bg-[#F6F8FB] rounded-xl border border-[#E4E9F1] text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">{lang === 'en' ? 'Panchayat:' : 'पंचायत:'}</span>
                          <span className="font-semibold text-slate-900">{location.panchayat}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">{lang === 'en' ? 'Block / District:' : 'ब्लॉक / ज़िला:'}</span>
                          <span className="font-medium text-slate-700">{location.block}, {location.district}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">{lang === 'en' ? 'Coordinates:' : 'निर्देशांक:'}</span>
                          <span className="font-mono-num text-[11px] text-blue-700">
                            {Number(location.lat).toFixed(2)}°N, {Number(location.lon).toFixed(2)}°E
                          </span>
                        </div>
                      </div>

                      <Link
                        to="/location"
                        onClick={() => setProfileOpen(false)}
                        className="w-full text-center text-xs font-semibold text-blue-700 hover:text-blue-800 py-1 block hover:underline"
                      >
                        {lang === 'en' ? 'Change Farm Location →' : 'खेत का स्थान बदलें →'}
                      </Link>
                    </div>

                    <div className="py-2.5 border-b border-slate-100 space-y-1 text-xs">
                      <Link
                        to="/advisory"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Sprout className="h-4 w-4 text-emerald-600" />
                        <span>{lang === 'en' ? 'My Crop Advisory' : 'मेरी फसल कृषि सलाह'}</span>
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Settings className="h-4 w-4 text-slate-500" />
                        <span>{lang === 'en' ? 'Platform Settings' : 'सेटिंग्स'}</span>
                      </Link>
                    </div>

                    <div className="pt-3.5">
                      <button
                        onClick={handleLogout}
                        className="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{lang === 'en' ? 'Log Out' : 'लॉग आउट करें'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white transition-colors shadow-sm"
              >
                <User className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'Login' : 'लॉगिन'}</span>
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 border border-[#E4E9F1] cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Working Mobile Navigation Drawer */}
      {mobileMenu && (
        <div className="md:hidden border-t border-[#E4E9F1] bg-white px-4 py-3 shadow-lg max-h-[75vh] overflow-y-auto">
          <div className="mb-3 pb-3 border-b border-slate-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-semibold truncate">
              <MapPin className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
              <span className="truncate">{location.block}, {location.district}</span>
            </div>
            <Link
              to="/location"
              onClick={() => setMobileMenu(false)}
              className="text-blue-700 font-bold flex-shrink-0 ml-2"
            >
              {lang === 'en' ? 'Change' : 'बदलें'}
            </Link>
          </div>

          <nav className="grid grid-cols-1 gap-1">
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200/70'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span>{lang === 'en' ? item.label_en : item.label_hi}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
