import { Link2, MousePointerClick, CheckCircle2, AlertTriangle, ArrowUpRight } from "lucide-react";

type Props = {
  totalUrls: number;
  totalClicks: number;
  activeUrls: number;
  expiredUrls: number;
  topPerformingUrl?: {
    shortCode: string;
    clicks: number;
    originalUrl: string;
  } | null;
};

const OverviewStatsCards = ({
  totalUrls,
  totalClicks,
  activeUrls,
  expiredUrls,
  topPerformingUrl,
}: Props) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* 1. Total URLs */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Total Short Links
          </span>
          <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Link2 className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tracking-tight">
            {totalUrls}
          </span>
          <span className="text-xs text-slate-400 font-medium">registered</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
          Distributed across KGS & Bloom filter
        </p>
      </div>

      {/* 2. Total Clicks */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Total Traffic / Clicks
          </span>
          <div className="h-8 w-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
            <MousePointerClick className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tracking-tight">
            {totalClicks}
          </span>
          <span className="text-xs text-slate-400 font-medium">all-time clicks</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-500"></span>
          Cached via Redis with 0ms fast-path
        </p>
      </div>

      {/* 3. Active Links */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Active vs Expired
          </span>
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tracking-tight">
            {activeUrls}
          </span>
          <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
            {totalUrls > 0 ? Math.round((activeUrls / totalUrls) * 100) : 0}% active
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
          {expiredUrls > 0 ? (
            <span className="text-amber-600 font-medium flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> {expiredUrls} tombstoned
            </span>
          ) : (
            <span className="text-slate-500">0 expired links</span>
          )}
        </p>
      </div>

      {/* 4. Top Performing Link */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Top Performing Link
          </span>
          <div className="h-8 w-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        {topPerformingUrl && topPerformingUrl.clicks > 0 ? (
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 font-mono tracking-tight">
                /{topPerformingUrl.shortCode}
              </span>
              <span className="text-xs text-purple-600 font-bold bg-purple-50 px-1.5 py-0.5 rounded">
                {topPerformingUrl.clicks} clicks
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate mt-2" title={topPerformingUrl.originalUrl}>
              {topPerformingUrl.originalUrl}
            </p>
          </div>
        ) : (
          <div>
            <span className="text-base font-semibold text-slate-400">None yet</span>
            <p className="text-[11px] text-slate-400 mt-2">
              Share links to see top performers
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewStatsCards;
