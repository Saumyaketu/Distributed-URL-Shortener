import { Link } from "react-router-dom";
import { Clock, Home } from "lucide-react";

const LinkExpiredPage = () => {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-slate-200/80 max-w-md w-full text-center space-y-6">
        <div className="w-16 h-16 bg-amber-50 rounded-2xl border border-amber-200/80 flex items-center justify-center mx-auto text-amber-600">
          <Clock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            Tombstone Active (Redis 24h)
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight pt-2">
            This Short Link Has Expired
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
            The link creator configured an expiration date that has elapsed. Subsequent requests are safely tombstoned in cache.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-sm transition-all"
          >
            <Home className="w-4 h-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LinkExpiredPage;
