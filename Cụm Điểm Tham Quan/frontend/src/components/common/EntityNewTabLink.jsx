import { ExternalLink } from 'lucide-react';

// Mở đúng trang chi tiết KDL / Dịch vụ / Điểm tham quan ở Tab mới (không lộ *_ma lên URL, tự gắn ngữ cảnh preview khi mở từ Dashboard KDL/Sàn)
export function EntityNewTabLink({ type = 'kdl', slug, label, className = '', showIcon = true, onClick }) {
  if (!label) return null;
  const prefix =
    type === 'dich-vu' ? '/dich-vu' : type === 'diem-tham-quan' ? '/diem-tham-quan' : '/khu-du-lich';
  const curPath = typeof window !== 'undefined' ? window.location.pathname : '';
  const previewQuery = curPath.startsWith('/admin')
    ? '?preview=san'
    : curPath.startsWith('/kdl')
      ? '?preview=kdl'
      : '';
  const href = slug ? `${prefix}/${encodeURIComponent(slug)}${previewQuery}` : prefix;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex items-center gap-1 font-medium text-brand-700 hover:text-ocean-600 hover:underline transition ${className}`}
      title={`Mở "${label}" trong tab mới`}
    >
      <span>{label}</span>
      {showIcon && <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />}
    </a>
  );
}
