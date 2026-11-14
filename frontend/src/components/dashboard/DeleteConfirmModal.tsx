import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

type Props = {
  isOpen: boolean;
  shortCode: string;
  originalUrl: string;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
};

const DeleteConfirmModal = ({
  isOpen,
  shortCode,
  originalUrl,
  onClose,
  onConfirm,
  isDeleting,
}: Props) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-sm w-full p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 leading-tight">
              Delete Short Link
            </h3>
            <p className="text-xs text-slate-500 font-mono">/{shortCode}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 mb-3 leading-relaxed">
          Are you sure you want to permanently delete this short link?
        </p>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 mb-5 text-xs text-slate-500 truncate font-mono">
          {originalUrl}
        </div>

        <p className="text-[11px] text-rose-600 font-medium mb-5">
          This will purge the key from Redis cache and immediately disable redirection for any active users.
        </p>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            {isDeleting ? (
              <Loader2 className="animate-spin h-4 w-4" />
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Delete Link
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;
