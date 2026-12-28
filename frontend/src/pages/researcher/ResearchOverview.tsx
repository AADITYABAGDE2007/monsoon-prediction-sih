import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchResearchOverview,
  fetchResearchSpatialBlocks,
  fetchResearchAuditLogs,
  fetchStates,
} from '../../services/api';
import { PageHeader, StatCard, StatusBadge, LoadingSkeleton, ErrorState } from '../../components/ui/Primitives';
import {
  BarChart3,
  AlertTriangle,
  Search,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';

export default function ResearchOverview() {
  const [date, setDate] = useState('2025-06-27');
  const [overview, setOverview] = useState<any>(null);
  const [states, setStates] = useState<string[]>([]);
  const [blocksPage, setBlocksPage] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [filterState, setFilterState] = useState('');
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([fetchResearchOverview(date), fetchStates(), fetchResearchAuditLogs(10)])
      .then(([ov, st, logs]) => {
        setOverview(ov);
        setStates(st || []);
        setAuditLogs(logs.logs || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.response?.data?.detail || 'Could not load research monitoring overview.');
        setLoading(false);
      });
  }, [date]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    fetchResearchSpatialBlocks({
      date,
      state: filterState || undefined,
      risk: filterRisk !== 'ALL' ? filterRisk : undefined,
      search: search || undefined,
      page,
      page_size: 12,
    })
      .then(setBlocksPage)
      .catch(() => null);
  }, [date, filterState, filterRisk, search, page]);

  const alertChartData = overview
    ? [
        { level: 'RED', count: overview.alert_distribution.RED || 0, color: '#B42318' },
        { level: 'ORANGE', count: overview.alert_distribution.ORANGE || 0, color: '#E5A33D' },
        { level: 'YELLOW', count: overview.alert_distribution.YELLOW || 0, color: '#C69D48' },
        { level: 'GREEN', count: overview.alert_distribution.GREEN || 0, color: '#174B37' },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow="Research & Meteorological Monitoring"
        title="Spatial Monsoon Overview"
        subtitle="Centralized block-level forecast analytics, calibration alerts, and operational audit trail"
        icon={BarChart3}
        actions={
          <select
            value={date}
            onChange={(e) => { setDate(e.target.value); setPage(1); }}
            className="text-xs font-bold bg-white border border-[#C8D4CA] rounded-xl px-3 py-2 text-[#14241D]"
          >
            <option value="2025-06-21">Onset Peak (2025-06-21)</option>
            <option value="2025-06-27">Break Peak (2025-06-27)</option>
            <option value="2025-09-30">Monsoon Retreat (2025-09-30)</option>
          </select>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error || !overview ? (
        <ErrorState message={error || 'Research data unavailable'} onRetry={loadOverview} />
      ) : (
        <>
          {/* Quick Navigation */}
          <div className="flex flex-wrap gap-2">
            <Link to="/researcher/models" className="mm-btn-secondary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5" /> Model Performance &amp; SHAP
            </Link>
            <Link to="/researcher/data-quality" className="mm-btn-secondary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" /> Data Coverage &amp; Quality Audit
            </Link>
            <Link to="/map" className="mm-btn-secondary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
              Spatial Risk Map →
            </Link>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Matched App Blocks"
              value={overview.matched_forecast_blocks.toLocaleString()}
              sub={`of ${overview.total_model_matrix_blocks.toLocaleString()} matrix blocks`}
              icon={Database}
            />
            <StatCard
              label="Mean Onset-7d Prob"
              value={`${overview.summary_stats.mean_onset_7d_pct}%`}
              sub={`Max: ${overview.summary_stats.max_onset_7d_pct}%`}
              subTone="rain"
              iconColor="text-[#3478B9]"
            />
            <StatCard
              label="Mean Break-7d Prob"
              value={`${overview.summary_stats.mean_break_7d_pct}%`}
              sub={`Max: ${overview.summary_stats.max_break_7d_pct}%`}
              subTone="amber"
              iconColor="text-[#E5A33D]"
            />
            <StatCard
              label="High Risk (RED+ORANGE)"
              value={(overview.alert_distribution.RED || 0) + (overview.alert_distribution.ORANGE || 0)}
              sub={`Mean operational risk: ${overview.summary_stats.mean_combined_risk_score}`}
              subTone="danger"
              icon={AlertTriangle}
              iconColor="text-[#B42318]"
            />
          </div>

          {/* Data Quality Notice */}
          <div className="p-4 rounded-2xl bg-[#FDF4E3] border border-[#F0D4A0] text-xs text-[#70480B] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-[#E5A33D]" /> Active Scientific &amp; Data Quality Notices
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {overview.data_quality_warnings.map((w: string, i: number) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>

          {/* Alert Distribution + Top States */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 mm-card rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-extrabold text-[#14241D]">Alert Level Distribution ({overview.snapshot_date})</h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={alertChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E2" vertical={false} />
                    <XAxis dataKey="level" tick={{ fontSize: 11, fill: '#3B4F45' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#61746A' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E1E8E2', fontSize: '12px' }} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} name="Blocks">
                      {alertChartData.map((entry) => (
                        <Cell key={entry.level} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 mm-card rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E1E8E2] bg-[#F7F9F6]">
                <h3 className="text-sm font-extrabold text-[#14241D]">Highest-Risk States Summary</h3>
              </div>
              <div className="overflow-x-auto max-h-68">
                <table className="w-full text-xs text-left">
                  <thead className="bg-white sticky top-0 border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                    <tr>
                      <th className="py-2.5 px-4">State</th>
                      <th className="py-2.5 px-3">Blocks</th>
                      <th className="py-2.5 px-3">High Risk</th>
                      <th className="py-2.5 px-3">Mean Onset 7d</th>
                      <th className="py-2.5 px-3">Mean Break 7d</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E8E2]">
                    {overview.top_risk_states.map((st: any) => (
                      <tr key={st.state} className="hover:bg-[#F7F9F6]">
                        <td className="py-2.5 px-4 font-bold text-[#14241D]">{st.state}</td>
                        <td className="py-2.5 px-3 font-mono-num">{st.blocks}</td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-[#B42318]">{st.high_risk_blocks}</td>
                        <td className="py-2.5 px-3 font-mono-num text-[#3478B9]">{st.mean_onset_7d_pct}%</td>
                        <td className="py-2.5 px-3 font-mono-num text-[#9E6710]">{st.mean_break_7d_pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Paginated Block Explorer */}
          <div className="mm-card rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E1E8E2] bg-[#F7F9F6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#14241D]">Block-Level Spatial Explorer</h3>
                <p className="text-xs text-[#61746A]">
                  {blocksPage ? `${blocksPage.total.toLocaleString()} matching blocks` : 'Loading...'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#61746A] absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder="Search block / ID..."
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#C8D4CA] text-xs w-44 focus:outline-none focus:ring-2 focus:ring-[#174B37]"
                  />
                </div>
                <select
                  value={filterState}
                  onChange={(e) => { setFilterState(e.target.value); setPage(1); }}
                  className="text-xs bg-white border border-[#C8D4CA] rounded-xl px-2.5 py-1.5"
                >
                  <option value="">All States</option>
                  {states.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select
                  value={filterRisk}
                  onChange={(e) => { setFilterRisk(e.target.value); setPage(1); }}
                  className="text-xs bg-white border border-[#C8D4CA] rounded-xl px-2.5 py-1.5"
                >
                  <option value="ALL">All Alerts</option>
                  <option value="RED">RED</option>
                  <option value="ORANGE">ORANGE</option>
                  <option value="YELLOW">YELLOW</option>
                  <option value="GREEN">GREEN</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                  <tr>
                    <th className="py-2.5 px-4">Block ID</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-3">Onset 7d</th>
                    <th className="py-2.5 px-3">Onset 14d</th>
                    <th className="py-2.5 px-3">Break 7d</th>
                    <th className="py-2.5 px-3">Break 14d</th>
                    <th className="py-2.5 px-3">Risk Score</th>
                    <th className="py-2.5 px-4">Alert</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {(blocksPage?.items || []).map((b: any) => (
                    <tr key={b.location_id} className="hover:bg-[#F7F9F6]">
                      <td className="py-2.5 px-4 font-mono-num font-bold text-[#14241D]">{b.block_id}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#14241D]">{b.block}</div>
                        <div className="text-[11px] text-[#61746A]">{b.district}, {b.state}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[#3478B9] font-semibold">{b.onset_7d_pct}%</td>
                      <td className="py-2.5 px-3 font-mono-num text-[#3478B9]">{b.onset_14d_pct}%</td>
                      <td className="py-2.5 px-3 font-mono-num text-[#9E6710] font-semibold">{b.break_7d_pct}%</td>
                      <td className="py-2.5 px-3 font-mono-num text-[#9E6710]">{b.break_14d_pct}%</td>
                      <td className="py-2.5 px-3 font-mono-num">{b.combined_risk_score}</td>
                      <td className="py-2.5 px-4">
                        <StatusBadge
                          tone={
                            b.alert_level === 'RED'
                              ? 'danger'
                              : b.alert_level === 'ORANGE' || b.alert_level === 'YELLOW'
                              ? 'amber'
                              : 'forest'
                          }
                        >
                          {b.alert_level}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {blocksPage && (
              <div className="px-5 py-3 border-t border-[#E1E8E2] bg-[#F7F9F6] flex items-center justify-between text-xs">
                <span className="text-[#61746A] font-mono-num">
                  Page {blocksPage.page} / {blocksPage.total_pages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg bg-white border border-[#C8D4CA] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    disabled={page >= blocksPage.total_pages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg bg-white border border-[#C8D4CA] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Audit Trail */}
          <div className="mm-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-extrabold text-[#14241D] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#174B37]" /> Recent Security &amp; Operational Audit Trail
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E1E8E2] text-[10px] font-bold uppercase text-[#61746A]">
                  <tr>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Resource</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-4 font-mono-num font-semibold text-[#14241D]">{l.action}</td>
                      <td className="py-2 pr-4">
                        <StatusBadge tone={l.status === 'success' ? 'forest' : 'danger'}>{l.status}</StatusBadge>
                      </td>
                      <td className="py-2 pr-4 font-mono-num text-[#61746A]">{l.resource || '—'}</td>
                      <td className="py-2 font-mono-num text-[#61746A]">{l.created_at?.slice(0, 19).replace('T', ' ')}</td>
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
