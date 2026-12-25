import { useState } from 'react';
import { Plus } from 'lucide-react';
import { CrudFormModal } from './CrudFormModal';
import { CrudTable } from './CrudTable';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';

function toForm(fields, item) {
  return Object.fromEntries(
    fields.map((f) => {
      if (f.fromItem) return [f.key, f.fromItem(item?.[f.key])];
      return [f.key, item?.[f.key] ?? f.defaultValue ?? ''];
    })
  );
}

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
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(toForm(fields));
    setOpen(true);
  };
  const openEdit = (item) => {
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {items.length} {itemLabel}
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{addLabel}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <CrudTable
          items={items}
          columns={columns}
          idKey={idKey}
          onEdit={openEdit}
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
        message={`Bạn có chắc muốn xóa ${
          nameKey ? `"${deleteTarget?.[nameKey]}"` : itemLabel
        }? Thao tác này không thể hoàn tác.`}
        loading={removing}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
