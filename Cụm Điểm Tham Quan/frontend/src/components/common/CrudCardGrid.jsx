import { Pencil, Trash2 } from 'lucide-react';
import { isMediaPath, resolveMediaUrl } from '../../utils/formatters';

const TONES = {
  brand: { bar: 'from-brand-500 to-brand-700', tile: 'bg-brand-50 text-brand-700 ring-brand-100', hero: 'text-brand-700' },
  ocean: { bar: 'from-ocean-500 to-ocean-700', tile: 'bg-ocean-50 text-ocean-700 ring-ocean-100', hero: 'text-ocean-700' },
  accent: { bar: 'from-accent-500 to-accent-700', tile: 'bg-accent-50 text-accent-700 ring-accent-100', hero: 'text-accent-700' },
};

const ACT = 'inline-flex touch-target items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm';

function valueOf(column, item) {
  if (!column) return '—';
  return column.render ? column.render(item) : item[column.key] ?? '—';
}

/** Ảnh / emoji / chữ cái đầu của tên — dùng cho ô icon nhỏ trên thẻ. */
function Thumb({ raw, title }) {
  if (isMediaPath(raw)) {
    return <img src={resolveMediaUrl(raw)} alt="" loading="lazy" className="h-full w-full object-cover" />;
  }
  if (raw) return <span className="text-xl leading-none">{String(raw).slice(0, 4)}</span>;
  return <span className="text-lg font-black uppercase">{String(title || '?').trim().charAt(0)}</span>;
}

/**
 * Lưới thẻ cho chế độ xem "dạng card" của `CrudSection`.
 * Cột có thể gắn nhãn `card: 'cover' | 'media' | 'hero' | 'badge' | 'desc' | 'wide'`,
 * hoặc khai báo qua prop `card={{ coverKey, heroKey, descKey, badgeKeys, mediaKey }}`.
 */
export function CrudCardGrid({
  items = [],
  columns = [],
  idKey = 'id',
  nameKey,
  card = {},
  tone = 'brand',
  onEdit,
  onDelete,
  rowActions,
}) {
  const flagged = (flag) => columns.find((c) => c.card === flag)?.key;
  const coverKey = card.coverKey ?? flagged('cover');
  const mediaKey = card.mediaKey ?? flagged('media');
  const heroKey = card.heroKey ?? flagged('hero');
  const descKey = card.descKey ?? flagged('desc') ?? columns.find((c) => /_mota$/i.test(c.key))?.key;
  const badgeKeys = card.badgeKeys ?? columns.filter((c) => c.card === 'badge').map((c) => c.key);
  const titleCol = columns.find((c) => c.key === nameKey) || columns[0];
  const heroCol = columns.find((c) => c.key === heroKey);
  const used = new Set([coverKey, mediaKey, heroKey, descKey, titleCol?.key, ...badgeKeys]);
  const metaCols = columns.filter((c) => !used.has(c.key));
  const t = TONES[tone] || TONES.brand;

  const badges = (item) =>
    badgeKeys.map((key) => {
      const col = columns.find((c) => c.key === key);
      return col ? <span key={key}>{valueOf(col, item)}</span> : null;
    });

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
      {items.map((item) => {
        const cover = coverKey ? item[coverKey] : null;
        const hasCover = isMediaPath(cover);
        return (
          <li
            key={item[idKey]}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
          >
            {hasCover ? (
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <img
                  src={resolveMediaUrl(cover)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/10 to-transparent" />
                {badgeKeys.length > 0 && <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">{badges(item)}</div>}
                {heroCol && (
                  <p className="absolute bottom-2 right-3 text-2xl font-black text-white drop-shadow">
                    {valueOf(heroCol, item)}
                  </p>
                )}
              </div>
            ) : (
              <div className={`h-1.5 w-full bg-gradient-to-r ${t.bar}`} />
            )}

            <div className="flex flex-1 items-start gap-3 p-4">
              {!hasCover && (
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 ${t.tile}`}>
                  <Thumb raw={mediaKey ? item[mediaKey] : null} title={valueOf(titleCol, item)} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">
                  {valueOf(titleCol, item)}
                </h3>
                {!hasCover && badgeKeys.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{badges(item)}</div>}
                {descKey && item[descKey] && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{item[descKey]}</p>
                )}
              </div>
              {!hasCover && heroCol && (
                <div className="shrink-0 text-right">
                  <p className={`text-xl font-black leading-none ${t.hero}`}>{valueOf(heroCol, item)}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">{heroCol.label}</p>
                </div>
              )}
            </div>

            {metaCols.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-dashed border-slate-100 px-4 py-3">
                {metaCols.map((col) => (
                  <div key={col.key} className={col.card === 'wide' ? 'col-span-2' : ''}>
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{col.label}</dt>
                    <dd className="mt-0.5 text-xs font-semibold text-slate-700">{valueOf(col, item)}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
              <div className="min-w-0">{rowActions?.(item)}</div>
              <div className="flex items-center gap-0.5">
                <button type="button" onClick={() => onEdit(item)} className={ACT}>
                  <Pencil className="h-3.5 w-3.5" /> Sửa
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className={`${ACT} hover:bg-rose-50 hover:text-rose-600`}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Xóa
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
