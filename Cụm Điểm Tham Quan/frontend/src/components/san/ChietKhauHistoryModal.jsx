import { useEffect, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { formatDateTimeVN } from '../../utils/formatters';
import { ChietKhauForm } from './ChietKhauForm';
import { ChietKhauTable } from './ChietKhauTable';

/**
 * Hộp thoại lịch sử % chiết khấu của một ngành lá.
 * - Thêm mốc mới (áp dụng ngay hoặc hẹn ngày).
 * - Sửa/hủy mốc chưa hiệu lực; mốc đã áp dụng là bất biến.
 */
export function ChietKhauHistoryModal({
  open,
  node,
  history = [],
  loading,
  impact,
  laHienTai = true,
  onClose,
  loadImpact,
  onCreate,
  onUpdate,
  onRemove,
}) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!open) {
      setEditing(null);
      setCancelTarget(null);
    }
  }, [open]);

  useEffect(() => {
    if (open && node?.ndv_ma && loadImpact) loadImpact(node.ndv_ma).catch(() => {});
  }, [open, node?.ndv_ma, loadImpact]);

  const submit = async (payload) => {
    setSaving(true);
    try {
      if (editing) await onUpdate(editing.pcks_thoidiem, payload);
      else await onCreate(payload);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const confirmCancel = async () => {
    setRemoving(true);
    try {
      await onRemove(cancelTarget.pcks_thoidiem);
      setCancelTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <CenterModal
        open={open}
        title={`% Chiết khấu sàn · ${node?.ndv_ten || ''}`}
        onClose={onClose}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          {laHienTai ? (
            <ChietKhauForm
              impact={impact}
              editing={editing}
              saving={saving}
              onSubmit={submit}
              onCancelEdit={() => setEditing(null)}
            />
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
              Đang xem biểu phí theo thời điểm nên chỉ tra cứu lịch sử. Bấm <strong>Hiện tại</strong> trên trang để
              thêm/sửa/hủy mốc phí.
            </div>
          )}
          <ChietKhauTable
            history={history}
            loading={loading}
            laHienTai={laHienTai}
            onEdit={setEditing}
            onCancel={setCancelTarget}
          />
        </div>
      </CenterModal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Hủy mốc chiết khấu chưa áp dụng"
        message={`Bạn có chắc muốn hủy mốc ${Number(cancelTarget?.pcks_phantram || 0).toFixed(2)}% dự kiến áp dụng từ ${formatDateTimeVN(cancelTarget?.pcks_thoidiem)}? Các KDL bị ảnh hưởng sẽ nhận thông báo hủy mốc.`}
        confirmLabel="Hủy mốc"
        loading={removing}
        onCancel={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
      />
    </>
  );
}
