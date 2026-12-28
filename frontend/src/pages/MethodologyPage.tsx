import React, { useEffect, useState } from 'react';
import { fetchModelInfo } from '../services/api';
import { PageHeader } from '../components/ui/Primitives';
import { BookOpen, Layers, ShieldCheck } from 'lucide-react';

export default function MethodologyPage() {
  const [info, setInfo] = useState<any>(null);

  useEffect(() => {
    fetchModelInfo().then(setInfo).catch(console.error);
  }, []);

  const steps = [
    { title: 'Atmospheric Ingestion', desc: 'Open-Meteo (ECMWF/GFS with 15-day history + 16-day forecast), automatic MET Norway failover, and ERA5 2016–2025 reanalysis archive.' },
    { title: 'Feature Engineering (34-Feature Contract)', desc: 'Rolling rainfall (1–30d), wet/dry spell counts, 850/925 hPa winds & shear, humidity, OLR anomaly, and teleconnection baselines.' },
    { title: 'Frozen XGBoost Models', desc: 'Chronologically trained boosters (2009–2021) for onset_7d, onset_14d, break_7d, and break_14d with strict leakage prevention.' },
    { title: 'Isotonic Probability Calibration', desc: 'Non-parametric probability calibration fitted on 2022; decision thresholds selected on 2023; final evaluation on untouched 2024.' },
    { title: 'Live SHAP Explainability', desc: 'Exact native XGBoost TreeExplainer additive attribution computed per request without loading oversized historical parquet files.' },
    { title: 'Agronomic Decision Layer', desc: 'Converts calibrated probabilities and live weather thresholds into bilingual sowing, irrigation, heatwave, and frost advisories.' },
  ];

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Scientific Transparency"
        title="AI & ML Prediction Methodology"
        subtitle={info ? `${info.project_id} · ${info.model_version} · Train ${info.training_years} · Calib ${info.calibration_year} · Test ${info.final_test_year}` : 'Loading registry...'}
        icon={BookOpen}
      />

      <div className="mm-card rounded-2xl p-6 sm:p-8 space-y-5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#14241D]">Pipeline Architecture</h3>
        <div className="border-l-2 border-[#C8DECE] ml-3 pl-6 space-y-5">
          {steps.map((s, idx) => (
            <div key={s.title} className="relative">
              <span className="absolute -left-[33px] top-0.5 w-5 h-5 rounded-full bg-[#174B37] text-white text-[10px] font-bold flex items-center justify-center">
                {idx + 1}
              </span>
              <h4 className="text-sm font-bold text-[#14241D]">{s.title}</h4>
              <p className="text-xs text-[#61746A] mt-0.5 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {info?.features && (
        <div className="mm-card rounded-2xl p-6 space-y-3">
          <div className="text-xs font-extrabold uppercase text-[#174B37] flex items-center gap-1.5">
            <Layers className="h-4 w-4" /> Exact {info.feature_count}-Feature Contract
          </div>
          <div className="flex flex-wrap gap-2">
            {info.features.map((f: string) => (
              <span key={f} className="px-2.5 py-1 rounded-lg bg-[#F7F9F6] border border-[#E1E8E2] text-[11px] font-mono-num text-[#3B4F45]">
                {f}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mm-card rounded-2xl p-5 flex items-center gap-3 text-xs text-[#3B4F45]">
        <ShieldCheck className="h-5 w-5 text-[#174B37] flex-shrink-0" />
        <code className="font-mono-num">Sum(SHAP_i) + Base_Value == Raw_Model_Margin</code>
      </div>
    </div>
  );
}
