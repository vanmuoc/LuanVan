import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Compass, MapPin, Ticket } from 'lucide-react';
import { useKdlExplore } from '../../hooks/useKdlExplore';
import { useExploreOptions } from '../../hooks/usePublicHome';
import { ProductCard } from '../../components/kh/ProductCard';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

const INPUT =
  'w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

/** [KH-18] Khám phá Dịch vụ & Điểm tham quan của một Khu du lịch. */
export default function KdlExploreByAreaPage() {
  const { slug } = useParams();
  const { data, filters, updateFilters, resetFilters, loading, error, reload } = useKdlExplore(slug);
  const { options } = useExploreOptions();
  const [tab, setTab] = useState('dich-vu');
  const loaiKey = tab === 'dich-vu' ? 'ldvkql_ma' : 'ldtq_ma';
  const loaiList = (tab === 'dich-vu' ? options.loai_dich_vu : options.loai_diem_tham_quan) || [];

  const kdl = data?.khu_du_lich;
  const dichVu = data?.dich_vu || [];
  const diemThamQuan = data?.diem_tham_quan || [];
  const items = tab === 'dich-vu' ? dichVu : diemThamQuan;

  return (
    <div className="py-6 space-y-4">
      <Link to={ROUTES.KDL_LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
        <ChevronLeft className="w-4 h-4" />
        Danh sách khu du lịch
      </Link>

      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700 inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4" />
          Khám phá theo khu du lịch
        </p>
        {kdl ? (
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            <EntityNewTabLink type="kdl" slug={kdl.kdl_slug} label={kdl.kdl_ten} showIcon={false} />
          </h1>
        ) : (
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Dịch vụ &amp; điểm tham quan</h1>
        )}
        {kdl && (
          <p className="text-sm text-slate-600 inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-brand-700" />
            {[kdl.xa_ten, kdl.th_ten].filter(Boolean).join(', ')}
          </p>
        )}
      </header>

      <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="text-xs font-semibold text-slate-600 space-y-1 lg:col-span-2">
            <span>Tìm trong khu du lịch</span>
            <input type="search" value={filters.q} onChange={(e) => updateFilters({ q: e.target.value })} placeholder="Tên dịch vụ / điểm tham quan…" className={INPUT} />
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Khu dịch vụ</span>
            <select value={filters.kdv_ma} onChange={(e) => updateFilters({ kdv_ma: e.target.value })} className={INPUT}>
              <option value="">Tất cả khu</option>
              {(data?.khudichvu || []).map((kdv) => (
                <option key={kdv.kdv_ma} value={kdv.kdv_ma}>{kdv.kdv_ten}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>{tab === 'dich-vu' ? 'Danh mục dịch vụ' : 'Danh mục điểm tham quan'}</span>
            {tab === 'dich-vu' ? (
              <select value={filters.dmdvkdl_ma} onChange={(e) => updateFilters({ dmdvkdl_ma: e.target.value })} className={INPUT}>
                <option value="">Tất cả danh mục</option>
                {(data?.danh_muc_dich_vu || []).map((dm) => (
                  <option key={dm.dmdvkdl_ma} value={dm.dmdvkdl_ma}>{dm.dmdvkdl_ten}</option>
                ))}
              </select>
            ) : (
              <select value={filters.dmdtq_ma} onChange={(e) => updateFilters({ dmdtq_ma: e.target.value })} className={INPUT}>
                <option value="">Tất cả danh mục</option>
                {(data?.danh_muc_diem_tham_quan || []).map((dm) => (
                  <option key={dm.dmdtq_ma} value={dm.dmdtq_ma}>{dm.dmdtq_ten}</option>
                ))}
              </select>
            )}
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Ngành dịch vụ</span>
            <select value={filters.ndv_ma} onChange={(e) => updateFilters({ ndv_ma: e.target.value })} className={INPUT}>
              <option value="">Tất cả ngành</option>
              {(options.nganh || []).map((n) => (
                <option key={n.ndv_ma} value={n.ndv_ma}>{n.ndv_ten}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Loại {tab === 'dich-vu' ? 'dịch vụ' : 'điểm tham quan'}</span>
            <select value={filters[loaiKey] || ''} onChange={(e) => updateFilters({ [loaiKey]: e.target.value })} className={INPUT}>
              <option value="">Tất cả loại</option>
              {loaiList.map((l) => (
                <option key={l.ldvkql_ma || l.ldtq_ma} value={l.ldvkql_ma || l.ldtq_ma}>
                  {l.ldvkql_ten || l.ldtq_ten}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Giá từ (₫)</span>
            <input inputMode="numeric" value={filters.gia_tu} onChange={(e) => updateFilters({ gia_tu: e.target.value })} placeholder="0" className={INPUT} />
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Giá đến (₫)</span>
            <input inputMode="numeric" value={filters.gia_den} onChange={(e) => updateFilters({ gia_den: e.target.value })} placeholder="Không giới hạn" className={INPUT} />
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Khung giờ phục vụ</span>
            <select value={filters.kgpvkdl_ma} onChange={(e) => updateFilters({ kgpvkdl_ma: e.target.value })} className={INPUT}>
              <option value="">Tất cả khung giờ</option>
              {(data?.khung_gio || []).map((kg) => (
                <option key={kg.kgpvkdl_ma} value={kg.kgpvkdl_ma}>
                  {kg.kgpvkdl_ten} ({String(kg.kgpvkdl_batdau).slice(0, 5)}–{String(kg.kgpvkdl_ketthuc).slice(0, 5)})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Còn vé ngày</span>
            <input type="date" value={filters.ngay} onChange={(e) => updateFilters({ ngay: e.target.value })} className={INPUT} />
          </label>
        </div>
        <button type="button" onClick={() => { resetFilters(); setTab('dich-vu'); }} className="mt-3 text-sm font-semibold text-slate-600 hover:text-brand-700">
          Xóa bộ lọc
        </button>
      </section>

      <div className="flex gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('dich-vu')}
          className={`touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border ${tab === 'dich-vu' ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-300'}`}
        >
          <Ticket className="w-4 h-4" />
          Dịch vụ ({dichVu.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('diem-tham-quan')}
          className={`touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border ${tab === 'diem-tham-quan' ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-300'}`}
        >
          <MapPin className="w-4 h-4" />
          Điểm tham quan ({diemThamQuan.length})
        </button>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <PageSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={tab === 'dich-vu' ? Ticket : MapPin}
          title={tab === 'dich-vu' ? 'Chưa có dịch vụ đã duyệt' : 'Chưa có điểm tham quan đã duyệt'}
          description="Khu du lịch chưa có mục nào khớp bộ lọc, hoặc nội dung đang chờ Sàn duyệt."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <ProductCard key={item.dvkdl_ma || item.dtq_ma} kind={tab} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
