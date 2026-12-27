import { useState } from 'react';
import { Plus } from 'lucide-react';
import { CrudFormModal } from './CrudFormModal';
import { CrudTable } from './CrudTable';
import { CrudCardGrid } from './CrudCardGrid';
import { ViewModeToggle } from './ViewModeToggle';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { useViewMode } from '../../hooks/useViewMode';

function toForm(fields, item) {
  return Object.fromEntries(
    fields.map((f) => {
      if (f.fromItem) return [f.key, f.fromItem(item?.[f.key])];
      return [f.key, item?.[f.key] ?? f.defaultValue ?? ''];
    })
  );
}

/** Khối CRUD danh mục dùng chung: bảng/thẻ + modal + xác nhận xóa. `cardView` bật chế độ thẻ, ghi nhớ theo `idKey`. */
export function CrudSection({
  items = [],
  columns = [],
  fields = [],
  idKey = 'id',
  nameKey,
  itemLabel = 'mục',
  addLabel = 'Thêm mới',
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription,
  onCreate,
  onUpdate,
  onDelete,
  onSuccess,
  onError,
  rowActions,
  cardView = false,
  card,
  cardTone,
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [viewMode, setViewMode] = useViewMode(`crud:${idKey}`);

  const openEditor = (item = null) => {
    setEditing(item);
    setForm(toForm(fields, item));
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) await onUpdate(editing, form);
      else await onCreate(form);
      setOpen(false);
      onSuccess?.(editing ? `Đã cập nhật ${itemLabel}` : `Đã thêm ${itemLabel}`);
    } catch (err) {
      onError?.(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setRemoving(true);
    try {
      const message = await onDelete(deleteTarget);
      setDeleteTarget(null);
      onSuccess?.(message || `Đã xóa ${itemLabel}`);
    } catch (err) {
      onError?.(err);
    } finally {
      setRemoving(false);
    }
  };

  const showCards = cardView && viewMode === 'card';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {items.length} {itemLabel}
        </p>
        <div className="flex items-center gap-2">
          {cardView && <ViewModeToggle value={viewMode} onChange={setViewMode} />}
          <button
            type="button"
            onClick={() => openEditor(null)}
            className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> {addLabel}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : showCards ? (
        <CrudCardGrid
          items={items}
          columns={columns}
          idKey={idKey}
          nameKey={nameKey}
          card={card}
          tone={cardTone}
          onEdit={openEditor}
          onDelete={setDeleteTarget}
          rowActions={rowActions}
        />
      ) : (
        <CrudTable
          items={items}
          columns={columns}
          idKey={idKey}
          onEdit={openEditor}
          onDelete={setDeleteTarget}
          rowActions={rowActions}
        />
      )}

      <CrudFormModal
        open={open}
        title={editing ? `Cập nhật ${itemLabel}` : `Thêm ${itemLabel}`}
        fields={fields}
        form={form}
        saving={saving}
        onChange={(key, value) => setForm((prev) => ({ ...prev, [key]: value }))}
        onClose={() => setOpen(false)}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Xóa ${itemLabel}`}
        message={`Bạn có chắc muốn xóa ${nameKey ? `"${deleteTarget?.[nameKey]}"` : itemLabel}? Thao tác này không thể hoàn tác.`}
        loading={removing}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
