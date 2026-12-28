import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchAlerts, acknowledgeAlert, subscribeToAlerts } from '../services/api';
import {
  BellRing,
  Share2,
  Phone,
  MessageSquare,
  Check,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function AlertsCenter() {
  const { lang, location, user } = useApp();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [twilioConfigured, setTwilioConfigured] = useState(false);
  const [dataSource, setDataSource] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState<Record<string, boolean>>({});

  // Subscription state
  const [subPhone, setSubPhone] = useState(user?.phone || '');
  const [subStatus, setSubStatus] = useState<string | null>(null);
  const [subLoading, setSubLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAlerts(String(location.id))
      .then(res => {
        setAlerts(res.alerts || []);
        setTwilioConfigured(Boolean(res.twilio_configured));
        setDataSource(res.data_source || '');
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(lang === 'en' ? 'Unable to load live alerts right now.' : 'अभी लाइव चेतावनियाँ लोड नहीं हो सकीं।');
        setLoading(false);
      });
  }, [location.id, lang]);

  const handleAck = (id: string) => {
    acknowledgeAlert(id)
      .then(() => {
        setAcknowledged(prev => ({ ...prev, [id]: true }));
      })
      .catch(console.error);
  };

  const handleShareWhatsApp = (alt: any) => {
    const title = lang === 'en' ? alt.type : alt.type_hi;
    const desc = lang === 'en' ? alt.description_en : alt.description_hi;
    const action = lang === 'en' ? alt.recommended_en : alt.recommended_hi;
    const text =
      lang === 'en'
        ? `⚠️ *MonsoonMitra Alert (${alt.severity})*\n📍 ${alt.location}\n🔔 *${title}*\n\n${desc}\n\n✅ *Recommended Action:* ${action}`
        : `⚠️ *मानसूनमित्र चेतावनी (${alt.severity})*\n📍 ${alt.location}\n🔔 *${title}*\n\n${desc}\n\n✅ *सलाह:* ${action}`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subPhone.trim() || subPhone.trim().length < 10) {
      setSubStatus(lang === 'en' ? 'Enter a valid 10-digit mobile number.' : 'कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।');
      return;
    }
    setSubLoading(true);
    setSubStatus(null);
    try {
      const res = await subscribeToAlerts(subPhone.trim(), location.block_id, user?.name || 'Farmer', lang);
      setSubStatus(res.message || 'Subscribed successfully.');
    } catch {
      setSubStatus(lang === 'en' ? 'Subscription failed. Please try again.' : 'सदस्यता विफल रही, कृपया पुनः प्रयास करें।');
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <div className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1.5 mb-1">
          <BellRing className="h-4 w-4" />
          {lang === 'en' ? 'Early Warning System (EWS)' : 'पूर्व चेतावनी प्रणाली (EWS)'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {lang === 'en' ? 'Live Weather & Risk Alerts' : 'लाइव मानसून व जोखिम चेतावनी केंद्र'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {lang === 'en'
            ? `Live threshold alerts for ${location.block} Block (${location.district}) derived from Open-Meteo forecasts and XGBoost onset/break models.`
            : `${location.block} ब्लॉक (${location.district}) के लिए लाइव मौसम व XGBoost मॉडल आधारित चेतावनियाँ।`}
          {dataSource ? ` • ${dataSource}` : ''}
        </p>
      </div>

      {/* Honest Notification Channel Status */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider block mb-1">
            {lang === 'en' ? 'Alert Delivery Channels' : 'चेतावनी वितरण माध्यम'}
          </span>
          <h3 className="text-lg font-bold">
            {lang === 'en' ? 'Live Web Alerts & WhatsApp Farmer Share' : 'लाइव वेब अलर्ट एवं व्हाट्सएप शेयर'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {twilioConfigured
              ? 'Twilio SMS gateway is configured on the server for automated high-risk SMS alerts.'
              : 'Web alerts & WhatsApp sharing are active. Automated Twilio SMS requires server-side TWILIO_* API credentials.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={`px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 ${twilioConfigured ? 'text-emerald-400' : 'text-amber-400'}`}>
            <Phone className="h-3.5 w-3.5" /> {twilioConfigured ? 'Twilio SMS Active' : 'SMS: Not Configured'}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> WhatsApp Share Ready
          </span>
        </div>
      </div>

      {/* Block Alert Subscription Form */}
      <form onSubmit={handleSubscribe} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            {lang === 'en' ? `Register for ${location.block} Block Alerts` : `${location.block} ब्लॉक अलर्ट के लिए पंजीकरण`}
          </h4>
          <p className="text-xs text-slate-500">
            {lang === 'en'
              ? 'Save your mobile number to the block alert subscriber list.'
              : 'ब्लॉक चेतावनी सूची में अपना मोबाइल नंबर जोड़ें।'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            value={subPhone}
            onChange={(e) => setSubPhone(e.target.value)}
            placeholder="+91 9876543210"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={subLoading}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition disabled:opacity-50"
          >
            {subLoading ? 'Saving...' : (lang === 'en' ? 'Subscribe' : 'सब्सक्राइब करें')}
          </button>
        </div>
      </form>
      {subStatus && (
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-xl">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{subStatus}</span>
        </div>
      )}

      {/* Alert Feed */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-20 text-center text-slate-500 font-bold">Evaluating live block risk alerts...</div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        ) : alerts.map((alt) => {
          const isAck = acknowledged[alt.id] || alt.status === 'Acknowledged';

          return (
            <div
              key={alt.id}
              className={`p-6 rounded-2xl border transition-all ${
                alt.severity === 'HIGH'
                  ? 'bg-red-50/40 border-red-200'
                  : alt.severity === 'MODERATE'
                  ? 'bg-amber-50/40 border-amber-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
                    alt.severity === 'HIGH'
                      ? 'bg-red-600 text-white'
                      : alt.severity === 'MODERATE'
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-600 text-white'
                  }`}>
                    {alt.severity}
                  </span>
                  <h4 className="text-base font-extrabold text-slate-900">
                    {lang === 'en' ? alt.type : alt.type_hi}
                  </h4>
                </div>
                <span className="text-xs text-slate-400 font-medium">{alt.time} • {alt.location}</span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed mb-4">
                {lang === 'en' ? alt.description_en : alt.description_hi}
              </p>

              <div className="bg-white/80 p-3.5 rounded-xl border border-slate-200/80 mb-4">
                <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  {lang === 'en' ? 'Action Required' : 'आवश्यक कदम'}
                </span>
                <p className="text-xs font-semibold text-slate-900">
                  {lang === 'en' ? alt.recommended_en : alt.recommended_hi}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-400 font-mono">Alert ID: {alt.id}</span>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleAck(alt.id)}
                    disabled={isAck}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isAck
                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-sm'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isAck ? (lang === 'en' ? 'Acknowledged' : 'पुष्टि की गई') : (lang === 'en' ? 'Acknowledge' : 'पुष्टि करें')}
                  </button>

                  <button
                    onClick={() => handleShareWhatsApp(alt)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {lang === 'en' ? 'Share on WhatsApp' : 'व्हाट्सएप पर शेयर करें'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
