import { useState } from "react";
import { X, Globe, Loader2, Save } from "lucide-react";
import toast from "react-hot-toast";
import { updateUrl } from "../../services/url.service";
import type { Url } from "../../types/url";

type Props = {
  url: Url | null;
  onClose: () => void;
  onSuccess: (updatedUrl: Url) => void;
};

const EditUrlModal = ({ url, onClose, onSuccess }: Props) => {
  if (!url) return null;

  const [destinationUrl, setDestinationUrl] = useState(url.originalUrl);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destinationUrl) {
      setError("Destination URL cannot be empty");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const res = await updateUrl(url._id, destinationUrl);
      toast.success("Destination URL updated & cache evicted!");
      onSuccess(res.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update destination URL");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 leading-tight">
              Edit Destination URL
            </h3>
            <p className="text-xs text-slate-500 font-mono">/{url.shortCode}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Target Destination
            </label>
            <input
              type="url"
              required
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="https://example.com/new-destination"
              className="w-full text-xs sm:text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
            />
            {error && <p className="text-rose-500 text-xs mt-1.5">{error}</p>}
            <p className="text-[11px] text-slate-400 mt-2">
              Note: Updating this URL automatically purges the cached entry in Redis. Subsequent requests will warm the cache with the new destination.
            </p>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
            >
              {submitting ? (
                <Loader2 className="animate-spin h-4 w-4" />
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditUrlModal;
