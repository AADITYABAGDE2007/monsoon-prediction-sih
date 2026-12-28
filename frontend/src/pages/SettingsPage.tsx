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
    <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1">
          <Settings className="h-4 w-4" />
          System Preferences
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Platform Settings
        </h1>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        {/* Language setting */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Interface Language</h4>
            <p className="text-xs text-slate-500">Toggle between English and Hindi across the platform</p>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLang('hi')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                lang === 'hi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        {/* Live ML Engine Status */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-800">XGBoost Inference Engine &amp; Open-Meteo Feed</h4>
            <p className="text-xs text-slate-500">
              {health
                ? `${health.feature_count}-feature calibrated models loaded from backend`
                : 'Checking backend model status...'}
            </p>
          </div>
          <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
            health?.models_loaded
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}>
            {health?.models_loaded ? 'ACTIVE (LIVE)' : 'CONNECTING'}
          </span>
        </div>

        {/* Honest SMS gateway status */}
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Twilio Automated SMS Delivery</h4>
            <p className="text-xs text-slate-500">
              {gateway?.twilio_configured
                ? 'Twilio credentials detected on server for automated SMS dispatch.'
                : 'Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER on the backend.'}
            </p>
          </div>
          <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
            gateway?.twilio_configured
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}>
            {gateway ? (gateway.twilio_configured ? 'CONFIGURED' : 'NOT CONFIGURED') : 'CHECKING...'}
          </span>
        </div>
      </div>
    </div>
  );
}
