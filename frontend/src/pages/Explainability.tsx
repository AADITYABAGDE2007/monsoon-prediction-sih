import React, { useEffect, useState, useMemo } from 'react';
import { fetchExplainability } from '../services/api';
import { useApp } from '../context/AppContext';
import { Cpu, ArrowUpRight, ArrowDownRight, Info, AlertCircle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';

export default function Explainability() {
  const { lang, location } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('onset_7d');

  const models = [
    { id: 'onset_7d', label: 'Onset 7-Day' },
    { id: 'onset_14d', label: 'Onset 14-Day' },
    { id: 'break_7d', label: 'Break 7-Day' },
    { id: 'break_14d', label: 'Break 14-Day' },
  ];

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchExplainability(location.block_id || 'BLK_00001', selectedModel, String(location.id))
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Could not compute live SHAP explanation for this block.');
        setLoading(false);
      });
  }, [location.id, location.block_id, selectedModel]);

  const chartData = useMemo(() => {
    if (!data?.contributions) return [];
    const sorted = [...data.contributions].sort(
      (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)
    );
    return sorted.slice(0, 12).map((c) => ({
      name: c.feature,
      value: Number(c.contribution.toFixed(4)),
      actualValue: c.value,
    }));
  }, [data]);

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E9F1] pb-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5 mb-1">
            <Cpu className="h-4 w-4" />
            {lang === 'en' ? 'Explainable AI (SHAP TreeExplainer)' : 'पारदर्शी AI विश्लेषण (SHAP)'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'en' ? 'Why Did the Model Predict This?' : 'AI ने यह परिणाम क्यों दिया?'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Active Block: <strong className="text-slate-800">{location.block} ({location.district})</strong> • {location.block_id}
            {data?.data_source ? ` • ${data.data_source}` : ''}
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-[#E4E9F1] shadow-2xs self-start">
          {models.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedModel(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                selectedModel === m.id
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-950 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Scientific Note:</strong> Native XGBoost SHAP values decompose the model’s raw log-odds margin into
          base expected value plus additive contributions from each of the 34 atmospheric features. Positive bars
          push the predicted risk UP; negative bars push it DOWN. Attribution reflects model behavior, not physical causation.
        </span>
      </div>

      {loading ? (
        <div className="h-96 bg-white rounded-3xl border border-[#E4E9F1] animate-pulse" />
      ) : error || !data ? (
        <div className="mm-card rounded-3xl p-8 text-center space-y-2">
          <AlertCircle className="h-7 w-7 text-red-500 mx-auto" />
          <p className="text-sm text-red-600 font-semibold">{error}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="mm-card p-5 rounded-2xl">
              <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Raw Model Margin</div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono-num mt-1">{data.raw_score.toFixed(4)}</div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-1">
                SHAP Sum Check: {data.shap_sum_validation.toFixed(4)}
              </div>
            </div>
            <div className="mm-card p-5 rounded-2xl">
              <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Base / Expected Value</div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono-num mt-1">{data.base_value.toFixed(4)}</div>
              <div className="text-[11px] text-slate-500 mt-1">Prior log-odds before local features</div>
            </div>
            <div className="mm-card p-5 rounded-2xl bg-blue-50/50 border-blue-200/80">
              <div className="text-[11px] text-blue-700 font-bold uppercase tracking-wider">Calibrated Probability</div>
              <div className="text-2xl font-extrabold text-blue-900 font-mono-num mt-1">
                {(data.calibrated_probability * 100).toFixed(1)}%
              </div>
              <div className="text-[11px] text-blue-700/80 mt-1">Post-isotonic operational output</div>
            </div>
          </div>

          {/* Horizontal Bar Chart */}
          <div className="mm-card p-6 rounded-3xl">
            <h3 className="text-sm font-extrabold text-slate-900 mb-1">
              Top 12 Feature Contributions ({data.model_name})
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Blue bars increase probability • Amber/Rose bars decrease probability
            </p>
            <div className="h-[420px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 100, right: 24, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E9F1" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11, fill: '#334155' }} />
                  <Tooltip
                    formatter={(val: any, _name: any, props: any) => [
                      `${Number(val) >= 0 ? '+' : ''}${val} (input: ${props?.payload?.actualValue})`,
                      'SHAP Value',
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E4E9F1',
                      boxShadow: '0 8px 24px -12px rgba(15,23,42,0.15)',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine x={0} stroke="#64748b" />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.value >= 0 ? '#1d4ed8' : '#e11d48'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Driver Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="mm-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-700 uppercase">
                <ArrowUpRight className="h-4 w-4" /> Top Positive Drivers (Raising Score)
              </div>
              <div className="space-y-2">
                {(data.positive_contributors || []).slice(0, 5).map((c: any) => (
                  <div key={c.feature} className="flex items-center justify-between text-xs bg-blue-50/50 border border-blue-100 rounded-xl px-3 py-2">
                    <span className="font-mono-num font-semibold text-slate-800">{c.feature} <span className="text-slate-400">({c.value})</span></span>
                    <span className="font-mono-num font-bold text-blue-700">+{c.contribution.toFixed(4)}</span>
                  </div>
                ))}
                {(data.positive_contributors || []).length === 0 && (
                  <p className="text-xs text-slate-400">No positive drivers for this reading.</p>
                )}
              </div>
            </div>

            <div className="mm-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700 uppercase">
                <ArrowDownRight className="h-4 w-4" /> Top Negative Drivers (Lowering Score)
              </div>
              <div className="space-y-2">
                {(data.negative_contributors || []).slice(0, 5).map((c: any) => (
                  <div key={c.feature} className="flex items-center justify-between text-xs bg-rose-50/50 border border-rose-100 rounded-xl px-3 py-2">
                    <span className="font-mono-num font-semibold text-slate-800">{c.feature} <span className="text-slate-400">({c.value})</span></span>
                    <span className="font-mono-num font-bold text-rose-700">{c.contribution.toFixed(4)}</span>
                  </div>
                ))}
                {(data.negative_contributors || []).length === 0 && (
                  <p className="text-xs text-slate-400">No negative drivers for this reading.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
