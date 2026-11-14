import { QRCodeCanvas } from "qrcode.react";
import { Download, Copy, X, QrCode } from "lucide-react";
import toast from "react-hot-toast";

type Props = {
  url: string | null;
  shortCode: string;
  onClose: () => void;
};

const QrCodeModal = ({ url, shortCode, onClose }: Props) => {
  if (!url) return null;

  const downloadQRCode = () => {
    const canvas = document.getElementById(
      "link-qr-canvas",
    ) as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas
        .toDataURL("image/png")
        .replace("image/png", "image/octet-stream");

      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `qr-${shortCode || "shorturl"}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      toast.success("QR code downloaded!");
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(url);
    toast.success("Short URL copied to clipboard!");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-sm w-full p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-5">
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 leading-tight">
              Shareable QR Code
            </h3>
            <p className="text-xs text-slate-500 font-mono">/{shortCode}</p>
          </div>
        </div>

        {/* QR Code Canvas */}
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200/80 rounded-xl mb-4">
          <div className="p-3 bg-white rounded-xl shadow-xs border border-slate-100">
            <QRCodeCanvas
              id="link-qr-canvas"
              value={url}
              size={200}
              level="H"
              includeMargin={true}
            />
          </div>
          <span className="text-xs text-slate-500 break-all text-center mt-3 max-w-[240px] font-mono">
            {url}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5">
          <button
            onClick={downloadQRCode}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-sm hover:shadow transition-all"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
          <button
            onClick={copyLink}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all"
            title="Copy URL"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
        </div>
      </div>
    </div>
  );
};

export default QrCodeModal;
