import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  MousePointerClick,
  Users,
  Compass,
  MonitorSmartphone,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  Download,
  Loader2,
  Clock,
  Globe,
  Infinity as InfinityIcon,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import { getUrlAnalytics } from "../services/analytics.service";
import type { AnalyticsResponse, ClickRecord } from "../types/url";

import DailyClicksChart from "../components/analytics/DailyClicksChart";
import ReferrerBreakdown from "../components/analytics/ReferrerBreakdown";
import DeviceBreakdown from "../components/analytics/DeviceBreakdown";
import BrowserBreakdown from "../components/analytics/BrowserBreakdown";
import RecentClicksTable from "../components/analytics/RecentClicksTable";
import QrCodeModal from "../components/dashboard/QrCodeModal";

const getHostFromUrl = (urlStr: string) => {
  try {
    const url = new URL(urlStr);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return urlStr;
  }
};

const AnalyticsPage = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const baseUrl = import.meta.env.VITE_BASE_URL || window.location.origin;

  const fetchAnalytics = async (showToast = false) => {
    try {
      if (!id) return;
      if (showToast) setIsRefreshing(true);
      const res = await getUrlAnalytics(id);
      setData(res);
      if (showToast) toast.success("Telemetry refreshed!");
    } catch (err) {
      console.error("Failed to fetch analytics", err);
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [id]);

  const shortCode = data?.url?.shortCode || "";
  const fullShortUrl = `${baseUrl}/${shortCode}`;
  const originalUrl = data?.url?.originalUrl || "";
  const host = getHostFromUrl(originalUrl);

  const copyShortUrl = () => {
    navigator.clipboard.writeText(fullShortUrl);
    setCopied(true);
    toast.success("Short URL copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const exportClickLogsCsv = () => {
    const clicks: ClickRecord[] = data?.analytics?.recentClicks || [];
    if (clicks.length === 0) {
      toast.error("No click events recorded to export");
      return;
    }

    const headers = ["Timestamp", "IP Address", "Device", "OS", "Browser", "Referrer"];
    const rows = clicks.map((c) => [
      new Date(c.clickedAt).toISOString(),
      `"${c.ipAddress || "Anonymous"}"`,
      c.device || "Desktop",
      `"${c.os || "Unknown"}"`,
      `"${c.browser || "Unknown"}"`,
      `"${(c.referrer || "Direct").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `click_telemetry_${shortCode}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported click audit logs to CSV");
  };

  const getExpirationStatus = (expiresAt: string | null | undefined) => {
    if (!expiresAt) {
      return {
        label: "Permanent",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200/80",
        icon: <InfinityIcon className="h-3 w-3" />,
      };
    }

    const now = new Date();
    const expDate = new Date(expiresAt);

    if (now > expDate) {
      return {
        label: "Expired (Tombstone)",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
        icon: <AlertCircle className="h-3 w-3" />,
      };
    }

    const diffHours = (expDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours < 24) {
      return {
        label: `Expires in ${Math.max(1, Math.round(diffHours))}h`,
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
        icon: <Clock className="h-3 w-3" />,
      };
    }

    const diffDays = Math.round(diffHours / 24);
    return {
      label: `Expires in ${diffDays}d`,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      icon: <Check className="h-3 w-3" />,
    };
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin h-9 w-9 text-indigo-500 mb-3" />
        <p className="text-xs font-semibold text-slate-500">
          Loading detailed click analytics...
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-2">URL Telemetry Not Found</h2>
        <p className="text-xs text-slate-500 mb-6">
          The requested URL does not exist or you do not have permission to view its analytics.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 bg-slate-900 text-white rounded-xl"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const { totalClicks = 0, uniqueVisitors = 0, topReferrers = [], deviceBreakdown = [], browserBreakdown = [], osBreakdown = [], dailyClicks = [], recentClicks = [] } = data.analytics || {};
  const status = getExpirationStatus(data.url?.expiresAt);

  const topReferrer = topReferrers[0]?.source || "Direct / None";
  const primaryDevice = deviceBreakdown.reduce(
    (max: { device: string; count: number }, cur: { device: string; count: number }) => (cur.count > max.count ? cur : max),
    deviceBreakdown[0] || { device: "Desktop", count: 0 },
  ).device;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Top Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <button
            onClick={() => fetchAnalytics(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
            title="Refresh analytics data"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={exportClickLogsCsv}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
            title="Download CSV audit log"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* URL Hero Banner Card */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Domain Avatar & URL details */}
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
              <img
                src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`}
                alt={host}
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
                className="h-6 w-6 object-contain"
              />
              <Globe className="h-5 w-5 text-slate-400" />
            </div>

            <div className="space-y-1.5 overflow-hidden">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  /{shortCode}
                </span>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border ${status.badgeClass}`}
                >
                  {status.icon}
                  <span>{status.label}</span>
                </span>

                <span className="text-xs text-slate-400">
                  Created on {new Date(data.url?.createdAt).toLocaleDateString()}
                </span>
              </div>

              {/* Destination URL */}
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="font-medium text-slate-400">Target:</span>
                <a
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-indigo-600 hover:text-indigo-800 hover:underline truncate max-w-lg inline-flex items-center gap-1"
                  title={originalUrl}
                >
                  {originalUrl}
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Quick Share / Copy Toolbar */}
          <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
            <button
              onClick={copyShortUrl}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                copied
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-2xs"
                  : "bg-slate-900 text-white hover:bg-slate-800 border-transparent shadow-xs"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Link
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Short URL
                </>
              )}
            </button>

            <button
              onClick={() => setIsQrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 rounded-xl text-xs font-semibold transition-colors"
              title="Show QR Code"
            >
              <QrCode className="h-3.5 w-3.5 text-slate-500" />
              QR Code
            </button>

            <a
              href={fullShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-xl text-xs font-semibold transition-colors"
              title="Test Redirection Link"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Test Link
            </a>
          </div>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Clicks */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Total Clicks
            </span>
            <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono tracking-tight">
              {totalClicks}
            </span>
            <span className="text-xs text-slate-400 font-medium">events</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Processed via fast-path Redis cache & Bloom filter
          </p>
        </div>

        {/* Unique Visitors */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Unique Visitors
            </span>
            <div className="h-8 w-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono tracking-tight">
              {uniqueVisitors}
            </span>
            <span className="text-xs text-sky-600 font-semibold bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100">
              {totalClicks > 0 ? Math.round((uniqueVisitors / totalClicks) * 100) : 0}% unique
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Distinct IP origin addresses recorded
          </p>
        </div>

        {/* Top Channel */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Top Referrer
            </span>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Compass className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900 truncate max-w-[170px]" title={topReferrer}>
              {topReferrer}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {topReferrers[0]?.count || 0} visits from this source
          </p>
        </div>

        {/* Primary Device */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Primary Device
            </span>
            <div className="h-8 w-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <MonitorSmartphone className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900 capitalize">
              {primaryDevice}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Leading hardware category
          </p>
        </div>
      </div>

      {/* Daily Clicks Chart */}
      <DailyClicksChart
        data={dailyClicks}
        title="Clicks Over Time"
        subtitle={`Daily traffic history for /${shortCode}`}
      />

      {/* Telemetry Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ReferrerBreakdown data={topReferrers} />
        <DeviceBreakdown data={deviceBreakdown} />
        <BrowserBreakdown browsers={browserBreakdown} operatingSystems={osBreakdown} />
      </div>

      {/* Real-time Visit Stream Audit Log */}
      <RecentClicksTable clicks={recentClicks} />

      {/* QR Code Modal */}
      <QrCodeModal
        url={isQrOpen ? fullShortUrl : null}
        shortCode={shortCode}
        onClose={() => setIsQrOpen(false)}
      />
    </div>
  );
};

export default AnalyticsPage;
