import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E1E8E2] pb-5">
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#174B37] flex items-center gap-1.5">
          {Icon && <Icon className="h-3.5 w-3.5" />}
          <span>{eyebrow}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14241D]">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-[#61746A]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">{actions}</div>}
    </div>
  );
}

export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: 'forest' | 'rain' | 'amber' | 'danger' | 'neutral';
  children: React.ReactNode;
}) {
  const styles = {
    forest: 'bg-[#EAF4ED] text-[#174B37] border-[#C8DECE]',
    rain: 'bg-[#EBF3FA] text-[#245A8E] border-[#C5DCEF]',
    amber: 'bg-[#FDF4E3] text-[#8F5D10] border-[#F0D4A0]',
    danger: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
    neutral: 'bg-[#F0F4F1] text-[#3B4F45] border-[#DCE4DD]',
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${styles}`}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  subTone = 'neutral',
  icon: Icon,
  iconColor = 'text-[#174B37]',
}: {
  label: string;
  value: string | number;
  sub?: string;
  subTone?: 'forest' | 'rain' | 'amber' | 'danger' | 'neutral';
  icon?: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}) {
  const subCls = {
    forest: 'text-[#174B37]',
    rain: 'text-[#3478B9]',
    amber: 'text-[#9E6710]',
    danger: 'text-[#B42318]',
    neutral: 'text-[#61746A]',
  }[subTone];

  return (
    <div className="mm-card mm-card-hover rounded-2xl p-4 sm:p-5 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#61746A]">{label}</span>
        {Icon && <Icon className={`h-4 w-4 flex-shrink-0 ${iconColor}`} />}
      </div>
      <div className="text-2xl font-extrabold text-[#14241D] font-mono-num">{value}</div>
      {sub && <div className={`text-[11px] font-semibold ${subCls}`}>{sub}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      <div className="h-24 bg-white rounded-2xl border border-[#E1E8E2] animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(Math.min(4, rows + 1))].map((_, i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-[#E1E8E2] animate-pulse" />
        ))}
      </div>
      <div className="h-64 bg-white rounded-2xl border border-[#E1E8E2] animate-pulse" />
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mm-card rounded-2xl p-8 text-center space-y-3 max-w-xl mx-auto my-8">
      <div className="inline-flex p-3 rounded-2xl bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-[#14241D]">Data Temporarily Unavailable</h3>
      <p className="text-xs sm:text-sm text-[#61746A]">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl mm-btn-primary text-xs font-bold cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
