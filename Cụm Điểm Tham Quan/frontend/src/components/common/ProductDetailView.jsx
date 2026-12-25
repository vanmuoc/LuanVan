import { Clock, Eye, MapPin, ShoppingBag, ThumbsUp, Ticket } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { PreviewModeBanner } from './PreviewModeBanner';
import { MediaGalleryViewer } from './MediaGalleryViewer';
import { formatCurrencyVND } from '../../utils/formatters';

const FIELDS = {
  'dich-vu': {
    label: 'Dịch vụ',
    name: 'dvkdl_ten', desc: 'dvkdl_mota', max: 'dvkdl_sovetoidatrongngay',
    views: 'dvkdl_luotxem', likes: 'dvkdl_luotthich', buys: 'dvkdl_luotmua',
    group: 'dmdvkdl_ten', sub: 'ldvkql_ten', slug: 'dvkdl_slug',
  },
  'diem-tham-quan': {
    label: 'Điểm tham quan',
    name: 'dtq_ten', desc: 'dtq_mota', max: 'dtq_sovetoidatrongngay',
    views: 'dtq_luotxem', likes: 'dtq_luotthich', buys: 'dtq_luotmua',
    group: 'dmdtq_ten', sub: 'kdv_ten', slug: 'dtq_slug',
  },
};

const vnd = (value) => formatCurrencyVND(value);

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-slate-400 flex items-center gap-1">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </p>
      <p className="text-sm font-semibold text-slate-800">{value ?? 0}</p>
    </div>
  );
}

/** Khối chi tiết công khai dùng chung cho Dịch vụ & Điểm tham quan. */
export function ProductDetailView({ kind, data }) {
  const cfg = FIELDS[kind];
  if (!cfg || !data) return null;

  return (
    <article className="space-y-6">
      {data.is_preview && <PreviewModeBanner lyDo={data.ly_do} />}

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2 py-1 rounded-lg bg-brand-50 text-brand-700 font-semibold">{cfg.label}</span>
          {data[cfg.group] && <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600">{data[cfg.group]}</span>}
          {data[cfg.sub] && <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600">{data[cfg.sub]}</span>}
          {data.ndv_ten && <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600">{data.ndv_ten}</span>}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{data[cfg.name]}</h1>
        <p className="text-sm text-slate-500 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-brand-700" />
          Thuộc khu du lịch{' '}
          <EntityNewTabLink type="kdl" slug={data.kdl_slug} label={data.kdl_ten} />
        </p>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat icon={Eye} label="Lượt xem" value={data[cfg.views]} />
        <Stat icon={ThumbsUp} label="Lượt thích" value={data[cfg.likes]} />
        <Stat icon={ShoppingBag} label="Lượt mua" value={data[cfg.buys]} />
        <Stat icon={Ticket} label="Vé tối đa/ngày" value={data[cfg.max]} />
      </div>

      <MediaGalleryViewer images={data.hinh_anh || []} videos={data.video || []} name={data[cfg.name]} />

      {data[cfg.desc] && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900 mb-2">Giới thiệu</h2>
          <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">{data[cfg.desc]}</p>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-700" />
          Khung giờ phục vụ
        </h2>
        {(data.khung_gio || []).length === 0 ? (
          <p className="text-sm text-slate-500">Chưa cấu hình khung giờ.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.khung_gio.map((g) => (
              <span key={g.ma} className="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-800 text-sm font-medium">
                {g.ten} · {String(g.batdau).slice(0, 5)}–{String(g.ketthuc).slice(0, 5)}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Ticket className="w-4 h-4 text-brand-700" />
          Bảng giá theo đối tượng vé
        </h2>
        {(data.bang_gia || []).length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có mức giá nào được công bố.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Đối tượng vé</th>
                  <th className="px-3 py-2 text-left font-semibold">Khung giờ</th>
                  <th className="px-3 py-2 text-right font-semibold">Giá</th>
                </tr>
              </thead>
              <tbody>
                {data.bang_gia.map((row) => (
                  <tr key={`${row.dtv_ma}_${row.kgpvkdl_ma}`} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-slate-700">{row.dtv_ten}</td>
                    <td className="px-3 py-2 text-slate-600">{row.kgpvkdl_ten}</td>
                    <td className="px-3 py-2 text-right font-semibold text-slate-900">{vnd(row.gia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </article>
  );
}
