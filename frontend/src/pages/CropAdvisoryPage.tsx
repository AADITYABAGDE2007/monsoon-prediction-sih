import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchAdvisory } from '../services/api';
import {
  Sprout,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Share2,
  Info,
  Volume2,
  VolumeX,
} from 'lucide-react';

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
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [selectedCrop, selectedStage, location.id]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    if (!data) return;
    const isHindi = lang === 'hi';
    const textToSpeak = isHindi
      ? `किसान साथियों, ${location.block} ब्लॉक के लिए ${data.crop} की ${data.growth_stage} अवस्था हेतु सलाह। ${data.why_advisory?.hi || ''}। मुख्य कार्य: ${(data.recommended_actions?.hi || []).join('। ')}`
      : `Advisory for ${data.crop} at ${data.growth_stage} stage in ${location.block} block. ${data.why_advisory?.en || ''}. Key actions: ${(data.recommended_actions?.en || []).join('. ')}`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const handleShareWhatsApp = () => {
    if (!data) return;
    const isHindi = lang === 'hi';
    const text = isHindi
      ? `🌾 *मानसूनमित्र कृषि सलाह - ${location.block} ब्लॉक*\n\n🌱 *फसल:* ${data.crop} (${data.growth_stage})\n⚠️ *जोखिम:* ${data.risk_level}\n\n📋 *मुख्य सलाह:*\n${(data.recommended_actions.hi || []).map((a: string) => `• ${a}`).join('\n')}`
      : `🌾 *MonsoonMitra Advisory - ${location.block} Block*\n\n🌱 *Crop:* ${data.crop} (${data.growth_stage})\n⚠️ *Risk:* ${data.risk_level}\n\n📋 *Actions:*\n${(data.recommended_actions.en || []).map((a: string) => `• ${a}`).join('\n')}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E4E9F1] pb-5">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5 mb-1">
          <Sprout className="h-4 w-4" />
          {lang === 'en' ? 'Weather-Aware Agronomic Engine' : 'मौसम आधारित कृषि निर्णय प्रणाली'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {lang === 'en' ? 'Crop-Specific Advisory (6 × 6 Matrix)' : 'फसल-विशिष्ट कृषि परामर्श व सलाह'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {lang === 'en'
            ? `Dynamic recommendations for ${location.block} Block based on live rainfall & temperature forecasts.`
            : `${location.block} ब्लॉक के लाइव मौसम व तापमान पूर्वानुमान के आधार पर तैयार सलाह।`}
        </p>
      </div>

      {/* Crop & Stage Selectors */}
      <div className="mm-card p-6 rounded-3xl space-y-5">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            1. {lang === 'en' ? 'Select Target Crop' : 'फसल का चयन करें'}
          </label>
          <div className="flex flex-wrap gap-2">
            {crops.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCrop(c)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  selectedCrop === c
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-[#F6F8FB] text-slate-700 border-[#E4E9F1] hover:bg-emerald-50 hover:border-emerald-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            2. {lang === 'en' ? 'Crop Growth Stage' : 'फसल की वर्तमान अवस्था'}
          </label>
          <div className="flex flex-wrap gap-2">
            {stages.map((s) => (
              <button
                key={s}
                onClick={() => setSelectedStage(s)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  selectedStage === s
                    ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                    : 'bg-[#F6F8FB] text-slate-600 border-[#E4E9F1] hover:bg-blue-50 hover:border-blue-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-72 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
      ) : data ? (
        <div className="mm-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {lang === 'en' ? 'Active Advisory Profile' : 'सक्रिय सलाह प्रोफ़ाइल'}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900">
                {data.crop} • {data.growth_stage}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'en' ? data.weather_condition : data.weather_condition_hi || data.weather_condition}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-block px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${
                  data.risk_level === 'HIGH'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : data.risk_level === 'MODERATE'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {data.risk_level} RISK
              </span>
              <span className="text-[11px] text-slate-400 block mt-1">{data.generated_at}</span>
            </div>
          </div>

          {/* Audio + WhatsApp */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F6F8FB] rounded-2xl border border-[#E4E9F1]">
            <div className="flex items-center gap-3">
              <button
                onClick={handleToggleSpeak}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition cursor-pointer ${
                  isSpeaking
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>
                  {isSpeaking
                    ? lang === 'en' ? 'Stop Audio' : 'आवाज़ बंद करें'
                    : lang === 'en' ? 'Listen Advisory (Voice)' : 'सलाह आवाज़ में सुनें'}
                </span>
              </button>
              <span className="text-xs text-slate-500 hidden sm:inline">
                {lang === 'en' ? 'Browser text-to-speech in English / Hindi' : 'ब्राउज़र द्वारा हिंदी / अंग्रेजी में सुनें'}
              </span>
            </div>

            <button
              onClick={handleShareWhatsApp}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>{lang === 'en' ? 'Share on WhatsApp' : 'व्हाट्सएप पर शेयर करें'}</span>
            </button>
          </div>

          <div className="bg-blue-50/60 p-5 rounded-2xl border border-blue-100">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wider mb-1.5">
              <HelpCircle className="h-4 w-4 text-blue-600" />
              {lang === 'en' ? 'Atmospheric Rationale' : 'यह सलाह क्यों दी जा रही है?'}
            </div>
            <p className="text-sm text-slate-800 leading-relaxed font-medium">
              {lang === 'en' ? data.why_advisory.en : data.why_advisory.hi}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-emerald-50/40 p-6 rounded-2xl border border-emerald-200/70 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 uppercase tracking-wider">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {lang === 'en' ? 'Recommended Field Actions' : 'अनुशंसित कार्य (क्या करें)'}
              </div>
              <ul className="space-y-2.5">
                {(lang === 'en' ? data.recommended_actions.en : data.recommended_actions.hi).map((act: string, idx: number) => (
                  <li key={idx} className="text-xs sm:text-sm text-slate-800 flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-rose-50/40 p-6 rounded-2xl border border-rose-200/70 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-rose-800 uppercase tracking-wider">
                <XCircle className="h-4 w-4 text-rose-600" />
                {lang === 'en' ? 'Practices to Avoid' : 'सावधानियाँ (क्या न करें)'}
              </div>
              <ul className="space-y-2.5">
                {(lang === 'en' ? data.things_to_avoid.en : data.things_to_avoid.hi).map((av: string, idx: number) => (
                  <li key={idx} className="text-xs sm:text-sm text-slate-800 flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-2 flex-shrink-0" />
                    <span>{av}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-xs text-slate-500 bg-[#F6F8FB] p-4 rounded-xl border border-[#E4E9F1] flex items-center gap-2">
            <Info className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <span>{data.disclaimer} ({data.data_source})</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
