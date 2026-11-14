import { Globe, Compass } from "lucide-react";

type Referrer = {
  source: string;
  count: number;
};

const formatReferrerLabel = (rawSource: string) => {
  if (!rawSource || rawSource.toLowerCase() === "direct") return "Direct / None";
  try {
    const url = new URL(rawSource);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return rawSource;
  }
};

const ReferrerBreakdown = ({ data }: { data: Referrer[] }) => {
  const total = data.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-semibold text-slate-900">Top Referrers</h2>
          <span className="text-xs text-slate-500 font-medium">{data.length} sources</span>
        </div>
        <p className="text-xs text-slate-500 mb-6">Inbound channels directing traffic</p>

        {data.length === 0 || total === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            No inbound referrer channels recorded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((item, idx) => {
              const label = formatReferrerLabel(item.source);
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              const isDirect = label.includes("Direct");

              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-700 truncate max-w-[200px]">
                      {isDirect ? (
                        <Compass className="h-4 w-4 text-slate-400 shrink-0" />
                      ) : (
                        <Globe className="h-4 w-4 text-indigo-500 shrink-0" />
                      )}
                      <span className="truncate" title={item.source}>{label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-normal">{item.count} clicks</span>
                      <span className="font-semibold text-slate-900 w-8 text-right font-mono">
                        {pct}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isDirect ? "bg-slate-400" : "bg-indigo-500"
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
          <span>Top Channel:</span>
          <span className="font-semibold text-slate-800">
            {formatReferrerLabel(data[0]?.source || "N/A")}
          </span>
        </div>
      )}
    </div>
  );
};

export default ReferrerBreakdown;
