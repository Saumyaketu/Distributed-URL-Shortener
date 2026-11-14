import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Calendar, BarChart3, LineChart } from "lucide-react";

type Props = {
  data: {
    date: string;
    clicks: number;
  }[];
  title?: string;
  subtitle?: string;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const formattedDate = new Date(label).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-lg shadow-xl border border-slate-800 text-xs">
        <p className="text-slate-400 font-medium mb-1">{formattedDate !== "Invalid Date" ? formattedDate : label}</p>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-400"></span>
          <span className="font-semibold text-white">
            {payload[0].value} {payload[0].value === 1 ? "click" : "clicks"}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

const DailyClicksChart = ({
  data,
  title = "Clicks Over Time",
  subtitle = "Aggregated daily traffic volume",
}: Props) => {
  const [chartType, setChartType] = useState<"area" | "bar">("area");

  const totalClicksInPeriod = data.reduce((acc, curr) => acc + curr.clicks, 0);
  const peakDay = data.reduce(
    (max, curr) => (curr.clicks > max.clicks ? curr : max),
    { date: "N/A", clicks: 0 },
  );
  const averagePerDay =
    data.length > 0 ? (totalClicksInPeriod / data.length).toFixed(1) : "0";

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
              {totalClicksInPeriod} total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Controls: Chart Style Toggle & Stat summary */}
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 pr-2 border-r border-slate-200">
            <span>
              Peak: <strong className="text-slate-800 font-semibold">{peakDay.clicks}</strong> clicks
            </span>
            <span>•</span>
            <span>
              Avg: <strong className="text-slate-800 font-semibold">{averagePerDay}</strong>/day
            </span>
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/60">
            <button
              type="button"
              onClick={() => setChartType("area")}
              className={`p-1.5 rounded-md text-xs font-medium transition-all ${
                chartType === "area"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Smooth Area Chart"
            >
              <LineChart className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`p-1.5 rounded-md text-xs font-medium transition-all ${
                chartType === "bar"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Bar Chart"
            >
              <BarChart3 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
          <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
            <Calendar className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No daily click history yet</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            Clicks will be graphed in real-time as visitors access your short links.
          </p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "area" ? (
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="clicksGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickFormatter={(val) => {
                    const parts = val.split("-");
                    return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : val;
                  }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#clicksGradient)"
                  activeDot={{ r: 5, fill: "#4f46e5", stroke: "#ffffff", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickFormatter={(val) => {
                    const parts = val.split("-");
                    return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : val;
                  }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="clicks"
                  fill="#4f46e5"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default DailyClicksChart;
