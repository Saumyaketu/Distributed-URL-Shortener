import { Monitor, Smartphone, Tablet, HelpCircle } from "lucide-react";

type Device = {
  device: string;
  count: number;
};

const getDeviceIcon = (device: string) => {
  const d = device.toLowerCase();
  if (d.includes("mobile") || d.includes("phone")) {
    return <Smartphone className="h-4 w-4 text-sky-500" />;
  }
  if (d.includes("tablet") || d.includes("ipad")) {
    return <Tablet className="h-4 w-4 text-emerald-500" />;
  }
  if (d.includes("desktop") || d.includes("pc") || d.includes("mac")) {
    return <Monitor className="h-4 w-4 text-indigo-500" />;
  }
  return <HelpCircle className="h-4 w-4 text-slate-400" />;
};

const getDeviceColor = (device: string) => {
  const d = device.toLowerCase();
  if (d.includes("mobile")) return "bg-sky-500";
  if (d.includes("tablet")) return "bg-emerald-500";
  return "bg-indigo-600";
};

const DeviceBreakdown = ({ data }: { data: Device[] }) => {
  const total = data.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-semibold text-slate-900">Device Breakdown</h2>
          <span className="text-xs text-slate-500 font-medium">{total} total clicks</span>
        </div>
        <p className="text-xs text-slate-500 mb-6">Distribution across device categories</p>

        {data.length === 0 || total === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            No device telemetry recorded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((item) => {
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              return (
                <div key={item.device} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-700">
                      {getDeviceIcon(item.device)}
                      <span>{item.device}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-normal">{item.count} clicks</span>
                      <span className="font-semibold text-slate-900 w-8 text-right font-mono">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  {/* Progress track */}
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getDeviceColor(item.device)}`}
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
          <span>Primary target:</span>
          <span className="font-semibold text-slate-800">
            {data.reduce((max, cur) => (cur.count > max.count ? cur : max), data[0] || { device: "N/A" }).device}
          </span>
        </div>
      )}
    </div>
  );
};

export default DeviceBreakdown;
