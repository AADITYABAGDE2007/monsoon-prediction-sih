import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { fetchAlertPreferences, updateAlertPreferences } from '../services/api';
import { detectDeviceLocation } from '../services/geolocation';
import { PageHeader } from '../components/ui/Primitives';
import { Settings, CheckCircle2, MapPin, ChevronRight, LocateFixed, Loader2 } from 'lucide-react';

export default function SettingsPage() {
  const { lang, setLang, user, location, setLocation } = useApp();
  const [prefs, setPrefs] = useState<any>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsMsg, setGpsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleUseGps = async () => {
    setDetectingGps(true);
    setGpsMsg(null);
    try {
      const { location: matched, distanceKm } = await detectDeviceLocation(lang);
      setLocation(matched);
      setGpsMsg({
        type: 'ok',
        text:
          lang === 'en'
            ? `Updated to ${matched.block}, ${matched.district} (~${distanceKm} km away).`
            : `${matched.block}, ${matched.district} पर अपडेट हुआ (~${distanceKm} किमी दूर)।`,
      });
    } catch (err: any) {
      setGpsMsg({
        type: 'err',
        text: err?.message || (lang === 'en' ? 'Could not detect location.' : 'लोकेशन नहीं मिल सकी।'),
      });
    } finally {
      setDetectingGps(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAlertPreferences().then(setPrefs).catch(() => null);
    }
  }, [user]);

  const togglePref = async (key: string) => {
    if (!prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSavedMsg(null);
    try {
      await updateAlertPreferences({ [key]: next[key] });
      setSavedMsg(lang === 'en' ? 'Preference saved.' : 'सेटिंग सेव हो गई।');
    } catch {
      setSavedMsg(lang === 'en' ? 'Could not save right now.' : 'अभी सेव नहीं हो सका।');
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Account' : 'खाता'}
        title={lang === 'en' ? 'Settings' : 'सेटिंग्स'}
        subtitle={lang === 'en' ? 'Language, location, and alert preferences' : 'भाषा, स्थान और चेतावनी प्राथमिकताएँ'}
        icon={Settings}
      />

      <div className="mm-card rounded-2xl p-6 space-y-6">
        {/* Language */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E1E8E2]">
          <div>
            <h4 className="text-sm font-bold text-[#14241D]">
              {lang === 'en' ? 'Language' : 'भाषा'}
            </h4>
            <p className="text-xs text-[#61746A]">
              {lang === 'en' ? 'Choose English or Hindi' : 'अंग्रेजी या हिंदी चुनें'}
            </p>
          </div>
          <div className="flex bg-[#F0F4F1] border border-[#E1E8E2] p-1 gap-1">
            <button
              onClick={() => setLang('en')}
              className={`px-4 py-1.5 text-xs font-bold cursor-pointer ${
                lang === 'en' ? 'mm-btn-primary' : 'mm-btn-outline'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('hi')}
              className={`px-4 py-1.5 text-xs font-bold cursor-pointer ${
                lang === 'hi' ? 'mm-btn-primary' : 'mm-btn-outline'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        {/* Saved Location */}
        <div className="space-y-2.5 pb-5 border-b border-[#E1E8E2]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-[#14241D]">
                {lang === 'en' ? 'My Location' : 'मेरा स्थान'}
              </h4>
              <p className="text-xs text-[#61746A] inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#174B37]" />
                <span>
                  {location.panchayat}, {location.block}, {location.district}, {location.state}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseGps}
                disabled={detectingGps}
                className="mm-btn-primary px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {detectingGps ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                <span>
                  {detectingGps
                    ? lang === 'en' ? 'Detecting...' : 'खोज रहे हैं...'
                    : lang === 'en' ? 'Use GPS' : 'GPS उपयोग करें'}
                </span>
              </button>
              <Link
                to="/location"
                className="mm-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1"
              >
                <span>{lang === 'en' ? 'Change' : 'बदलें'}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          {gpsMsg && (
            <div className={`text-xs font-semibold ${gpsMsg.type === 'ok' ? 'text-[#174B37]' : 'text-[#B42318]'}`}>
              {gpsMsg.text}
            </div>
          )}
        </div>

        {/* Alert Preferences */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-[#14241D]">
            {lang === 'en' ? 'Alert Preferences' : 'चेतावनी प्राथमिकताएँ'}
          </h4>
          {prefs ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['in_app_enabled', lang === 'en' ? 'In-App Alerts' : 'ऐप में चेतावनियाँ'],
                ['sms_enabled', lang === 'en' ? 'SMS Alerts' : 'SMS चेतावनियाँ'],
                ['onset_alerts', lang === 'en' ? 'Monsoon Onset Updates' : 'मानसून आगमन अपडेट'],
                ['heavy_rain_alerts', lang === 'en' ? 'Heavy Rainfall Warnings' : 'भारी वर्षा चेतावनी'],
                ['break_alerts', lang === 'en' ? 'Dry-Spell Warnings' : 'सूखा दौर चेतावनी'],
                ['thermal_alerts', lang === 'en' ? 'Heat & Frost Warnings' : 'लू एवं पाला चेतावनी'],
              ].map(([k, label]) => (
                <label
                  key={k}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] cursor-pointer"
                >
                  <span className="font-semibold text-[#14241D]">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[k])}
                    onChange={() => togglePref(k)}
                    className="h-4 w-4 accent-[#174B37]"
                  />
                </label>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#61746A]">
              {lang === 'en' ? 'Loading your preferences...' : 'प्राथमिकताएँ लोड हो रही हैं...'}
            </p>
          )}

          {savedMsg && (
            <div className="text-xs font-semibold text-[#174B37] flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> {savedMsg}
            </div>
          )}
        </div>
      </div>

      {/* Account Summary */}
      {user && (
        <div className="mm-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#61746A]">
              {lang === 'en' ? 'Signed in as' : 'लॉगिन खाता'}
            </div>
            <div className="text-sm font-extrabold text-[#14241D] mt-0.5">{user.name}</div>
            <div className="text-xs text-[#61746A] font-mono-num">{user.phone}</div>
          </div>
        </div>
      )}
    </div>
  );
}
