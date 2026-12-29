import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchAdvisory } from '../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton } from '../components/ui/Primitives';
import { Sprout, CheckCircle2, XCircle, HelpCircle, Share2, Info, Volume2, VolumeX } from 'lucide-react';

export default function CropAdvisoryPage() {
  const { lang, location } = useApp();
  const crops = ['Soybean', 'Paddy', 'Cotton', 'Maize', 'Pulses', 'Wheat'];
  const stages = ['Pre-sowing', 'Sowing', 'Vegetative', 'Flowering', 'Fruiting', 'Harvest'];

  const [selectedCrop, setSelectedCrop] = useState('Soybean');
  const [selectedStage, setSelectedStage] = useState('Sowing');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setLoading(true);
    fetchAdvisory(selectedCrop, selectedStage, String(location.id))
      .then((res) => { setData(res); setLoading(false); })
      .catch(() => setLoading(false));
  }, [selectedCrop, selectedStage, location.id]);

  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);

  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window) || !data) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const isHi = lang === 'hi';
    const text = isHi
      ? `${location.block} ब्लॉक के लिए ${data.crop} की ${data.growth_stage} अवस्था हेतु सलाह। ${data.why_advisory?.hi}। ${(data.recommended_actions?.hi || []).join('। ')}`
      : `Advisory for ${data.crop} at ${data.growth_stage} stage in ${location.block}. ${data.why_advisory?.en}. ${(data.recommended_actions?.en || []).join('. ')}`;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = isHi ? 'hi-IN' : 'en-IN';
    u.rate = 0.95;
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
    setIsSpeaking(true);
  };

  const handleShare = () => {
    if (!data) return;
    const isHi = lang === 'hi';
    const text = isHi
      ? `मानसून मित्र कृषि सलाह (${location.block})\nफसल: ${data.crop} (${data.growth_stage})\nजोखिम: ${data.risk_level}\n${(data.recommended_actions.hi || []).map((a: string) => `• ${a}`).join('\n')}`
      : `Monsoon Mitra Advisory (${location.block})\nCrop: ${data.crop} (${data.growth_stage})\nRisk: ${data.risk_level}\n${(data.recommended_actions.en || []).map((a: string) => `• ${a}`).join('\n')}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={`${location.district}, ${location.state}`}
        title={lang === 'en' ? 'Crop Advisory' : 'कृषि सलाह'}
        subtitle={
          lang === 'en'
            ? `${location.block} · Advice tailored to your crop and local weather`
            : `${location.block} · आपकी फसल और स्थानीय मौसम के अनुसार सलाह`
        }
        icon={Sprout}
      />

      <div className="mm-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#61746A] mb-2">
            1. {lang === 'en' ? 'Crop' : 'फसल चुनें'}
          </label>
          <div className="flex flex-wrap gap-2">
            {crops.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCrop(c)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  selectedCrop === c ? 'bg-[#174B37] text-white border-[#174B37]' : 'bg-[#F7F9F6] text-[#3B4F45] border-[#E1E8E2] hover:bg-[#EAF4ED]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#61746A] mb-2">
            2. {lang === 'en' ? 'Growth Stage' : 'विकास अवस्था'}
          </label>
          <div className="flex flex-wrap gap-2">
            {stages.map((s) => (
              <button
                key={s}
                onClick={() => setSelectedStage(s)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  selectedStage === s ? 'bg-[#3478B9] text-white border-[#3478B9]' : 'bg-[#F7F9F6] text-[#3B4F45] border-[#E1E8E2] hover:bg-[#EBF3FA]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? <LoadingSkeleton /> : data ? (
        <div className="mm-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1E8E2] pb-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#14241D]">{data.crop} · {data.growth_stage}</h2>
              <p className="text-xs text-[#61746A] mt-1">
                {lang === 'en' ? data.weather_condition : data.weather_condition_hi || data.weather_condition}
              </p>
            </div>
            <StatusBadge tone={data.risk_level === 'HIGH' ? 'danger' : data.risk_level === 'MODERATE' ? 'amber' : 'forest'}>
              {data.risk_level} RISK
            </StatusBadge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F7F9F6] border border-[#E1E8E2]">
            <button
              onClick={handleToggleSpeak}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                isSpeaking ? 'bg-[#B42318] text-white' : 'mm-btn-primary'
              }`}
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{isSpeaking ? (lang === 'en' ? 'Stop Audio' : 'रोकें') : (lang === 'en' ? 'Listen in Voice' : 'आवाज़ में सुनें')}</span>
            </button>
            <button
              onClick={handleShare}
              className="mm-btn-secondary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>{lang === 'en' ? 'Share on WhatsApp' : 'व्हाट्सएप पर शेयर करें'}</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] space-y-1">
            <div className="text-[11px] font-bold uppercase text-[#245A8E] flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5" /> {lang === 'en' ? 'Why this matters' : 'यह सलाह क्यों?'}
            </div>
            <p className="text-sm text-[#1D466E] leading-relaxed">
              {lang === 'en' ? data.why_advisory.en : data.why_advisory.hi}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl bg-[#EAF4ED]/65 border border-[#C8DECE] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#174B37]">
                <CheckCircle2 className="h-4 w-4" /> {lang === 'en' ? 'Recommended Actions' : 'क्या करें'}
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#14241D]">
                {(lang === 'en' ? data.recommended_actions.en : data.recommended_actions.hi).map((a: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#174B37] mt-2 flex-shrink-0" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-[#FEF3F2]/75 border border-[#FECDCA] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#B42318]">
                <XCircle className="h-4 w-4" /> {lang === 'en' ? 'Practices to Avoid' : 'क्या न करें'}
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#14241D]">
                {(lang === 'en' ? data.things_to_avoid.en : data.things_to_avoid.hi).map((a: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B42318] mt-2 flex-shrink-0" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] text-xs text-[#61746A] flex items-center gap-2">
            <Info className="h-4 w-4 flex-shrink-0" />
            <span>{data.disclaimer}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
