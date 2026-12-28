import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { fetchGatewayStatus, fetchHealth } from '../services/api';
import { Settings } from 'lucide-react';

export default function SettingsPage() {
  const { lang, setLang } = useApp();
  const [gateway, setGateway] = useState<{ twilio_configured: boolean; web_alerts_active: boolean } | null>(null);
  const [health, setHealth] = useState<{ status: string; models_loaded: boolean; feature_count: number } | null>(null);

  useEffect(() => {
    fetchGatewayStatus().then(setGateway).catch(console.error);
    fetchHealth().then(setHealth).catch(console.error);
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E4E9F1] pb-5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1">
          <Settings className="h-4 w-4" />
          System Preferences
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Platform Settings
        </h1>
      </div>

      <div className="mm-card p-6 sm:p-8 rounded-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Interface Language</h4>
            <p className="text-xs text-slate-500">Toggle between English and Hindi across all pages</p>
          </div>
          <div className="flex bg-[#F6F8FB] border border-[#E4E9F1] p-1 rounded-xl">
            <button
              onClick={() => setLang('en')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                lang === 'en' ? 'bg-white text-slate-900 shadow-xs border border-[#E4E9F1]' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('hi')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                lang === 'hi' ? 'bg-white text-slate-900 shadow-xs border border-[#E4E9F1]' : 'text-slate-600'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900">XGBoost Inference Engine &amp; Live Weather Sync</h4>
            <p className="text-xs text-slate-500">
              {health
                ? `${health.feature_count}-feature calibrated models loaded • Open-Meteo + MET Norway failover`
                : 'Checking backend health status...'}
            </p>
          </div>
          <span
            className={`text-[11px] font-mono-num font-bold px-3 py-1 rounded-full border ${
              health?.models_loaded
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {health?.models_loaded ? 'ACTIVE (LIVE)' : 'CONNECTING'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Twilio Automated SMS Delivery</h4>
            <p className="text-xs text-slate-500">
              {gateway?.twilio_configured
                ? 'Twilio credentials detected on server for automated SMS dispatch.'
                : 'Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER env vars on Render.'}
            </p>
          </div>
          <span
            className={`text-[11px] font-mono-num font-bold px-3 py-1 rounded-full border ${
              gateway?.twilio_configured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {gateway ? (gateway.twilio_configured ? 'CONFIGURED' : 'NOT CONFIGURED') : 'CHECKING...'}
          </span>
        </div>
      </div>
    </div>
  );
}
