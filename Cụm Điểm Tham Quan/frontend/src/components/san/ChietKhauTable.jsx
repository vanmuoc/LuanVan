import { Pencil, X } from 'lucide-react';
import { formatDateTimeVN } from '../../utils/formatters';

const STATUS = {
  SAP_AP_DUNG: { label: 'Sắp áp dụng', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  DANG_AP_DUNG: { label: 'Đang áp dụng', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DA_AP_DUNG: { label: 'Đã áp dụng', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const ACT = 'p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition';

/** Lịch sử mốc % phí; `hieu_luc_tai_moc` chỉ để tô sáng mốc đang hiệu lực tại thời điểm đang xem. */
export function ChietKhauTable({ history = [], loading, laHienTai = true, onEdit, onCancel }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate-800 mb-2">Lịch sử mốc áp dụng</p>
      {loading ? (
        <p className="text-sm text-slate-500">Đang tải lịch sử...</p>
      ) : history.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có mốc chiết khấu nào được cấu hình.</p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Thời điểm áp dụng</th>
                <th className="px-4 py-2.5 text-left font-semibold">% Chiết khấu</th>
                <th className="px-4 py-2.5 text-left font-semibold">Trạng thái</th>
                <th className="px-4 py-2.5 text-right font-semibold">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => {
                const status = STATUS[row.trang_thai] || STATUS.DA_AP_DUNG;
                const future = row.trang_thai === 'SAP_AP_DUNG';
                return (
                  <tr
                    key={row.pcks_thoidiem}
                    className={`border-t border-slate-100 ${row.hieu_luc_tai_moc ? 'bg-emerald-50/70' : ''}`}
                  >
                    <td className="px-4 py-2.5 text-slate-700">
                      {formatDateTimeVN(row.pcks_thoidiem)}
                      {row.hieu_luc_tai_moc && (
                        <span className="ml-2 inline-flex px-1.5 py-0.5 rounded border border-emerald-300 bg-white text-[10px] font-bold text-emerald-700">
                          hiệu lực tại mốc xem
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">
                      {Number(row.pcks_phantram).toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs font-semibold ${status.cls}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      {!laHienTai ? (
                        <p className="text-right text-xs text-amber-600">Về hiện tại để sửa</p>
                      ) : future ? (
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => onEdit(row)} className={ACT} title="Sửa mốc chưa hiệu lực">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(row)}
                            className={`${ACT} hover:text-rose-600 hover:bg-rose-50`}
                            title="Hủy mốc chưa hiệu lực"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-right text-xs text-slate-400">Không thể sửa</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
