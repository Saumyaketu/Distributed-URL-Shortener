import { Link } from "react-router-dom";
import {
  Link2,
  Zap,
  ShieldCheck,
  Activity,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

const Hero = () => {
  return (
    <section className="pt-20 pb-16 lg:pt-28 lg:pb-24 text-center">
      {/* Top Architecture Pill */}
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold mb-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600"></span>
        </span>
        <span>Distributed Architecture • KGS • Redis Cache • Bloom Filter</span>
      </div>

      {/* Main Title */}
      <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-[1.15] mb-6">
        High-Performance URL Engine with{" "}
        <span className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-600 bg-clip-text text-transparent">
          Real-Time Telemetry
        </span>
      </h1>

      {/* Subtitle */}
      <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
        Shorten URLs at scale with atomic Key Generation Service (KGS), sub-millisecond Redis caching, negative tombstone defense against cache penetration, and in-depth analytics.
      </p>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row justify-center items-center gap-3.5 mb-16">
        <Link
          to="/register"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all"
        >
          Get Started Free
          <ArrowRight className="h-4 w-4" />
        </Link>

        <a
          href="https://github.com/Saumyaketu/Distributed-URL-Shortener"
          target="_blank"
          rel="noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 rounded-xl text-sm font-semibold shadow-2xs transition-all"
        >
          <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
            <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          View on GitHub
        </a>
      </div>

      {/* Architecture Highlights Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto p-4 bg-white/70 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-xs mb-16 text-left">
        <div className="p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Lookup Latency
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">&lt; 1ms</div>
          <p className="text-[11px] text-slate-400 mt-0.5">In-memory Redis cache</p>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Bloom Filter
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">0% False Neg</div>
          <p className="text-[11px] text-slate-400 mt-0.5">DDoS & penetration guard</p>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Link2 className="h-3.5 w-3.5 text-indigo-500" />
            Key Pool (KGS)
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">Atomic Range</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Zero ID collisions</p>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Activity className="h-3.5 w-3.5 text-sky-500" />
            Telemetry
          </div>
          <div className="text-xl font-bold font-mono text-slate-900">Real-Time</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Device, OS & referrers</p>
        </div>
      </div>

      {/* Simulated Live Product Card Mockup */}
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-xl overflow-hidden text-left p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-rose-400"></span>
            <span className="h-3 w-3 rounded-full bg-amber-400"></span>
            <span className="h-3 w-3 rounded-full bg-emerald-400"></span>
            <span className="text-xs text-slate-400 font-mono ml-2">urlshortener.internal/analytics/preview</span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Live Telemetry Engine
          </span>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/60 mb-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-base font-bold text-indigo-600">
              urlshortener.local/knKGBra
              <ExternalLink className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs text-slate-500 font-mono truncate max-w-sm sm:max-w-md mt-1">
              https://deepmind.google/technologies/gemini/research-paper.pdf
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-lg font-bold font-mono text-slate-900">14,290</span>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Clicks</p>
            </div>
            <div className="h-8 w-px bg-slate-200"></div>
            <div className="text-right">
              <span className="text-lg font-bold font-mono text-emerald-600">0.29ms</span>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Avg Latency</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-lg bg-indigo-50/50 border border-indigo-100">
            <span className="text-xs font-semibold text-indigo-900 block font-mono">68% Desktop</span>
            <span className="text-[10px] text-indigo-600">Leading Hardware</span>
          </div>
          <div className="p-3 rounded-lg bg-sky-50/50 border border-sky-100">
            <span className="text-xs font-semibold text-sky-900 block font-mono">Google (54%)</span>
            <span className="text-[10px] text-sky-600">Primary Channel</span>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100">
            <span className="text-xs font-semibold text-emerald-900 block font-mono">10,812 Unique</span>
            <span className="text-[10px] text-emerald-600">Distinct IP Visitors</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
