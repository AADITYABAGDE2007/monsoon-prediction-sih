import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchClimateSignals } from '../services/api';
import { Globe2, Radio, Info } from 'lucide-react';

export default function ClimateSignalsPage() {
  const { lang } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClimateSignals()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 md:p-8 space-y-6">
        <div className="h-32 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-2xl border border-[#E4E9F1] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto p-8 my-12 mm-card rounded-3xl text-center text-sm text-slate-600">
        Unable to load climate signals.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E4E9F1] pb-5">
        <div className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5 mb-1">
          <Globe2 className="h-4 w-4" />
          {lang === 'en' ? 'Large-Scale Teleconnections' : 'वैश्विक जलवायु संकेत एवं टेलीकनेक्शन'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {lang === 'en' ? 'Climate Signals & Boundary Conditions' : 'जलवायु संकेत (ENSO, IOD, MJO & OLR)'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Evaluated: {data.evaluated_at} • Planetary forcing inputs used inside the 34-feature XGBoost contract.
        </p>
      </div>

      {/* Luminous Light Hero Assessment Card */}
      <div className="mm-card mm-hero-surface p-6 sm:p-8 rounded-3xl space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5" />
          {lang === 'en' ? 'Integrated Assessment' : 'समग्र जलवायु आकलन'}
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {lang === 'en' ? data.overall_signal.status : data.overall_signal.status_hi}
        </h2>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          {data.overall_signal.summary}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {data.signals.map((sig: any) => (
          <div key={sig.id} className="mm-card mm-card-hover p-6 rounded-3xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-mono-num font-bold text-blue-700">{sig.id} Index</span>
                <h3 className="text-base font-extrabold text-slate-900">{sig.name}</h3>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border inline-flex items-center gap-1 flex-shrink-0 ${
                  sig.is_live
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {sig.is_live && <Radio className="h-3 w-3" />}
                {sig.badge}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#F6F8FB] p-3 rounded-xl border border-[#E4E9F1]">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Value</span>
                <span className="text-sm font-extrabold text-slate-900 font-mono-num">{sig.state}</span>
              </div>
              <div className="bg-[#F6F8FB] p-3 rounded-xl border border-[#E4E9F1]">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Status</span>
                <span className="text-xs font-semibold text-slate-700">{sig.trend}</span>
              </div>
            </div>

            <p className="text-xs text-slate-700 bg-blue-50/50 p-3.5 rounded-xl border border-blue-100 leading-relaxed">
              {lang === 'en' ? sig.influence : sig.influence_hi}
            </p>

            <div className="text-[11px] text-slate-400 text-right">
              Source: {sig.confidence}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
