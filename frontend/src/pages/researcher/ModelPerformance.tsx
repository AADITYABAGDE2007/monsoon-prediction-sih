import React, { useEffect, useState } from 'react';
import { fetchResearchModelPerformance, fetchResearchUncertainty } from '../../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../../components/ui/Primitives';
import { Cpu, Info, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function ModelPerformance() {
  const [perf, setPerf] = useState<any>(null);
  const [unc, setUnc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchResearchModelPerformance(), fetchResearchUncertainty()])
      .then(([p, u]) => {
        setPerf(p);
        setUnc(u);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.response?.data?.detail || 'Unable to load model performance metrics.');
        setLoading(false);
      });
  }, []);

  const topShap = (perf?.global_shap_importance || []).slice(0, 14);

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Model Evaluation & Calibration"
        title="Performance, Uncertainty & Global SHAP"
        subtitle="Chronological 2024 hold-out metrics (Train 2009–2021 · Calibration 2022 · Thresholds 2023)"
        icon={Cpu}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : error || !perf ? (
        <ErrorState message={error || 'Unavailable'} />
      ) : (
        <>
          {/* Classification Metrics Table */}
          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E8E2] bg-[#F7F9F6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">
                  Frozen XGBoost Classification Metrics (2024 Test Year)
                </h3>
                <p className="text-xs text-[#61746A]">Calibration: {perf.calibration_method} · Version: {perf.model_version}</p>
              </div>
              <StatusBadge tone="forest">4 Frozen Models Active</StatusBadge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-white border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                  <tr>
                    <th className="py-3 px-5">Model</th>
                    <th className="py-3 px-4">ROC-AUC</th>
                    <th className="py-3 px-4">PR-AUC</th>
                    <th className="py-3 px-4">Brier Score</th>
                    <th className="py-3 px-4">Precision</th>
                    <th className="py-3 px-4">Recall</th>
                    <th className="py-3 px-4">F1</th>
                    <th className="py-3 px-4">Accuracy</th>
                    <th className="py-3 px-4">Threshold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {perf.models.map((m: any) => (
                    <tr key={m.key} className="hover:bg-[#F7F9F6]">
                      <td className="py-3 px-5 font-bold text-[#14241D]">{m.label}</td>
                      <td className="py-3 px-4 font-mono-num font-bold text-[#3478B9]">{(m.metrics_2024?.roc_auc ?? 0).toFixed(3)}</td>
                      <td className="py-3 px-4 font-mono-num">{(m.metrics_2024?.pr_auc ?? 0).toFixed(3)}</td>
                      <td className="py-3 px-4 font-mono-num">{(m.metrics_2024?.brier_score ?? 0).toFixed(4)}</td>
                      <td className="py-3 px-4 font-mono-num">{((m.metrics_2024?.precision ?? 0) * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 font-mono-num">{((m.metrics_2024?.recall ?? 0) * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 font-mono-num">{(m.metrics_2024?.f1 ?? 0).toFixed(3)}</td>
                      <td className="py-3 px-4 font-mono-num font-semibold text-[#174B37]">{((m.metrics_2024?.accuracy ?? 0) * 100).toFixed(1)}%</td>
                      <td className="py-3 px-4 font-mono-num font-bold">{((m.threshold ?? 0) * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Global SHAP Importance Chart */}
          {topShap.length > 0 && (
            <div className="mm-card rounded-2xl p-6 space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">
                  Global Mean |SHAP| Feature Importance (Top 14 of 34)
                </h3>
                <p className="text-xs text-[#61746A]">
                  Seasonal calendar features (<code className="font-mono-num">monsoon_day</code>, <code className="font-mono-num">day_of_year</code>) strongly dominate raw model variance — an important diagnostic for domain-shift monitoring.
                </p>
              </div>
              <div className="h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topShap} layout="vertical" margin={{ left: 95, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#61746A' }} />
                    <YAxis type="category" dataKey="feature" width={125} tick={{ fontSize: 11, fill: '#14241D' }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }} />
                    <Bar dataKey="mean_abs_shap" fill="#174B37" radius={[0, 6, 6, 0]} name="Mean |SHAP|" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Uncertainty & Snapshot Collapse Comparison */}
          {unc?.snapshot_uncertainty_comparison && (
            <div className="mm-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#E5A33D]" />
                <h3 className="text-sm font-extrabold text-[#14241D]">Calibration &amp; Prediction Uncertainty Across Snapshots</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {unc.snapshot_uncertainty_comparison.map((s: any) => (
                  <div key={s.date} className="p-4 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num font-bold text-[#14241D]">{s.date}</span>
                      <StatusBadge tone={s.zero_probability_share_pct > 90 ? 'amber' : 'forest'}>
                        {s.zero_probability_share_pct}% zero
                      </StatusBadge>
                    </div>
                    <p className="text-[#61746A] leading-relaxed">{s.calibration_note}</p>
                    <div className="font-mono-num text-[11px] text-[#3B4F45]">
                      R:{s.alert_counts.RED || 0} · O:{s.alert_counts.ORANGE || 0} · Y:{s.alert_counts.YELLOW || 0} · G:{s.alert_counts.GREEN || 0}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Honest Regression Metrics Note */}
          <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] text-xs text-[#1D466E] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#3478B9] flex-shrink-0 mt-0.5" />
            <div>
              <strong>Rainfall Regression Metrics (MAE / RMSE / Bias):</strong>{' '}
              {perf.rainfall_regression_metrics?.note}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
