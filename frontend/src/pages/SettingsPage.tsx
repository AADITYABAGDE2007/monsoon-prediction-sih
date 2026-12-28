import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  fetchGatewayStatus,
  fetchReady,
  fetchAlertPreferences,
  updateAlertPreferences,
} from '../services/api';
import { PageHeader, StatusBadge } from '../components/ui/Primitives';
import { Settings, CheckCircle2 } from 'lucide-react';

export default function SettingsPage() {
  const { lang, setLang, user } = useApp();
  const [gateway, setGateway] = useState<any>(null);
  const [ready, setReady] = useState<any>(null);
  const [prefs, setPrefs] = useState<any>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchGatewayStatus().then(setGateway).catch(() => null);
    fetchReady().then(setReady).catch(() => null);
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
      setSavedMsg('Notification preference saved.');
    } catch {
      setSavedMsg('Could not update preferences (sign in required).');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Account & System Preferences"
        title="Platform Settings"
        subtitle="Language, alert preferences, and live service readiness"
        icon={Settings}
      />

      <div className="mm-card rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E1E8E2]">
          <div>
            <h4 className="text-sm font-bold text-[#14241D]">Interface Language</h4>
            <p className="text-xs text-[#61746A]">English &amp; Hindi supported across Farmer and Researcher views</p>
          </div>
          <div className="flex bg-[#F0F4F1] border border-[#E1E8E2] p-1 rounded-xl">
            <button onClick={() => setLang('en')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${lang === 'en' ? 'bg-white text-[#174B37] shadow-2xs' : 'text-[#61746A]'}`}>
              English
            </button>
            <button onClick={() => setLang('hi')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${lang === 'hi' ? 'bg-white text-[#174B37] shadow-2xs' : 'text-[#61746A]'}`}>
              हिंदी
            </button>
          </div>
        </div>

        {/* Notification Preferences */}
        {prefs && (
          <div className="space-y-3 pb-5 border-b border-[#E1E8E2]">
            <h4 className="text-sm font-bold text-[#14241D]">Alert Preferences</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['in_app_enabled', 'In-App Notifications'],
                ['sms_enabled', 'SMS Alerts (requires Twilio)'],
                ['onset_alerts', 'Monsoon Onset Updates'],
                ['heavy_rain_alerts', 'Heavy Rainfall Warnings'],
                ['break_alerts', 'Dry-Spell / Break Alerts'],
                ['thermal_alerts', 'Heatwave & Frost Warnings'],
              ].map(([k, label]) => (
                <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] cursor-pointer">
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
            {savedMsg && (
              <div className="text-xs font-semibold text-[#174B37] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> {savedMsg}
              </div>
            )}
          </div>
        )}

        {/* Service Status */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-[#14241D]">ML Engine &amp; Database Readiness</h4>
              <p className="text-xs text-[#61746A]">
                {ready ? `${ready.feature_count}-feature XGBoost models · DB ${ready.database_connected ? 'connected' : 'degraded'}` : 'Checking...'}
              </p>
            </div>
            <StatusBadge tone={ready?.status === 'ready' ? 'forest' : 'amber'}>
              {ready ? ready.status.toUpperCase() : 'CHECKING'}
            </StatusBadge>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-[#14241D]">Twilio SMS Delivery</h4>
              <p className="text-xs text-[#61746A]">
                {gateway?.twilio_configured
                  ? 'Credentials active on backend.'
                  : 'Optional — configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER on Render.'}
              </p>
            </div>
            <StatusBadge tone={gateway?.twilio_configured ? 'forest' : 'amber'}>
              {gateway ? (gateway.twilio_configured ? 'CONFIGURED' : 'NOT CONFIGURED') : 'CHECKING'}
            </StatusBadge>
          </div>
        </div>
      </div>
    </div>
  );
}
