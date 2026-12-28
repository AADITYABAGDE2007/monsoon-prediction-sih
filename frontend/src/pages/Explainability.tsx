import React, { useEffect, useState, useMemo } from 'react';
import { fetchExplainability } from '../services/api';
import { useApp } from '../context/AppContext';
import { PageHeader, StatCard, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { Cpu, Info, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine, CartesianGrid } from 'recharts';

export default function Explainability() {
  const { location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('onset_7d');

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchExplainability(location.block_id || 'BLK_00001', selectedModel, String(location.id))
      .then((res) => { setData(res); setLoading(false); })
      .catch(() => { setError('Could not compute live SHAP explanation.'); setLoading(false); });
  }, [location.id, location.block_id, selectedModel]);

  const chartData = useMemo(() => {
    if (!data?.contributions) return [];
    return [...data.contributions]
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 12)
      .map((c) => ({ name: c.feature, value: Number(c.contribution.toFixed(4)), actualValue: c.value }));
  }, [data]);

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Explainable AI (TreeExplainer)"
        title="Local SHAP Attribution"
        subtitle={`${location.block} (${location.district}) · ${location.block_id}`}
        icon={Cpu}
        actions={
          <div className="flex bg-white p-1 rounded-xl border border-[#E1E8E2]">
            {['onset_7d', 'onset_14d', 'break_7d', 'break_14d'].map((m) => (
              <button
                key={m}
                onClick={() => setSelectedModel(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  selectedModel === m ? 'bg-[#174B37] text-white' : 'text-[#61746A]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        }
      />

      <div className="p-4 rounded-2xl bg-[#EBF3FA] border border-[#C5DCEF] text-xs text-[#1D466E] flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[#3478B9] flex-shrink-0 mt-0.5" />
        <span>
          SHAP values decompose the raw log-odds margin into base value plus additive feature contributions.
          Forest Green bars push predicted probability UP; Amber bars push it DOWN. This explains model behavior, not physical causation.
        </span>
      </div>

      {loading ? <LoadingSkeleton /> : error || !data ? <ErrorState message={error || 'Unavailable'} /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Raw Model Margin" value={data.raw_score.toFixed(4)} sub={`Sum check: ${data.shap_sum_validation.toFixed(4)}`} />
            <StatCard label="Base / Expected Value" value={data.base_value.toFixed(4)} sub="Prior log-odds" />
            <StatCard label="Calibrated Probability" value={`${(data.calibrated_probability * 100).toFixed(1)}%`} sub={data.data_source} subTone="rain" />
          </div>

          <div className="mm-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-extrabold text-[#14241D]">Top 12 Feature Contributions</h3>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 95, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#61746A' }} />
                  <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11, fill: '#14241D' }} />
                  <Tooltip
                    formatter={(val: any, _n: any, p: any) => [`${val} (input: ${p?.payload?.actualValue})`, 'SHAP']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }}
                  />
                  <ReferenceLine x={0} stroke="#61746A" />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {chartData.map((e, i) => <Cell key={i} fill={e.value >= 0 ? '#174B37' : '#E5A33D'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="mm-card rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-extrabold uppercase text-[#174B37] flex items-center gap-1">
                <ArrowUpRight className="h-4 w-4" /> Positive Contributors
              </div>
              {(data.positive_contributors || []).slice(0, 5).map((c: any) => (
                <div key={c.feature} className="flex justify-between text-xs px-3 py-2 rounded-xl bg-[#EAF4ED]/70 border border-[#C8DECE]">
                  <span className="font-mono-num font-semibold">{c.feature} ({c.value})</span>
                  <span className="font-mono-num font-bold text-[#174B37]">+{c.contribution.toFixed(4)}</span>
                </div>
              ))}
            </div>
            <div className="mm-card rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-extrabold uppercase text-[#8F5D10] flex items-center gap-1">
                <ArrowDownRight className="h-4 w-4" /> Negative Contributors
              </div>
              {(data.negative_contributors || []).slice(0, 5).map((c: any) => (
                <div key={c.feature} className="flex justify-between text-xs px-3 py-2 rounded-xl bg-[#FDF4E3]/70 border border-[#F0D4A0]">
                  <span className="font-mono-num font-semibold">{c.feature} ({c.value})</span>
                  <span className="font-mono-num font-bold text-[#8F5D10]">{c.contribution.toFixed(4)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
