const GOOGLE_MAPS_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'google.com.vn',
  'www.google.com.vn',
]);

const LEGACY_COORDS_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

export function extractGoogleMapsInput(raw) {
  const s = String(raw ?? '').trim();
  if (!/<iframe\b/i.test(s)) return s;
  const m = s.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  return m ? m[1].replace(/&amp;/gi, '&').trim() : s;
}

export function inspectGoogleMapsUrl(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { status: 'empty', url: '', message: '' };

  if (/<iframe\b/i.test(trimmed) && !/\bsrc\s*=\s*["'][^"']+["']/i.test(trimmed)) {
    return {
      status: 'invalid',
      url: trimmed,
      message: 'Mã HTML không hợp lệ; vui lòng sao chép liên kết chia sẻ trên Google Maps.',
    };
  }

  const candidate = extractGoogleMapsInput(trimmed);
  if (candidate.length > 2000) {
    return {
      status: 'invalid',
      url: candidate,
      message: 'Đường dẫn Google Maps không được vượt quá 2000 ký tự.',
    };
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      status: 'invalid',
      url: candidate,
      message: 'Vui lòng dán đúng liên kết Google Maps (ví dụ: https://maps.app.goo.gl/... hoặc https://www.google.com/maps/...).',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      status: 'invalid',
      url: candidate,
      message: 'Đường dẫn Google Maps phải bắt đầu bằng https:// hoặc http://.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname || '/';

  if (/^\/maps\/embed\b/i.test(pathname)) {
    return {
      status: 'embed',
      url: candidate,
      message: 'Không dùng đường dẫn nhúng (/maps/embed). Hãy mở Google Maps → Chia sẻ → Sao chép liên kết.',
    };
  }

  const validHost =
    (host === 'maps.app.goo.gl' && pathname.length > 1) ||
    (host === 'goo.gl' && /^\/maps\/[^/]+/i.test(pathname)) ||
    host === 'maps.google.com' ||
    host === 'maps.google.com.vn' ||
    (GOOGLE_MAPS_HOSTS.has(host) && (pathname === '/maps' || pathname.startsWith('/maps/')));

  if (!validHost) {
    return {
      status: 'invalid',
      url: candidate,
      message: 'Chỉ chấp nhận đường dẫn chính thức từ Google Maps (maps.app.goo.gl hoặc google.com/maps).',
    };
  }

  return { status: 'valid', url: candidate, message: '' };
}

/**
 * Chuẩn hóa giá trị `*_gps` thành href an toàn mở tab mới Google Maps (chống XSS tuyệt đối).
 * Tương thích ngược với dữ liệu tọa độ cũ 'lat,lng' nếu DB chưa chạy migration 002.
 */
export function resolveGoogleMapsUrl(raw) {
  const verdict = inspectGoogleMapsUrl(raw);
  if (verdict.status === 'valid') return verdict.url;

  const s = String(raw ?? '').trim();
  const m = s.match(LEGACY_COORDS_RE);
  if (m) {
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return `https://www.google.com/maps?q=${lat},${lng}`;
    }
  }
  return null;
}

export function buildGoogleMapsLookupUrl({ dcMota, xaTen, thTen, fallbackUrl } = {}) {
  const detail = String(dcMota ?? '').trim();
  const ward = String(xaTen ?? '').trim();
  const province = String(thTen ?? '').trim();

  if (detail) {
    const query = [detail, ward, province, 'Việt Nam'].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  const fb = resolveGoogleMapsUrl(fallbackUrl);
  if (fb) return fb;

  if (ward || province) {
    const query = [ward, province, 'Việt Nam'].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  return 'https://www.google.com/maps';
}
