import { useState } from 'react';
import { Landmark, Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { KhBankModalForm } from './KhBankModalForm';

// Tài khoản nhận tiền của Khách hàng (thongtinnhantien_kh): CHỈ có thông tin tài khoản nhận tiền (KHÔNG có SePay)
export function KhBankAccountSection({ accounts = [], banks = [], onAdd, onEdit, onRemove, onError }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nhg_ma: '', ttnt_kh_sotaikhoan: '', ttnt_kh_tenchutaikhoan: '', ttnt_kh_macdinh: true });
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openAdd = () => {
    setEditing(null);
    setForm({ nhg_ma: banks[0]?.nhg_ma || '', ttnt_kh_sotaikhoan: '', ttnt_kh_tenchutaikhoan: '', ttnt_kh_macdinh: accounts.length === 0 });
    setModalOpen(true);
  };

  const openEdit = (acc) => {
    setEditing(acc);
    setForm({
      nhg_ma: acc.nhg_ma,
      ttnt_kh_sotaikhoan: acc.ttnt_kh_sotaikhoan,
      ttnt_kh_tenchutaikhoan: acc.ttnt_kh_tenchutaikhoan,
      ttnt_kh_macdinh: acc.ttnt_kh_macdinh,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) await onEdit(editing.nhg_ma, editing.ttnt_kh_sotaikhoan, form);
      else await onAdd(form);
      setModalOpen(false);
    } catch (err) {
      onError?.(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-brand-50/70 border border-brand-100 rounded-2xl p-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">Tài khoản ngân hàng nhận tiền hoàn</h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-reading">
            Dùng để KDL hoặc Sàn quét VietQR chuyển hoàn khi hủy đơn đã thanh toán hoặc xử lý sự cố (bạn sẽ xem ảnh minh chứng và bấm xác nhận khi đã nhận tiền).
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="touch-target inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm tài khoản</span>
        </button>
      </div>

      {accounts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Chưa có tài khoản nhận tiền hoàn"
          description="Lưu sẵn tài khoản ngân hàng cá nhân của bạn để nhận tiền hoàn nhanh chóng khi cần."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {accounts.map((acc) => (
            <div
              key={`${acc.nhg_ma}_${acc.ttnt_kh_sotaikhoan}`}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-start justify-between gap-3 shadow-sm"
            >
              <div className="flex items-start gap-3 min-w-0">
                {acc.nhg_logo && (
                  <img src={acc.nhg_logo} alt={acc.nhg_ten} loading="lazy" className="w-12 h-12 rounded-xl object-contain border border-slate-100 bg-white p-1 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">{acc.nhg_ten}</p>
                    {acc.ttnt_kh_macdinh && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Mặc định
                      </span>
                    )}
                  </div>
                  <p className="text-base font-mono font-bold text-brand-800 mt-1">{acc.ttnt_kh_sotaikhoan}</p>
                  <p className="text-xs font-semibold text-slate-500 uppercase">{acc.ttnt_kh_tenchutaikhoan}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => openEdit(acc)} className="touch-target p-2 rounded-xl text-slate-600 hover:bg-slate-100" title="Sửa">
                  <Pencil className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(acc)} className="touch-target p-2 rounded-xl text-rose-600 hover:bg-rose-50" title="Xóa">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <KhBankModalForm
        open={modalOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        banks={banks}
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản nhận tiền"
        message={`Bạn có chắc muốn xóa tài khoản ${deleteTarget?.ttnt_kh_sotaikhoan} (${deleteTarget?.nhg_ten})?`}
        loading={submitting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setSubmitting(true);
          try {
            await onRemove(deleteTarget.nhg_ma, deleteTarget.ttnt_kh_sotaikhoan);
            setDeleteTarget(null);
          } catch (err) {
            onError?.(err);
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </div>
  );
}
