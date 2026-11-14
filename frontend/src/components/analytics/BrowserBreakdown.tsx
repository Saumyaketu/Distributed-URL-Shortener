import { useState } from "react";
import { Laptop, Globe2 } from "lucide-react";

type Props = {
  browsers: { browser: string; count: number }[];
  operatingSystems?: { os: string; count: number }[];
};

const BrowserBreakdown = ({ browsers = [], operatingSystems = [] }: Props) => {
  const [tab, setTab] = useState<"browsers" | "os">("browsers");

  const activeList = tab === "browsers" ? browsers : operatingSystems;
  const total = activeList.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {tab === "browsers" ? "Browser Share" : "Operating Systems"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Client environment telemetry</p>
          </div>

          {/* Toggle pill */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/60 text-xs">
            <button
              type="button"
              onClick={() => setTab("browsers")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                tab === "browsers"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Browsers
            </button>
            <button
              type="button"
              onClick={() => setTab("os")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                tab === "os"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              OS
            </button>
          </div>
        </div>

        {activeList.length === 0 || total === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            No {tab === "browsers" ? "browser" : "operating system"} data captured yet.
          </div>
        ) : (
          <div className="space-y-4">
            {activeList.map((item, idx) => {
              const label =
                tab === "browsers"
                  ? (item as any).browser || "Unknown"
                  : (item as any).os || "Unknown";
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;

              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-700">
                      {tab === "browsers" ? (
                        <Globe2 className="h-4 w-4 text-indigo-500" />
                      ) : (
                        <Laptop className="h-4 w-4 text-sky-500" />
                      )}
                      <span>{label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-normal">{item.count} hits</span>
                      <span className="font-semibold text-slate-900 w-8 text-right font-mono">
                        {pct}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        tab === "browsers" ? "bg-indigo-600" : "bg-sky-500"
                      }`}
                      style={{ width: `${Math.max(pct, item.count > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Dominant {tab === "browsers" ? "Browser" : "OS"}:</span>
          <span className="font-semibold text-slate-800">
            {tab === "browsers"
              ? (activeList[0] as any)?.browser || "N/A"
              : (activeList[0] as any)?.os || "N/A"}
          </span>
        </div>
      )}
    </div>
  );
};

export default BrowserBreakdown;
