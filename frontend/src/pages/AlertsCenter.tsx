import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchAlerts, acknowledgeAlert, subscribeToAlerts } from '../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { BellRing, Share2, Check, CheckCircle2 } from 'lucide-react';

export default function AlertsCenter() {
  const { lang, location, user } = useApp();
  const [alerts, setAlerts] = useState<any[]>([]);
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
        setLoading(false);
      })
      .catch(() => {
        setError(lang === 'en' ? 'Unable to load alerts right now.' : 'अभी चेतावनियाँ लोड नहीं हो सकीं।');
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
  }, [location.id]);

  const handleAck = (id: string) => {
    acknowledgeAlert(id)
      .then(() => setAcknowledged((p) => ({ ...p, [id]: true })))
      .catch(() => setSubMsg(lang === 'en' ? 'Could not update alert right now.' : 'अभी अपडेट नहीं हो सका।'));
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
      const res = await subscribeToAlerts(subPhone.trim(), location.block_id, user?.name || 'User', lang);
      setSubMsg(res.message || (lang === 'en' ? 'You are subscribed for alerts.' : 'आपकी चेतावनी सेवा चालू हो गई है।'));
    } catch (err: any) {
      setSubMsg(err?.response?.data?.detail || (lang === 'en' ? 'Could not save your phone number.' : 'मोबाइल नंबर सेव नहीं हो सका।'));
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={`${location.district}, ${location.state}`}
        title={lang === 'en' ? 'Weather Alerts' : 'मौसम चेतावनियाँ'}
        subtitle={
          lang === 'en'
            ? `Active warnings for ${location.block}`
            : `${location.block} के लिए सक्रिय चेतावनियाँ`
        }
        icon={BellRing}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : alerts.length === 0 ? (
        <div className="mm-card rounded-2xl p-8 text-center text-sm text-[#61746A]">
          {lang === 'en'
            ? 'No active warnings for your area right now.'
            : 'अभी आपके क्षेत्र के लिए कोई सक्रिय चेतावनी नहीं है।'}
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alt) => {
            const isAck = acknowledged[alt.id] || alt.status === 'Acknowledged';
            return (
              <div key={alt.id} className="mm-card rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <StatusBadge tone={alt.severity === 'HIGH' ? 'danger' : alt.severity === 'MODERATE' ? 'amber' : 'forest'}>
                      {alt.severity}
                    </StatusBadge>
                    <h3 className="text-base font-extrabold text-[#14241D]">
                      {lang === 'en' ? alt.type : alt.type_hi}
                    </h3>
                  </div>
                  <span className="text-xs text-[#61746A]">{alt.time}</span>
                </div>

                <p className="text-sm text-[#3B4F45] leading-relaxed">
                  {lang === 'en' ? alt.description_en : alt.description_hi}
                </p>

                <div className="p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] text-xs">
                  <span className="text-[10px] font-bold uppercase text-[#61746A] block mb-0.5">
                    {lang === 'en' ? 'What to do' : 'क्या करें'}
                  </span>
                  <span className="font-semibold text-[#14241D]">
                    {lang === 'en' ? alt.recommended_en : alt.recommended_hi}
                  </span>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    onClick={() => handleAck(alt.id)}
                    disabled={isAck}
                    className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                      isAck
                        ? 'bg-[#EAF4ED] text-[#174B37] border-[#C8DECE]'
                        : 'bg-white text-[#14241D] border-[#C8D4CA] hover:bg-[#F7F9F6] cursor-pointer'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isAck ? (lang === 'en' ? 'Seen' : 'देख लिया') : lang === 'en' ? 'Mark Seen' : 'पढ़ा हुआ'}</span>
                  </button>
                  <button
                    onClick={() => handleShare(alt)}
                    className="mm-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{lang === 'en' ? 'Share on WhatsApp' : 'व्हाट्सएप पर शेयर करें'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Simple Phone Alert Signup */}
      <form
        onSubmit={handleSubscribe}
        className="mm-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-sm font-bold text-[#14241D]">
            {lang === 'en' ? `Get alerts for ${location.block}` : `${location.block} की चेतावनियाँ फोन पर पाएं`}
          </div>
          <p className="text-xs text-[#61746A] mt-0.5">
            {lang === 'en' ? 'Enter your mobile number to receive updates.' : 'अपडेट पाने के लिए अपना मोबाइल नंबर डालें।'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            required
            value={subPhone}
            onChange={(e) => setSubPhone(e.target.value)}
            placeholder="9876543210"
            className="px-3.5 py-2 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-xs font-mono-num"
          />
          <button
            disabled={subLoading}
            className="mm-btn-primary px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {subLoading
              ? lang === 'en' ? 'Saving...' : 'सेव हो रहा है...'
              : lang === 'en' ? 'Subscribe' : 'चालू करें'}
          </button>
        </div>
      </form>

      {subMsg && (
        <div className="p-3 rounded-xl bg-[#EAF4ED] border border-[#C8DECE] text-[#174B37] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{subMsg}</span>
        </div>
      )}
    </div>
  );
}
