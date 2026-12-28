import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { fetchClimateSignals } from '../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../components/ui/Primitives';
import { Globe2, Radio } from 'lucide-react';

export default function ClimateSignalsPage() {
  const { lang } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClimateSignals()
      .then((res) => { setData(res); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="max-w-6xl mx-auto p-6"><LoadingSkeleton /></div>;
  if (!data) return <ErrorState message="Unable to load climate signals." />;

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Large-Scale Teleconnections"
        title={lang === 'en' ? 'Climate Signals & Boundary Conditions' : 'जलवायु संकेत (ENSO, IOD, MJO, OLR)'}
        subtitle={`Evaluated: ${data.evaluated_at}`}
        icon={Globe2}
      />

      <div className="mm-card rounded-2xl p-6 bg-[#EAF4ED]/55 border-[#C8DECE] space-y-1.5">
        <div className="text-lg font-extrabold text-[#14241D]">
          {lang === 'en' ? data.overall_signal.status : data.overall_signal.status_hi}
        </div>
        <p className="text-sm text-[#3B4F45] leading-relaxed">{data.overall_signal.summary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {data.signals.map((sig: any) => (
          <div key={sig.id} className="mm-card mm-card-hover rounded-2xl p-6 space-y-3.5">
            <div className="flex items-start justify-between gap-2 border-b border-[#E1E8E2] pb-3">
              <div>
                <div className="text-[11px] font-mono-num font-bold text-[#174B37]">{sig.id}</div>
                <h3 className="text-base font-extrabold text-[#14241D]">{sig.name}</h3>
              </div>
              <StatusBadge tone={sig.is_live ? 'forest' : 'neutral'}>
                {sig.is_live && <Radio className="h-3 w-3" />} {sig.badge}
              </StatusBadge>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2]">
                <div className="text-[10px] font-bold uppercase text-[#61746A]">Value</div>
                <div className="font-mono-num font-bold text-[#14241D] mt-0.5">{sig.state}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F9F6] border border-[#E1E8E2]">
                <div className="text-[10px] font-bold uppercase text-[#61746A]">Status</div>
                <div className="font-semibold text-[#3B4F45] mt-0.5">{sig.trend}</div>
              </div>
            </div>
            <p className="text-xs text-[#3B4F45] bg-[#EBF3FA]/65 border border-[#C5DCEF] p-3 rounded-xl">
              {lang === 'en' ? sig.influence : sig.influence_hi}
            </p>
            <div className="text-[11px] text-[#61746A] text-right">Source: {sig.confidence}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
