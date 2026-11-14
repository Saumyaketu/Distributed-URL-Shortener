import {
  Database,
  BarChart3,
  Shield,
  TimerReset,
  Layers,
  Zap,
} from "lucide-react";

const features = [
  {
    title: "In-Memory Token Buffer",
    icon: Zap,
    badge: "0ms Fast-Path",
    description:
      "Acquires pre-generated Base-62 short codes directly from local Node.js RAM in under 0.3ms, bypassing network roundtrips.",
  },
  {
    title: "Centralized Key Generation (KGS)",
    icon: Database,
    badge: "Collision-Free",
    description:
      "Atomic range allocations ensure short codes are unique across multiple distributed worker nodes with zero ID overlap.",
  },
  {
    title: "Bloom Filter DDoS Defense",
    icon: Shield,
    badge: "Kirsch-Mitzenmacher",
    description:
      "A 8.38M-bit Bloom filter rejects >99% of malicious non-existent token requests before they ever hit the database.",
  },
  {
    title: "Negative Tombstone Caching",
    icon: Layers,
    badge: "Zero DB Load",
    description:
      "Expired links cache a 24-hour negative tombstone in Redis, completely bypassing MongoDB queries on subsequent hits.",
  },
  {
    title: "Deep Client Telemetry",
    icon: BarChart3,
    badge: "Real-Time",
    description:
      "Comprehensive breakdown of devices, operating systems, browsers, and inbound referrer channels with exportable CSV logs.",
  },
  {
    title: "Sliding Window Rate Limiter",
    icon: TimerReset,
    badge: "Abuse Prevention",
    description:
      "Strict distributed rate limiting powered by Redis prevents abuse, bot spam, and denial-of-service attempts.",
  },
];

const Features = () => {
  return (
    <section className="py-20 border-t border-slate-200/80">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
          Engineered for Scale
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-4 mb-3">
          Production Architecture Built for Extreme Throughput
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Not just a basic URL redirector — an enterprise-grade distributed system designed to handle massive concurrency without database strain.
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature) => {
          const Icon = feature.icon;

          return (
            <div
              key={feature.title}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200/80 text-indigo-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-indigo-50 transition-all">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded font-mono">
                  {feature.badge}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {feature.title}
              </h3>

              <p className="text-xs text-slate-500 leading-relaxed">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Features;
