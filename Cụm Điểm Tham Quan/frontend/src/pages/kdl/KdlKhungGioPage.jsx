import { useMemo, useState } from 'react';
import { Clock, Lock, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useKdlKhungGio } from '../../hooks/useKdlConfig';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { KhungGioFormModal } from '../../components/kdl/KhungGioFormModal';

const INPUT =
  'w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

const fmtRange = (r) =>
  `${String(r.kgpvkdl_batdau || '').slice(0, 5)} – ${String(r.kgpvkdl_ketthuc || '').slice(0, 5)}`;

export default function KdlKhungGioPage() {
  const { items, dichVuList, dtqList, loading, error, reload, create, update, remove } = useKdlKhungGio();
  const toast = useToast();

  const [loaiFilter, setLoaiFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const productFilterOptions = useMemo(() => {
    const dvOpts = dichVuList.map((x) => ({ value: `dich-vu:${x.dvkdl_ma}`, loai: 'dich-vu', ma: x.dvkdl_ma, label: `[Dịch vụ] ${x.dvkdl_ten}` }));
    const dtqOpts = dtqList.map((x) => ({ value: `diem-tham-quan:${x.dtq_ma}`, loai: 'diem-tham-quan', ma: x.dtq_ma, label: `[Điểm tham quan] ${x.dtq_ten}` }));
    if (loaiFilter === 'dich-vu') return dvOpts;
    if (loaiFilter === 'diem-tham-quan') return dtqOpts;
    return [...dvOpts, ...dtqOpts];
  }, [dichVuList, dtqList, loaiFilter]);

  const filteredItems = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return (items || []).filter((r) => {
      if (loaiFilter && r.loai !== loaiFilter) return false;
      if (productFilter) {
        const key = `${r.loai}:${r.dvkdl_ma || r.dtq_ma}`;
        if (key !== productFilter) return false;
      }
      if (statusFilter === 'active' && !r.kgpvkdl_trangthai) return false;
      if (statusFilter === 'inactive' && r.kgpvkdl_trangthai) return false;
      if (kw) {
        const hay = `${r.kgpvkdl_ten || ''} ${r.san_pham_ten || ''} ${r.kgpvkdl_mota || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [items, loaiFilter, productFilter, statusFilter, q]);

  const defaultModalTarget = useMemo(() => {
    if (productFilter) {
      const [loai, ma] = productFilter.split(':');
      return { loai, ma };
    }
    return { loai: loaiFilter || 'dich-vu', ma: '' };
  }, [loaiFilter, productFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const msg = await remove(deleting.kgpvkdl_ma);
      toast.success(msg || 'Đã cập nhật khung giờ');
      setDeleting(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setDeleteBusy(false);
    }
  };

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const hasFilter = Boolean(loaiFilter || productFilter || statusFilter || q.trim());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Clock className="w-6 h-6 text-brand-700" />
            <span>Khung giờ phục vụ theo sản phẩm</span>
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Mỗi khung giờ thuộc riêng 1 Dịch vụ hoặc 1 Điểm tham quan. Khung giờ chưa có lịch trình có thể xóa trực tiếp; khung giờ đã phát sinh lịch trình sẽ khóa sửa giờ và chuyển sang Ngừng phục vụ khi xóa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setEditing(null); setModalOpen(true); }}
          className="touch-target inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold shadow-xs transition"
        >
          <Plus className="w-4 h-4" /> Thêm khung giờ
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm tên ca, tên sản phẩm..."
              className={`${INPUT} pl-10`}
            />
          </div>
          <select
            value={loaiFilter}
            onChange={(e) => { setLoaiFilter(e.target.value); setProductFilter(''); }}
            className={INPUT}
          >
            <option value="">Tất cả loại sản phẩm</option>
            <option value="dich-vu">Dịch vụ</option>
            <option value="diem-tham-quan">Điểm tham quan</option>
          </select>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className={INPUT}>
            <option value="">Tất cả sản phẩm ({productFilterOptions.length})</option>
            {productFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${INPUT} flex-1`}>
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Ngừng phục vụ</option>
            </select>
            {hasFilter && (
              <button
                type="button"
                onClick={() => { setLoaiFilter(''); setProductFilter(''); setStatusFilter(''); setQ(''); }}
                title="Đặt lại bộ lọc"
                className="px-3 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={hasFilter ? 'Không tìm thấy khung giờ phù hợp bộ lọc' : 'Chưa có khung giờ phục vụ nào'}
          description="Bạn có thể thêm khung giờ tại đây hoặc thêm trực tiếp khi tạo / chỉnh sửa Dịch vụ và Điểm tham quan."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Khung giờ</th>
                  <th className="px-4 py-3 text-left font-bold">Áp dụng cho</th>
                  <th className="px-4 py-3 text-left font-bold whitespace-nowrap">Thời gian</th>
                  <th className="px-4 py-3 text-left font-bold whitespace-nowrap">Trạng thái</th>
                  <th className="px-4 py-3 text-left font-bold">Mô tả</th>
                  <th className="px-4 py-3 text-right font-bold whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((r) => (
                  <tr key={r.kgpvkdl_ma} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{r.kgpvkdl_ten}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                          r.loai === 'dich-vu' ? 'bg-ocean-50 text-ocean-700' : 'bg-indigo-50 text-indigo-700'
                        }`}>
                          {r.loai_ten}
                        </span>
                        <EntityNewTabLink
                          type={r.loai}
                          slug={r.san_pham_slug}
                          label={r.san_pham_ten || 'Sản phẩm'}
                          className="text-sm font-semibold"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{fmtRange(r)}</div>
                      {r.da_phat_sinh_lich_trinh && (
                        <span className="inline-flex items-center gap-1 mt-0.5 text-[11px] font-semibold text-amber-700">
                          <Lock className="w-3 h-3" /> Đã có lịch trình
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.kgpvkdl_trangthai ? (
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          Đang hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                          Ngừng phục vụ
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{r.kgpvkdl_mota || '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setEditing(r); setModalOpen(true); }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Sửa
                        </button>
                        {!(r.da_phat_sinh_lich_trinh && !r.kgpvkdl_trangthai) && (
                          <button
                            type="button"
                            onClick={() => setDeleting(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> {r.da_phat_sinh_lich_trinh ? 'Ngừng' : 'Xóa'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <KhungGioFormModal
        open={modalOpen}
        item={editing}
        defaultLoai={defaultModalTarget.loai}
        defaultProductMa={defaultModalTarget.ma}
        dichVuList={dichVuList}
        dtqList={dtqList}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSubmit={async (payload) => {
          if (editing) {
            await update(editing.kgpvkdl_ma, payload);
            toast.success('Đã cập nhật khung giờ phục vụ');
          } else {
            await create(payload);
            toast.success('Đã thêm khung giờ phục vụ mới');
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.da_phat_sinh_lich_trinh ? 'Ngừng phục vụ khung giờ' : 'Xóa khung giờ phục vụ'}
        message={
          deleting?.da_phat_sinh_lich_trinh
            ? `Khung giờ "${deleting?.kgpvkdl_ten}" (${deleting?.san_pham_ten}) đã phát sinh trong lịch trình nên sẽ được chuyển sang trạng thái Ngừng phục vụ thay vì xóa cứng.`
            : `Bạn có chắc muốn xóa vĩnh viễn khung giờ "${deleting?.kgpvkdl_ten}" của "${deleting?.san_pham_ten}"? Bảng giá và tồn vé tương ứng của khung giờ này cũng sẽ được dọn sạch.`
        }
        confirmLabel={deleting?.da_phat_sinh_lich_trinh ? 'Chuyển sang Ngừng phục vụ' : 'Xác nhận xóa'}
        loading={deleteBusy}
        onCancel={() => !deleteBusy && setDeleting(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
