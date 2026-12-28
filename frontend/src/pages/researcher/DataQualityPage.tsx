import React, { useEffect, useState } from 'react';
import { fetchResearchDataQuality } from '../../services/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState } from '../../components/ui/Primitives';
import { Database, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function DataQualityPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchResearchDataQuality()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.response?.data?.detail || 'Unable to load data quality audit.');
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Data Governance & Integrity"
        title="Data Coverage & Quality Audit"
        subtitle="Transparent inventory of datasets, coverage gaps, and identifier alignment findings"
        icon={Database}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : error || !data ? (
        <ErrorState message={error || 'Unavailable'} />
      ) : (
        <>
          {/* Dataset Inventory */}
          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E8E2] bg-[#F7F9F6]">
              <h3 className="text-sm font-extrabold text-[#14241D]">Repository Dataset Inventory</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-white border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                  <tr>
                    <th className="py-3 px-5">Dataset Artifact</th>
                    <th className="py-3 px-4">Rows</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {data.datasets.map((d: any) => (
                    <tr key={d.name}>
                      <td className="py-3 px-5 font-mono-num font-bold text-[#14241D]">{d.name}</td>
                      <td className="py-3 px-4 font-mono-num">{Number(d.rows || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-xs text-[#61746A]">
                        {d.states ? `${d.states} states, ${d.districts} districts` : d.dates ? `${d.blocks} blocks × ${d.dates} dates` : d.size_mb ? `${d.size_mb} MB` : '—'}
                      </td>
                      <td className="py-3 px-5">
                        <StatusBadge
                          tone={d.status === 'Active' || d.status.includes('Retained') ? 'forest' : 'amber'}
                        >
                          {d.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Critical Findings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.critical_findings.map((f: any) => (
              <div key={f.title} className="mm-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-[#14241D] flex items-center gap-1.5">
                    <AlertTriangle className={`h-4 w-4 ${f.severity === 'HIGH' ? 'text-[#B42318]' : 'text-[#E5A33D]'}`} />
                    <span>{f.title}</span>
                  </div>
                  <StatusBadge tone={f.severity === 'HIGH' ? 'danger' : 'amber'}>{f.severity}</StatusBadge>
                </div>
                <p className="text-xs text-[#61746A] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>

          {/* Sample block_id Alignment Audit */}
          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E8E2] bg-[#F7F9F6]">
              <h3 className="text-sm font-extrabold text-[#14241D]">Sample `block_id` Reconciliation Audit</h3>
              <p className="text-xs text-[#61746A]">
                Comparison between app coordinates (`clean_locations.json`) and model mapping (`block_mapping.json`)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                  <tr>
                    <th className="py-2.5 px-4">block_id</th>
                    <th className="py-2.5 px-4">clean_locations.json</th>
                    <th className="py-2.5 px-4">block_mapping.json</th>
                    <th className="py-2.5 px-4">Aligned?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {data.id_alignment_samples.map((s: any) => (
                    <tr key={s.block_id}>
                      <td className="py-2.5 px-4 font-mono-num font-bold text-[#14241D]">{s.block_id}</td>
                      <td className="py-2.5 px-4 text-[#3B4F45]">{s.clean_locations}</td>
                      <td className="py-2.5 px-4 text-[#3B4F45]">{s.block_mapping}</td>
                      <td className="py-2.5 px-4">
                        {s.aligned ? (
                          <span className="inline-flex items-center gap-1 text-[#174B37] font-bold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#B42318] font-bold">
                            <XCircle className="h-3.5 w-3.5" /> Mismatch
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
