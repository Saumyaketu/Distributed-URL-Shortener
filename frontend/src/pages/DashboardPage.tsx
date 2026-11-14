import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Link2,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  BarChart3,
  QrCode,
  Edit3,
  Loader2,
  Search,
  Plus,
  Clock,
  Infinity as InfinityIcon,
  Globe,
  Download,
  AlertCircle,
  Calendar,
  MousePointerClick,
  Layers,
  Activity,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";

import { createUrl, getUserUrls, deleteUrl } from "../services/url.service";
import { getOverviewAnalytics } from "../services/analytics.service";
import type { Url, OverviewAnalytics } from "../types/url";

import OverviewStatsCards from "../components/analytics/OverviewStatsCards";
import DailyClicksChart from "../components/analytics/DailyClicksChart";
import DeviceBreakdown from "../components/analytics/DeviceBreakdown";
import ReferrerBreakdown from "../components/analytics/ReferrerBreakdown";
import BrowserBreakdown from "../components/analytics/BrowserBreakdown";
import QrCodeModal from "../components/dashboard/QrCodeModal";
import EditUrlModal from "../components/dashboard/EditUrlModal";
import DeleteConfirmModal from "../components/dashboard/DeleteConfirmModal";

type FilterStatus = "all" | "active" | "expiring" | "expired";
type SortOption = "newest" | "clicks" | "oldest";
type DashboardView = "links" | "analytics";

const getHostFromUrl = (urlStr: string) => {
  try {
    const url = new URL(urlStr);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return urlStr;
  }
};

const DashboardPage = () => {
  const [urls, setUrls] = useState<Url[]>([]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewAnalytics | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardView>("links");

  // Create URL Form state
  const [newUrl, setNewUrl] = useState("");
  const [expirationPreset, setExpirationPreset] = useState<string>("never");
  const [customExpiresAt, setCustomExpiresAt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createdUrlData, setCreatedUrlData] = useState<Url | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  // Copy feedback state (keyed by shortCode)
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modals state
  const [qrModalItem, setQrModalItem] = useState<{ url: string; shortCode: string } | null>(null);
  const [editingUrl, setEditingUrl] = useState<Url | null>(null);
  const [deletingUrl, setDeletingUrl] = useState<Url | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const baseUrl = import.meta.env.VITE_BASE_URL || window.location.origin;

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [urlsRes, overviewRes] = await Promise.allSettled([
        getUserUrls(),
        getOverviewAnalytics(),
      ]);

      if (urlsRes.status === "fulfilled" && urlsRes.value.data) {
        setUrls(urlsRes.value.data);
      }
      if (overviewRes.status === "fulfilled" && overviewRes.value) {
        setOverview(overviewRes.value);
      }
    } catch (err) {
      console.error("Failed to load dashboard data", err);
      toast.error("Failed to load your URLs");
    } finally {
      setLoading(false);
    }
  };

  const calculateExpiresAt = (): string | undefined => {
    if (expirationPreset === "never") return undefined;
    if (expirationPreset === "custom") {
      return customExpiresAt ? new Date(customExpiresAt).toISOString() : undefined;
    }

    const now = new Date();
    if (expirationPreset === "24h") {
      now.setHours(now.getHours() + 24);
      return now.toISOString();
    }
    if (expirationPreset === "7d") {
      now.setDate(now.getDate() + 7);
      return now.toISOString();
    }
    if (expirationPreset === "30d") {
      now.setDate(now.getDate() + 30);
      return now.toISOString();
    }
    return undefined;
  };

  const handleCreateUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;

    try {
      setIsSubmitting(true);
      setCreateError("");
      const calculatedExpiry = calculateExpiresAt();

      const response = await createUrl(newUrl, calculatedExpiry);
      toast.success("Short URL created successfully!");

      setNewUrl("");
      setExpirationPreset("never");
      setCustomExpiresAt("");

      // Update local URLs & reload overview
      if (response.data) {
        setCreatedUrlData(response.data);
      }
      await loadDashboardData();
    } catch (err: any) {
      setCreateError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          "Failed to shorten URL",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingUrl) return;

    try {
      setIsDeleting(true);
      await deleteUrl(deletingUrl._id);
      setUrls((prev) => prev.filter((u) => u._id !== deletingUrl._id));
      toast.success("Short link deleted and evicted from cache");
      setDeletingUrl(null);
      // Refresh overview analytics stats
      getOverviewAnalytics().then((res) => setOverview(res)).catch(() => {});
    } catch (err) {
      console.error("Failed to delete URL", err);
      toast.error("Failed to delete URL");
    } finally {
      setIsDeleting(false);
    }
  };

  const copyToClipboard = (shortCode: string) => {
    const fullUrl = `${baseUrl}/${shortCode}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedCode(shortCode);
    toast.success("Copied to clipboard!");
    setTimeout(() => {
      setCopiedCode(null);
    }, 2000);
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setNewUrl(text);
        toast.success("URL pasted!");
      }
    } catch {
      toast.error("Clipboard access denied");
    }
  };

  const exportUrlsToCsv = () => {
    if (urls.length === 0) {
      toast.error("No links to export");
      return;
    }

    const headers = ["Short Code", "Full Short URL", "Original URL", "Clicks", "Created At", "Expires At"];
    const rows = urls.map((u) => [
      u.shortCode,
      `"${baseUrl}/${u.shortCode}"`,
      `"${u.originalUrl.replace(/"/g, '""')}"`,
      u.clickCount || 0,
      new Date(u.createdAt).toISOString(),
      u.expiresAt ? new Date(u.expiresAt).toISOString() : "Permanent",
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `short_urls_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported CSV successfully");
  };

  const getExpirationStatus = (expiresAt: string | null | undefined) => {
    if (!expiresAt) {
      return {
        label: "Permanent",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200/80",
        icon: <InfinityIcon className="h-3 w-3" />,
        isExpired: false,
        isExpiring: false,
      };
    }

    const now = new Date();
    const expDate = new Date(expiresAt);

    if (now > expDate) {
      return {
        label: "Expired",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
        icon: <AlertCircle className="h-3 w-3" />,
        isExpired: true,
        isExpiring: false,
      };
    }

    const diffHours = (expDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours < 24) {
      const hours = Math.max(1, Math.round(diffHours));
      return {
        label: `${hours}h left`,
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
        icon: <Clock className="h-3 w-3" />,
        isExpired: false,
        isExpiring: true,
      };
    }

    const diffDays = Math.round(diffHours / 24);
    return {
      label: `${diffDays}d left`,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      icon: <Check className="h-3 w-3" />,
      isExpired: false,
      isExpiring: false,
    };
  };

  // Filter & sort logic
  const filteredUrls = useMemo(() => {
    return urls
      .filter((url) => {
        // Search
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          url.shortCode.toLowerCase().includes(q) ||
          url.originalUrl.toLowerCase().includes(q);

        if (!matchesQuery) return false;

        // Status filter
        const status = getExpirationStatus(url.expiresAt);
        if (statusFilter === "active") return !status.isExpired;
        if (statusFilter === "expiring") return status.isExpiring;
        if (statusFilter === "expired") return status.isExpired;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "clicks") {
          return (b.clickCount || 0) - (a.clickCount || 0);
        }
        if (sortBy === "oldest") {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        // Default newest
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [urls, searchQuery, statusFilter, sortBy]);

  // Counts for tabs
  const statusCounts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;

    urls.forEach((u) => {
      const st = getExpirationStatus(u.expiresAt);
      if (st.isExpired) expired++;
      else {
        active++;
        if (st.isExpiring) expiring++;
      }
    });

    return { all: urls.length, active, expiring, expired };
  }, [urls]);

  const totalClicksAcrossUrls = useMemo(() => {
    return urls.reduce((sum, u) => sum + (u.clickCount || 0), 0);
  }, [urls]);

  const topPerformingLink = useMemo(() => {
    if (urls.length === 0) return null;
    const sorted = [...urls].sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0));
    return sorted[0]?.clickCount ? {
      shortCode: sorted[0].shortCode,
      clicks: sorted[0].clickCount,
      originalUrl: sorted[0].originalUrl,
    } : null;
  }, [urls]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dashboard & Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create high-speed short links with distributed Bloom filter verification and Redis caching.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200/80 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("links")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "links"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Layers className="h-4 w-4 text-indigo-500" />
            My Links ({urls.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "analytics"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Activity className="h-4 w-4 text-sky-500" />
            Global Analytics
          </button>
        </div>
      </div>

      {/* Top Overview KPI Cards */}
      <OverviewStatsCards
        totalUrls={overview?.totalUrls ?? urls.length}
        totalClicks={overview?.totalClicks ?? totalClicksAcrossUrls}
        activeUrls={overview?.activeUrls ?? statusCounts.active}
        expiredUrls={overview?.expiredUrls ?? statusCounts.expired}
        topPerformingUrl={overview?.topPerformingUrls?.[0] ?? topPerformingLink}
      />

      {/* GLOBAL ANALYTICS VIEW */}
      {activeTab === "analytics" ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Account-Wide Performance
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Cumulative metrics across all your shortened URLs.
            </p>
            <DailyClicksChart
              data={overview?.dailyClicks || []}
              title="All Links Clicks Volume"
              subtitle="Daily traffic aggregated across every link in your account"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ReferrerBreakdown data={overview?.topReferrers || []} />
            <DeviceBreakdown data={overview?.deviceBreakdown || []} />
            <BrowserBreakdown browsers={overview?.browserBreakdown || []} />
          </div>

          {/* Top Performing URLs Table */}
          {overview?.topPerformingUrls && overview.topPerformingUrls.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Highest Converting Links
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Links responsible for the majority of inbound traffic
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200/60 uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Short URL</th>
                      <th className="py-2.5 px-3">Destination</th>
                      <th className="py-2.5 px-3">Clicks</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.topPerformingUrls.map((tu) => (
                      <tr key={tu.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono font-bold text-indigo-600">
                          /{tu.shortCode}
                        </td>
                        <td className="py-3 px-3 text-slate-600 truncate max-w-xs font-mono">
                          {tu.originalUrl}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          {tu.clicks} clicks
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Link
                            to={`/analytics/${tu.id}`}
                            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-semibold text-xs"
                          >
                            View Telemetry
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* MY LINKS VIEW */
        <div className="space-y-8">
          {/* Create Short URL Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Shorten a New Destination URL
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Instant generation powered by atomic KGS key pool and fast-path Redis caching.
            </p>

            <form onSubmit={handleCreateUrl} className="space-y-4">
              <div className="flex flex-col lg:flex-row gap-3">
                {/* Main URL Input */}
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Globe className="h-4 w-4" />
                  </div>
                  <input
                    type="url"
                    required
                    placeholder="https://example.com/very/long/destination/url/to/shorten"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="w-full pl-10 pr-20 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={pasteFromClipboard}
                    className="absolute inset-y-1.5 right-1.5 px-3 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors"
                    title="Paste from clipboard"
                  >
                    Paste
                  </button>
                </div>

                {/* Expiration Preset Selector */}
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 p-1 rounded-xl shrink-0">
                  <span className="text-[11px] font-semibold text-slate-500 px-2 uppercase tracking-wider hidden sm:inline">
                    Expires:
                  </span>
                  {[
                    { key: "never", label: "Never" },
                    { key: "24h", label: "24h" },
                    { key: "7d", label: "7d" },
                    { key: "30d", label: "30d" },
                    { key: "custom", label: "Custom" },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setExpirationPreset(preset.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        expirationPreset === preset.key
                          ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200/80"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || !newUrl}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm hover:shadow transition-all shrink-0 cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="animate-spin h-4 w-4" />
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Shorten Link
                    </>
                  )}
                </button>
              </div>

              {/* Custom Datetime Input if selected */}
              {expirationPreset === "custom" && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center gap-3 animate-in fade-in duration-200">
                  <Calendar className="h-4 w-4 text-indigo-500" />
                  <span className="text-xs font-medium text-slate-600">Select Expiration Date & Time:</span>
                  <input
                    type="datetime-local"
                    value={customExpiresAt}
                    onChange={(e) => setCustomExpiresAt(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                  />
                  <span className="text-[11px] text-slate-400">
                    Links automatically tombstone into Redis upon expiration.
                  </span>
                </div>
              )}

              {createError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}
            </form>

            {/* Instant Created URL Success Banner */}
            {createdUrlData && (
              <div className="mt-5 p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-900">
                      Link ready:{" "}
                      <span className="font-mono text-indigo-700 underline">
                        {baseUrl}/{createdUrlData.shortCode}
                      </span>
                    </p>
                    <p className="text-[11px] text-emerald-700 truncate max-w-md font-mono mt-0.5">
                      Target: {createdUrlData.originalUrl}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => copyToClipboard(createdUrlData.shortCode)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition-all"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </button>
                  <button
                    onClick={() =>
                      setQrModalItem({
                        url: `${baseUrl}/${createdUrlData.shortCode}`,
                        shortCode: createdUrlData.shortCode,
                      })
                    }
                    className="p-1.5 bg-white text-emerald-700 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
                    title="View QR Code"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCreatedUrlData(null)}
                    className="text-xs text-emerald-600 hover:text-emerald-800 px-2 py-1"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Links Management Section */}
          <div className="space-y-4">
            {/* Filter and Control Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
                {[
                  { key: "all", label: "All", count: statusCounts.all },
                  { key: "active", label: "Active", count: statusCounts.active },
                  { key: "expiring", label: "Expiring Soon", count: statusCounts.expiring },
                  { key: "expired", label: "Expired", count: statusCounts.expired },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key as FilterStatus)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      statusFilter === tab.key
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        statusFilter === tab.key
                          ? "bg-slate-700 text-slate-200"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search, Sort & Export */}
              <div className="flex items-center gap-2.5">
                {/* Search Input */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search shortcode or target URL..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-slate-600 bg-slate-100 px-1 rounded"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Sort dropdown */}
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort links by"
                    className="text-xs bg-white border border-slate-200 py-1.5 px-2.5 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="newest">Newest First</option>
                    <option value="clicks">Most Clicks</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                </div>

                {/* Export CSV Button */}
                <button
                  onClick={exportUrlsToCsv}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-lg shadow-2xs transition-colors shrink-0"
                  title="Export URLs to CSV spreadsheet"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            </div>

            {/* Links List */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80">
                <Loader2 className="animate-spin h-8 w-8 text-indigo-500 mb-3" />
                <p className="text-xs text-slate-500 font-medium">
                  Loading your short links & metrics...
                </p>
              </div>
            ) : filteredUrls.length === 0 ? (
              <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center">
                <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-4">
                  <Link2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {urls.length === 0
                    ? "No short links created yet"
                    : "No links match your filter criteria"}
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-6">
                  {urls.length === 0
                    ? "Shorten your first destination link above to begin tracking click telemetry and traffic analytics."
                    : "Try resetting your search query or switching status filters."}
                </p>
                {urls.length > 0 && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredUrls.map((url) => {
                  const status = getExpirationStatus(url.expiresAt);
                  const isCopied = copiedCode === url.shortCode;
                  const host = getHostFromUrl(url.originalUrl);

                  return (
                    <div
                      key={url._id}
                      className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-slate-300 hover:shadow-xs transition-all group"
                    >
                      {/* Left: Favicon, Shortcode & Destination */}
                      <div className="flex items-start gap-3.5 overflow-hidden">
                        {/* Domain Favicon / Avatar */}
                        <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                          <img
                            src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`}
                            alt={host}
                            onError={(e) => {
                              // Fallback if favicon fails
                              (e.target as HTMLElement).style.display = "none";
                            }}
                            className="h-5 w-5 object-contain"
                          />
                          <Globe className="h-4 w-4 text-slate-400" />
                        </div>

                        {/* Link Details */}
                        <div className="space-y-1 overflow-hidden">
                          <div className="flex items-center gap-2 flex-wrap">
                            <a
                              href={`${baseUrl}/${url.shortCode}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-base font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                            >
                              /{url.shortCode}
                              <ExternalLink className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                            </a>

                            {/* Expiration badge */}
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${status.badgeClass}`}
                            >
                              {status.icon}
                              <span>{status.label}</span>
                            </span>

                            {/* Creation date */}
                            <span className="text-[11px] text-slate-400">
                              Created {new Date(url.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Destination URL */}
                          <p
                            className="text-xs text-slate-500 truncate max-w-xl font-mono hover:text-slate-800 transition-colors"
                            title={url.originalUrl}
                          >
                            {url.originalUrl}
                          </p>
                        </div>
                      </div>

                      {/* Right: Metrics & Action Buttons */}
                      <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                        {/* Click Count Badge */}
                        <Link
                          to={`/analytics/${url._id}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 text-slate-700 hover:text-indigo-700 text-xs font-semibold transition-all group/click"
                          title="View detailed click analytics"
                        >
                          <MousePointerClick className="h-3.5 w-3.5 text-indigo-500" />
                          <span className="font-mono">{url.clickCount || 0}</span>
                          <span className="text-slate-400 group-hover/click:text-indigo-500 font-normal">
                            clicks
                          </span>
                        </Link>

                        {/* Action Buttons Toolbar */}
                        <div className="flex items-center gap-1">
                          {/* Copy Short Link */}
                          <button
                            onClick={() => copyToClipboard(url.shortCode)}
                            className={`p-2 rounded-lg border transition-all ${
                              isCopied
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "text-slate-600 hover:bg-slate-100 border-transparent hover:border-slate-200"
                            }`}
                            title="Copy Short URL"
                          >
                            {isCopied ? (
                              <Check className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>

                          {/* QR Code */}
                          <button
                            onClick={() =>
                              setQrModalItem({
                                url: `${baseUrl}/${url.shortCode}`,
                                shortCode: url.shortCode,
                              })
                            }
                            className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-100 transition-all"
                            title="Generate QR Code"
                          >
                            <QrCode className="h-4 w-4" />
                          </button>

                          {/* Detailed Analytics */}
                          <Link
                            to={`/analytics/${url._id}`}
                            className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-100 transition-all"
                            title="View Analytics"
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Link>

                          {/* Edit Destination */}
                          <button
                            onClick={() => setEditingUrl(url)}
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-transparent hover:border-slate-200 transition-all"
                            title="Edit Target Destination"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          {/* Delete Link */}
                          <button
                            onClick={() => setDeletingUrl(url)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-100 transition-all"
                            title="Delete Short Link"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <QrCodeModal
        url={qrModalItem?.url || null}
        shortCode={qrModalItem?.shortCode || ""}
        onClose={() => setQrModalItem(null)}
      />

      <EditUrlModal
        url={editingUrl}
        onClose={() => setEditingUrl(null)}
        onSuccess={(updated) => {
          setUrls((prev) =>
            prev.map((u) => (u._id === updated._id ? { ...u, originalUrl: updated.originalUrl } : u)),
          );
        }}
      />

      <DeleteConfirmModal
        isOpen={!!deletingUrl}
        shortCode={deletingUrl?.shortCode || ""}
        originalUrl={deletingUrl?.originalUrl || ""}
        onClose={() => setDeletingUrl(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default DashboardPage;
