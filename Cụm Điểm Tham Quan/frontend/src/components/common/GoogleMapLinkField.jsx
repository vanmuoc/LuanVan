import { CheckCircle2, AlertCircle, ExternalLink, MapPin, Search } from 'lucide-react';
import {
  buildGoogleMapsLookupUrl,
  extractGoogleMapsInput,
  inspectGoogleMapsUrl,
} from '../../utils/googleMaps';

/**
 * Ô nhập đường dẫn vị trí Google Maps tối giản (không nhúng iframe),
 * hỗ trợ mở nhanh Google Maps theo địa chỉ / Xã / Tỉnh đã chọn để lấy liên kết chia sẻ.
 */
export function GoogleMapLinkField({
  value,
  onChange,
  dcMota = '',
  xaTen = '',
  thTen = '',
  fallbackUrl = '',
  label = 'Đường dẫn vị trí trên Google Maps *',
  required = true,
}) {
  const verdict = inspectGoogleMapsUrl(value);
  const lookupUrl = buildGoogleMapsLookupUrl({ dcMota, xaTen, thTen, fallbackUrl });

  const handleInputChange = (e) => {
    const next = extractGoogleMapsInput(e.target.value);
    onChange?.(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-accent-500 shrink-0" />
          <span>{label}</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={lookupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Mở Google Maps tìm địa chỉ</span>
          </a>

          {verdict.status === 'valid' && (
            <a
              href={verdict.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
            >
              <span>Mở kiểm tra liên kết</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <input
        type="url"
        required={required}
        value={value || ''}
        onChange={handleInputChange}
        placeholder="VD: https://maps.app.goo.gl/... hoặc https://www.google.com/maps/place/..."
        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
          verdict.status === 'invalid' || verdict.status === 'embed'
            ? 'border-rose-400 focus:ring-rose-500'
            : 'border-slate-300 focus:ring-brand-500'
        }`}
      />

      {verdict.status === 'empty' && (
        <p className="text-xs text-slate-500">
          Hướng dẫn: Mở Google Maps → tìm đúng vị trí Khu du lịch → bấm <strong>Chia sẻ</strong> →{' '}
          <strong>Sao chép liên kết</strong> rồi dán vào ô trên.
        </p>
      )}

      {verdict.status === 'valid' && (
        <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Đã nhận diện đường dẫn Google Maps hợp lệ.</span>
        </p>
      )}

      {(verdict.status === 'invalid' || verdict.status === 'embed') && (
        <p className="text-xs font-medium text-rose-600 inline-flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{verdict.message}</span>
        </p>
      )}
    </div>
  );
}
