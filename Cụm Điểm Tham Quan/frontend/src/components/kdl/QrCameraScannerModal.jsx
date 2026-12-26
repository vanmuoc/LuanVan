import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';

/**
 * Quét QR vé bằng camera trình duyệt (BarcodeDetector) + ô nhập/dán mã vé dự phòng.
 * Không dùng thư viện quét nặng; nếu trình duyệt không hỗ trợ thì chuyển hẳn sang nhập tay.
 */
export function QrCameraScannerModal({ open, onClose, onDetected, busy = false, error = '' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const lastCodeRef = useRef('');
  const onDetectedRef = useRef(onDetected);
  const [cameraError, setCameraError] = useState('');
  const [manual, setManual] = useState('');

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    let timer = null;
    let detector = null;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia || typeof window.BarcodeDetector !== 'function') {
        setCameraError('Trình duyệt không hỗ trợ quét camera. Hãy nhập mã vé ở ô bên dưới.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        timer = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = String(codes?.[0]?.rawValue || '').trim().toUpperCase();
            if (value && value !== lastCodeRef.current) {
              lastCodeRef.current = value;
              onDetectedRef.current?.(value);
            }
          } catch (_) {
            // Bỏ qua lỗi từng khung hình, khung sau sẽ thử lại.
          }
        }, 600);
      } catch (_) {
        setCameraError('Không mở được camera. Kiểm tra quyền truy cập hoặc nhập mã vé bên dưới.');
      }
    }

    start();
    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      lastCodeRef.current = '';
    };
  }, [open]);

  const submitManual = (event) => {
    event.preventDefault();
    const code = manual.trim().toUpperCase();
    if (!code) return;
    lastCodeRef.current = code;
    onDetected?.(code);
  };

  return (
    <CenterModal open={open} title="Quét mã vé điện tử" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-900">
          <video ref={videoRef} muted playsInline className="h-56 w-full object-cover" />
          <span className="pointer-events-none absolute inset-x-8 inset-y-10 rounded-xl border-2 border-white/80" />
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/85 p-4 text-center text-xs text-white">
              <CameraOff className="w-7 h-7 text-amber-300" />
              {cameraError}
            </div>
          )}
        </div>

        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <Camera className="w-3.5 h-3.5 text-brand-700" />
          Hướng camera vào mã QR trên vé của khách. Hệ thống tự mở đúng đơn khi nhận diện được.
        </p>

        <form onSubmit={submitManual} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <input
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            placeholder="Nhập mã vé: VEDV000001 / VEDTQ000001"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase text-slate-800 focus:border-brand-500 focus:outline-none"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !manual.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Tra vé
          </button>
        </form>

        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
      </div>
    </CenterModal>
  );
}
