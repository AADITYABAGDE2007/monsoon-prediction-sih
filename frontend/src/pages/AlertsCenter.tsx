import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchAlerts, acknowledgeAlert, subscribeToAlerts } from '../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { BellRing, Share2, Phone, MessageSquare, Check, CheckCircle2 } from 'lucide-react';

export default function AlertsCenter() {
  const { lang, location, user } = useApp();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [twilioConfigured, setTwilioConfigured] = useState(false);
  const [dataSource, setDataSource] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState<Record<string, boolean>>({});
  const [subPhone, setSubPhone] = useState(user?.phone || '');
  const [subMsg, setSubMsg] = useState<string | null>(null);
  const [subLoading, setSubLoading] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    fetchAlerts(String(location.id))
      .then((res) => {
        setAlerts(res.alerts || []);
        setTwilioConfigured(Boolean(res.twilio_configured));
        setDataSource(res.data_source || '');
        setLoading(false);
      })
      .catch(() => {
        setError('Unable to load live alerts right now.');
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
  }, [location.id]);

  const handleAck = (id: string) => {
    acknowledgeAlert(id)
      .then(() => setAcknowledged((p) => ({ ...p, [id]: true })))
      .catch((err) => setSubMsg(err?.response?.data?.detail || 'Please sign in to acknowledge alerts.'));
  };

  const handleShare = (alt: any) => {
    const title = lang === 'en' ? alt.type : alt.type_hi;
    const desc = lang === 'en' ? alt.description_en : alt.description_hi;
    const action = lang === 'en' ? alt.recommended_en : alt.recommended_hi;
    const text = `Monsoon Mitra Alert (${alt.severity})\n${alt.location}\n${title}\n\n${desc}\n\nAction: ${action}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubLoading(true);
    setSubMsg(null);
    try {
      const res = await subscribeToAlerts(subPhone.trim(), location.block_id, user?.name || 'Farmer', lang);
      setSubMsg(res.message);
    } catch (err: any) {
      setSubMsg(err?.response?.data?.detail || 'Could not save subscription.');
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Localized Early Warnings' : 'पूर्व चेतावनी प्रणाली'}
        title={lang === 'en' ? 'Weather & Monsoon Alerts' : 'मौसम एवं मानसून चेतावनी केंद्र'}
        subtitle={`${location.block} Block (${location.district}) · Daily duplicate suppression active${dataSource ? ` · ${dataSource}` : ''}`}
        icon={BellRing}
      />

      <div className="mm-card rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#EAF4ED]/45 border-[#C8DECE]">
        <div className="space-y-0.5">
          <div className="text-sm font-extrabold text-[#14241D]">Notification Channels</div>
          <p className="text-xs text-[#3B4F45]">
            {twilioConfigured
              ? 'In-app alerts, WhatsApp share, and Twilio SMS are active.'
              : 'In-app alerts and WhatsApp share are active. Optional Twilio SMS requires server-side TWILIO_* credentials.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone={twilioConfigured ? 'forest' : 'amber'}>
            <Phone className="h-3 w-3" /> {twilioConfigured ? 'SMS Configured' : 'SMS Not Configured'}
          </StatusBadge>
          <StatusBadge tone="forest">
            <MessageSquare className="h-3 w-3" /> WhatsApp Share Ready
          </StatusBadge>
        </div>
      </div>

      <form onSubmit={handleSubscribe} className="mm-card rounded-2xl p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-[#14241D]">Subscribe for {location.block} Alerts</div>
          <p className="text-xs text-[#61746A]">Stored in the database with duplicate suppression.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            value={subPhone}
            onChange={(e) => setSubPhone(e.target.value)}
            placeholder="9876543210"
            className="px-3.5 py-2 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-xs font-mono-num"
          />
          <button disabled={subLoading} className="mm-btn-primary px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50">
            {subLoading ? 'Saving...' : 'Subscribe'}
          </button>
        </div>
      </form>
      {subMsg && (
        <div className="p-3 rounded-xl bg-[#EBF3FA] border border-[#C5DCEF] text-[#245A8E] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{subMsg}</span>
        </div>
      )}

      {loading ? <LoadingSkeleton /> : error ? <ErrorState message={error} onRetry={load} /> : alerts.length === 0 ? (
        <div className="mm-card rounded-2xl p-8 text-center text-sm text-[#61746A]">
          No live alerts available while upstream weather feeds are unreachable.
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alt) => {
            const isAck = acknowledged[alt.id] || alt.status === 'Acknowledged';
            return (
              <div key={alt.id} className="mm-card rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={alt.severity === 'HIGH' ? 'danger' : alt.severity === 'MODERATE' ? 'amber' : 'neutral'}>
                      {alt.severity}
                    </StatusBadge>
                    <h3 className="text-base font-extrabold text-[#14241D]">
                      {lang === 'en' ? alt.type : alt.type_hi}
                    </h3>
                  </div>
                  <span className="text-xs text-[#61746A]">{alt.time} · {alt.location}</span>
                </div>
                <p className="text-sm text-[#3B4F45] leading-relaxed">
                  {lang === 'en' ? alt.description_en : alt.description_hi}
                </p>
                <div className="p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] text-xs">
                  <span className="text-[10px] font-bold uppercase text-[#61746A] block mb-0.5">Recommended Action</span>
                  <span className="font-semibold text-[#14241D]">{lang === 'en' ? alt.recommended_en : alt.recommended_hi}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-mono-num text-[#61746A]">{alt.dedup_key || alt.id}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAck(alt.id)}
                      disabled={isAck}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                        isAck ? 'bg-[#EAF4ED] text-[#174B37] border-[#C8DECE]' : 'bg-white text-[#14241D] border-[#C8D4CA] hover:bg-[#F7F9F6] cursor-pointer'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> {isAck ? 'Acknowledged' : 'Acknowledge'}
                    </button>
                    <button onClick={() => handleShare(alt)} className="mm-btn-primary px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
