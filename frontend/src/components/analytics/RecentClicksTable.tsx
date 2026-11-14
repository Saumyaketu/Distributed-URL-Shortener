import { useState } from "react";
import {
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  Clock,
  Compass,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ClickRecord } from "../../types/url";

type Props = {
  clicks: ClickRecord[];
};

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const getDeviceIcon = (device: string = "") => {
  const d = device.toLowerCase();
  if (d.includes("mobile")) return <Smartphone className="h-3.5 w-3.5 text-sky-500" />;
  if (d.includes("tablet")) return <Tablet className="h-3.5 w-3.5 text-emerald-500" />;
  return <Monitor className="h-3.5 w-3.5 text-indigo-500" />;
};

const RecentClicksTable = ({ clicks = [] }: Props) => {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const filteredClicks = clicks.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.ipAddress && c.ipAddress.toLowerCase().includes(q)) ||
      (c.referrer && c.referrer.toLowerCase().includes(q)) ||
      (c.browser && c.browser.toLowerCase().includes(q)) ||
      (c.os && c.os.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredClicks.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageItems = filteredClicks.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
      {/* Header & Search */}
      <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Recent Visits Stream</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-mono">
              {filteredClicks.length} logged
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Real-time inbound telemetry logs</p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search IP, browser, source..."
            className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200/60">
            <tr>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Visitor / IP</th>
              <th className="py-3 px-4">Environment</th>
              <th className="py-3 px-4">Browser</th>
              <th className="py-3 px-4">Referrer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  {clicks.length === 0
                    ? "No clicks recorded for this URL yet."
                    : "No visits match your search criteria."}
                </td>
              </tr>
            ) : (
              pageItems.map((click, idx) => (
                <tr
                  key={click._id || idx}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  {/* Timestamp */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium">{formatTimeAgo(click.clickedAt)}</span>
                      <span className="text-[10px] text-slate-400 hidden lg:inline">
                        ({new Date(click.clickedAt).toLocaleTimeString()})
                      </span>
                    </div>
                  </td>

                  {/* IP Address */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-mono text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/60 text-[11px]">
                      {click.ipAddress || "Anonymous"}
                    </span>
                  </td>

                  {/* Environment: Device & OS */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-slate-700 font-medium">
                      {getDeviceIcon(click.device)}
                      <span>{click.os || "Unknown OS"}</span>
                      <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                        {click.device || "Desktop"}
                      </span>
                    </div>
                  </td>

                  {/* Browser */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-medium text-slate-800">
                      {click.browser || "Unknown"}
                    </span>
                  </td>

                  {/* Referrer */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        click.referrer && click.referrer.toLowerCase() !== "direct"
                          ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                          : "bg-slate-100 text-slate-600 border border-slate-200/60"
                      }`}
                    >
                      {click.referrer && click.referrer.toLowerCase() !== "direct" ? (
                        <Globe className="h-3 w-3" />
                      ) : (
                        <Compass className="h-3 w-3" />
                      )}
                      <span className="truncate max-w-[150px]">{click.referrer || "Direct"}</span>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 bg-slate-50/30">
          <span>
            Showing <strong className="text-slate-800">{startIndex + 1}</strong> to{" "}
            <strong className="text-slate-800">
              {Math.min(startIndex + itemsPerPage, filteredClicks.length)}
            </strong>{" "}
            of <strong className="text-slate-800">{filteredClicks.length}</strong> events
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium text-slate-700">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Next Page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecentClicksTable;
