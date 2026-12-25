import { CenterModal } from '../common/CenterModal';

export function KhBankModalForm({ open, editing, form, setForm, banks = [], submitting, onClose, onSubmit }) {
  return (
    <CenterModal
      open={open}
      title={editing ? 'Cập nhật tài khoản nhận tiền' : 'Thêm tài khoản nhận tiền hoàn'}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Ngân hàng</label>
          <select
            required
            value={form.nhg_ma}
            onChange={(e) => setForm((f) => ({ ...f, nhg_ma: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          >
            <option value="">-- Chọn ngân hàng --</option>
            {banks.map((b) => (
              <option key={b.nhg_ma} value={b.nhg_ma}>
                {b.nhg_ten}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Số tài khoản nhận tiền</label>
          <input
            type="text"
            required
            value={form.ttnt_kh_sotaikhoan}
            onChange={(e) => setForm((f) => ({ ...f, ttnt_kh_sotaikhoan: e.target.value }))}
            placeholder="Nhập số tài khoản ngân hàng"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Tên chủ tài khoản (IN HOA không dấu)
          </label>
          <input
            type="text"
            required
            value={form.ttnt_kh_tenchutaikhoan}
            onChange={(e) => setForm((f) => ({ ...f, ttnt_kh_tenchutaikhoan: e.target.value }))}
            placeholder="VD: NGUYEN MINH KHOI"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>
        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.ttnt_kh_macdinh}
            onChange={(e) => setForm((f) => ({ ...f, ttnt_kh_macdinh: e.target.checked }))}
            className="w-4 h-4 rounded text-brand-700"
          />
          <span>Đặt làm tài khoản nhận tiền hoàn mặc định</span>
        </label>
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="touch-target px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Đang lưu...' : 'Lưu tài khoản'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
