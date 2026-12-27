import { useMemo, useState } from 'react';
import { FolderTree, Plus, Search, Table2 } from 'lucide-react';
import { useSanNganhTree } from '../../hooks/useSanNganhTree';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { buildNganhMatrix } from '../../utils/nganhTreeMatrix';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { CenterModal } from '../../components/common/CenterModal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { NganhMatrixTable } from '../../components/san/NganhMatrixTable';
import { NganhTreeItem } from '../../components/san/NganhTreeItem';
import { ChietKhauHistoryModal } from '../../components/san/ChietKhauHistoryModal';
import { MediaFileInput } from '../../components/common/MediaFileInput';
const EMPTY_FORM = { ndv_ten: '', ndv_mota: '', ndv_icon: '', ndv_ma_cha: '' };
const INPUT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none';

export default function SanNganhDichVuPage() {
  const tree = useSanNganhTree();
  const toast = useToast();

  const [viewMode, setViewMode] = useState('matrix'); // 'matrix' | 'tree'
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [discountTarget, setDiscountTarget] = useState(null);

  const childrenMap = useMemo(() => {
    const map = new Map();
    for (const node of tree.nodes) {
      const key = node.ndv_ma_cha || '__root__';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(node);
    }
    return map;
  }, [tree.nodes]);

  const roots = childrenMap.get('__root__') || [];
  const matrix = useMemo(() => buildNganhMatrix(tree.nodes, search, 4), [tree.nodes, search]);

  const leafStats = useMemo(() => {
    const leaves = tree.nodes.filter((n) => n.so_con === 0);
    const configured = leaves.filter((n) => n.pcks_phantram_hien_hanh !== null && n.pcks_phantram_hien_hanh !== undefined);
    return { total: leaves.length, configured: configured.length };
  }, [tree.nodes]);

  const parentOptions = useMemo(() => {
    const excluded = new Set();
    if (editing) {
      const walk = (ma) => {
        for (const child of childrenMap.get(ma) || []) {
          excluded.add(child.ndv_ma);
          walk(child.ndv_ma);
        }
      };
      excluded.add(editing.ndv_ma);
      walk(editing.ndv_ma);
    }
    return tree.nodes
      .filter((n) => !excluded.has(n.ndv_ma))
      .map((n) => ({ value: n.ndv_ma, label: n.ndv_ten }));
  }, [tree.nodes, editing, childrenMap]);

  if (tree.loading) return <PageSkeleton rows={4} />;
  if (tree.error) return <ErrorState message={tree.error.message} onRetry={tree.reload} />;

  const openCreate = (parent) => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, ndv_ma_cha: parent?.ndv_ma || '' });
    setFormOpen(true);
  };

  const openEdit = (node) => {
    setEditing(node);
    setForm({
      ndv_ten: node.ndv_ten || '',
      ndv_mota: node.ndv_mota || '',
      ndv_icon: node.ndv_icon || '',
      ndv_ma_cha: node.ndv_ma_cha || '',
    });
    setFormOpen(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ndv_ten: form.ndv_ten,
        ndv_mota: form.ndv_mota,
        ndv_icon: form.ndv_icon,
        ndv_ma_cha: form.ndv_ma_cha || null,
      };
      if (editing) await tree.update(editing.ndv_ma, payload);
      else await tree.create(payload);
      setFormOpen(false);
      toast.success(editing ? 'Đã cập nhật ngành dịch vụ' : 'Đã thêm ngành dịch vụ');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    setRemoving(true);
    try {
      await tree.remove(deleteTarget.ndv_ma);
      setDeleteTarget(null);
      toast.success('Đã xóa ngành dịch vụ');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setRemoving(false);
    }
  };

  const openDiscount = async (node) => {
    setDiscountTarget(node);
    try {
      await tree.loadHistory(node.ndv_ma);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Cấu hình Phí Chiết Khấu &amp; Ngành Dịch Vụ
            </h1>
            <p className="text-sm text-slate-500">
              Quản lý ngành dịch vụ đa cấp. <strong className="text-slate-700">Rê chuột vào tên ngành</strong> để xem
              các nút thao tác; bấm vào ô <strong className="text-emerald-700">% phí chiết khấu</strong> ở cột cuối để
              cập nhật mốc phí mới và tra cứu lịch sử.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreate(null)}
            className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Ngành Dịch Vụ Gốc</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nhanh tên ngành dịch vụ..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
              Đã cấu hình phí:{' '}
              <strong className="text-emerald-700">
                {leafStats.configured}/{leafStats.total} ngành lá
              </strong>
            </span>

            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === 'matrix' ? 'bg-white text-ocean-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" /> Bảng đa cấp
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tree')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === 'tree' ? 'bg-white text-ocean-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                <FolderTree className="w-3.5 h-3.5" /> Cây thu gọn
              </button>
            </div>
          </div>
        </div>
      </div>

      {roots.length === 0 ? (
        <EmptyState title="Chưa có ngành dịch vụ nào" description="Tạo ngành gốc đầu tiên để bắt đầu xây dựng biểu phí chiết khấu." />
      ) : viewMode === 'matrix' ? (
        matrix.rows.length === 0 ? (
          <EmptyState title="Không tìm thấy ngành phù hợp" description="Thử nhập từ khóa khác để tra cứu trên bảng ngành đa cấp." />
        ) : (
          <NganhMatrixTable
            matrix={matrix}
            onAddChild={openCreate}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onDiscount={openDiscount}
          />
        )
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl px-3 sm:px-4 py-2">
          {roots.map((node) => (
            <NganhTreeItem
              key={node.ndv_ma}
              node={node}
              childrenMap={childrenMap}
              onAddChild={openCreate}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onDiscount={openDiscount}
            />
          ))}
        </div>
      )}

      <CenterModal open={formOpen} title={editing ? 'Cập nhật ngành dịch vụ' : 'Thêm ngành dịch vụ'} onClose={() => setFormOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Tên ngành dịch vụ *</label>
            <input type="text" required maxLength={100} value={form.ndv_ten} onChange={(e) => setForm((f) => ({ ...f, ndv_ten: e.target.value }))} className={INPUT_CLS} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Ngành cha</label>
            <select value={form.ndv_ma_cha || ''} onChange={(e) => setForm((f) => ({ ...f, ndv_ma_cha: e.target.value }))} className={INPUT_CLS}>
              <option value="">— Ngành gốc (không có cha) —</option>
              {parentOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
            <p className="text-xs text-slate-400 mt-1">Không thể chọn chính nó hoặc ngành con của nó để tránh tạo vòng lặp cây.</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả</label>
            <textarea rows={3} maxLength={2000} value={form.ndv_mota} onChange={(e) => setForm((f) => ({ ...f, ndv_mota: e.target.value }))} className={INPUT_CLS} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Ảnh đại diện / Icon (Tải file hoặc Emoji)</label>
            <MediaFileInput
              kind="icon"
              value={form.ndv_icon}
              placeholder="Hoặc nhập emoji (VD: 🎢)"
              onChange={(val) => setForm((f) => ({ ...f, ndv_icon: val }))}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">Hủy</button>
            <button type="submit" disabled={saving} className="touch-target px-4 py-2 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-semibold disabled:opacity-60">{saving ? 'Đang lưu...' : 'Lưu'}</button>
          </div>
        </form>
      </CenterModal>

      <ChietKhauHistoryModal
        open={Boolean(discountTarget)}
        node={discountTarget}
        history={tree.history}
        loading={tree.historyLoading}
        impact={tree.impact}
        loadImpact={tree.loadImpact}
        onClose={() => setDiscountTarget(null)}
        onCreate={async (payload) => {
          const data = await tree.addChietKhau(discountTarget.ndv_ma, payload);
          const n = data?.so_kdl_nhan ?? 0;
          toast.success(`${payload.pcks_thoidiem ? 'Đã hẹn' : 'Đã áp dụng'} mốc chiết khấu · ${n} KDL nhận thông báo`);
        }}
        onUpdate={async (thoidiem, payload) => {
          const data = await tree.updateChietKhau(discountTarget.ndv_ma, thoidiem, payload);
          const n = data?.so_kdl_nhan ?? 0;
          toast.success(`Đã cập nhật mốc chiết khấu · ${n} KDL nhận thông báo`);
        }}
        onRemove={async (thoidiem) => {
          const data = await tree.removeChietKhau(discountTarget.ndv_ma, thoidiem);
          const n = data?.so_kdl_nhan ?? 0;
          toast.success(`Đã hủy mốc chiết khấu · ${n} KDL nhận thông báo`);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa ngành dịch vụ"
        message={`Bạn có chắc muốn xóa ngành "${deleteTarget?.ndv_ten}"? Chỉ xóa được khi ngành không có ngành con, biểu phí hay sản phẩm đang sử dụng.`}
        loading={removing}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
