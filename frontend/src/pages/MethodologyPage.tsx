import React, { useEffect, useState } from 'react';
import { fetchModelInfo } from '../services/api';
import { BookOpen, Binary, ShieldCheck, Layers } from 'lucide-react';

export default function MethodologyPage() {
  const [info, setInfo] = useState<any>(null);

  useEffect(() => {
    fetchModelInfo().then(setInfo).catch(console.error);
  }, []);

  const pipelineSteps = [
    { title: 'Atmospheric Data Ingestion', desc: 'Open-Meteo (ECMWF/GFS with 15-day rain history + 16-day forecast) with automatic MET Norway failover, plus ERA5 2016–2025 reanalysis archive.' },
    { title: 'Quality Control & Geo-Alignment', desc: 'Maps 1,646 Indian blocks & gram panchayats to exact latitude/longitude and aligns rolling precipitation & wind components.' },
    { title: '34-Feature Contract Engineering', desc: '1d–30d rolling rainfall, wet/dry day counts, consecutive dry spell length, 850/925 hPa wind shear, relative humidity, ENSO/IOD/MJO indices, and OLR anomaly.' },
    { title: 'Frozen XGBoost Inference', desc: 'Four dedicated gradient-boosted tree boosters trained chronologically on 2009–2021 (onset_7d, onset_14d, break_7d, break_14d).' },
    { title: 'Isotonic Probability Calibration', desc: 'Post-hoc non-parametric regression fitted on 2022 out-of-sample predictions to minimize Brier score; decision thresholds tuned on 2023.' },
    { title: 'Real-Time SHAP Attribution', desc: 'Native TreeExplainer computes exact additive log-odds contributions for each block live on the server.' },
    { title: 'Agronomic Decision Layer', desc: 'Translates forecast probabilities, temperature extremes, and rain volume into Irrigate vs Hold actions and 6×6 bilingual crop advisories.' },
  ];

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E4E9F1] pb-5">
        <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5 mb-1">
          <BookOpen className="h-4 w-4" />
          Scientific Architecture &amp; Transparency
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          AI &amp; ML Prediction Methodology
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {info ? `${info.project_id} • Model Version: ${info.model_version} • Train: ${info.training_years} • Calib: ${info.calibration_year} • Test: ${info.final_test_year}` : 'Loading frozen model registry metadata...'}
        </p>
      </div>

      {/* Pipeline */}
      <div className="mm-card p-6 sm:p-8 rounded-3xl space-y-5">
        <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
          End-to-End Processing Architecture
        </h3>
        <div className="relative border-l-2 border-blue-600/30 ml-3 pl-6 space-y-5">
          {pipelineSteps.map((step, idx) => (
            <div key={idx} className="relative">
              <span className="absolute -left-[33px] top-0.5 w-5 h-5 rounded-full bg-blue-700 text-white text-[10px] font-bold flex items-center justify-center ring-4 ring-blue-50">
                {idx + 1}
              </span>
              <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Real 2024 Registry Metrics Table */}
      {info?.registry_models && (
        <div className="mm-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E9F1] bg-[#FAFBFD]">
            <h3 className="text-sm font-extrabold text-slate-900">
              Verified 2024 Hold-Out Test Metrics (final_model_registry.json)
            </h3>
            <p className="text-xs text-slate-500">
              Chronological split — zero future data leakage.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F8FB] border-b border-[#E4E9F1] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Model</th>
                  <th className="py-3 px-4">ROC-AUC</th>
                  <th className="py-3 px-4">PR-AUC</th>
                  <th className="py-3 px-4">Brier</th>
                  <th className="py-3 px-4">Precision</th>
                  <th className="py-3 px-4">Recall</th>
                  <th className="py-3 px-4">Accuracy</th>
                  <th className="py-3 px-4">Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {info.registry_models.map((m: any) => (
                  <tr key={m.key} className="hover:bg-[#FAFBFD]">
                    <td className="py-3 px-5 font-bold text-slate-900">{m.label}</td>
                    <td className="py-3 px-4 font-mono-num font-bold text-blue-700">{(m.metrics_2024?.roc_auc ?? 0).toFixed(3)}</td>
                    <td className="py-3 px-4 font-mono-num text-slate-700">{(m.metrics_2024?.pr_auc ?? 0).toFixed(3)}</td>
                    <td className="py-3 px-4 font-mono-num text-slate-700">{(m.metrics_2024?.brier_score ?? 0).toFixed(4)}</td>
                    <td className="py-3 px-4 font-mono-num text-slate-700">{((m.metrics_2024?.precision ?? 0) * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono-num text-slate-700">{((m.metrics_2024?.recall ?? 0) * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono-num font-semibold text-emerald-700">{((m.metrics_2024?.accuracy ?? 0) * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono-num font-bold text-slate-800">{((m.threshold ?? 0) * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 34 Features Grid */}
      {info?.features && (
        <div className="mm-card p-6 rounded-3xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-blue-700 uppercase">
            <Layers className="h-4 w-4" />
            Exact {info.feature_count}-Feature Atmospheric Contract
          </div>
          <div className="flex flex-wrap gap-2">
            {info.features.map((feat: string) => (
              <span
                key={feat}
                className="px-2.5 py-1 rounded-lg bg-[#F6F8FB] border border-[#E4E9F1] text-[11px] font-mono-num font-medium text-slate-700"
              >
                {feat}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="mm-card p-6 rounded-2xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-blue-700 uppercase">
            <Binary className="h-4 w-4" /> Calibration Guarantee
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Raw gradient-boosted scores are mapped via piecewise linear isotonic regression to probabilities in [0, 1], verified to preserve Brier score calibration without overfitting the test year.
          </p>
        </div>
        <div className="mm-card p-6 rounded-2xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700 uppercase">
            <ShieldCheck className="h-4 w-4" /> Mathematical SHAP Identity
          </div>
          <code className="text-[11px] bg-[#F6F8FB] border border-[#E4E9F1] px-3 py-2 rounded-xl font-mono-num block text-slate-800">
            Sum(SHAP_i) + Base_Value == Raw_Model_Margin
          </code>
        </div>
      </div>
    </div>
  );
}
