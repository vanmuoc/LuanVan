import { Building2, Search, Star, Users, UserSearch } from 'lucide-react';
import { useSanAccounts } from '../../hooks/useSanAccounts';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { formatDateVN } from '../../utils/formatters';

export default function SanTaiKhoanLookupPage() {
  const vm = useSanAccounts();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          <UserSearch className="h-6 w-6 text-brand-700" />
          Tra cứu Tài khoản KDL &amp; Khách hàng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Chỉ đọc hồ sơ và thống kê đơn hàng / sự cố để đối soát vận hành (không hiển thị mật khẩu hay mã nội bộ).
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button type="button" onClick={() => vm.changeLoai('kdl')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${vm.loai === 'kdl' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <Building2 className="h-4 w-4" /> Khu du lịch
          </button>
          <button type="button" onClick={() => vm.changeLoai('kh')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${vm.loai === 'kh' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <Users className="h-4 w-4" /> Khách hàng
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <label className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={vm.q}
              onChange={(e) => vm.changeQuery(e.target.value)}
              placeholder={vm.loai === 'kdl' ? 'Tìm tên KDL, email...' : 'Tìm tên, SĐT, email...'}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </label>
          {vm.loai === 'kdl' && (
            <select value={vm.danhGia} onChange={(e) => vm.changeDanhGia(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700">
              <option value="">Mọi mức sao</option>
              <option value="4">Từ 4.0★ trở lên</option>
              <option value="3">Từ 3.0★ trở lên</option>
              <option value="2">Từ 2.0★ trở lên</option>
            </select>
          )}
        </div>
      </div>

      {vm.error ? (
        <ErrorState message={vm.error.message} onRetry={vm.reload} />
      ) : vm.loading ? (
        <PageSkeleton rows={5} />
      ) : vm.items.length === 0 ? (
        <EmptyState icon={UserSearch} title="Không tìm thấy tài khoản phù hợp" description="Thử đổi từ khóa tìm kiếm hoặc mức điểm đánh giá." />
      ) : vm.loai === 'kdl' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Khu du lịch</th>
                <th className="px-4 py-3 text-left">Email liên hệ</th>
                <th className="px-4 py-3 text-left">Khu vực</th>
                <th className="px-4 py-3 text-center">Đánh giá</th>
                <th className="px-4 py-3 text-center">Đơn hàng</th>
                <th className="px-4 py-3 text-center">Sự cố</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vm.items.map((row) => (
                <tr key={row.kdl_slug} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3"><EntityNewTabLink type="kdl" slug={row.kdl_slug} label={row.kdl_ten} className="text-sm font-bold" /></td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.email}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{[row.xa_ten, row.tinh_ten].filter(Boolean).join(', ') || '—'}</td>
                  <td className="px-4 py-3 text-center text-xs font-bold text-amber-600">
                    <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {Number(row.danh_gia || 0).toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-800 tabular-nums">{row.so_don}</td>
                  <td className="px-4 py-3 text-center font-bold tabular-nums text-rose-600">{row.so_su_co}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Họ tên khách</th>
                <th className="px-4 py-3 text-left">Số điện thoại</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Ngày sinh</th>
                <th className="px-4 py-3 text-center">Đơn hàng</th>
                <th className="px-4 py-3 text-center">Sự cố</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vm.items.map((row) => (
                <tr key={row.kh_token} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-bold text-slate-900">{row.kh_ten}</td>
                  <td className="px-4 py-3 text-xs text-slate-700 tabular-nums">{row.sdt}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.email || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.ngay_sinh ? formatDateVN(row.ngay_sinh) : '—'}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-800 tabular-nums">{row.so_don}</td>
                  <td className="px-4 py-3 text-center font-bold tabular-nums text-rose-600">{row.so_su_co}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {vm.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" disabled={vm.page <= 1} onClick={() => vm.setPage(vm.page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Trước</button>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">{vm.page}/{vm.meta.totalPages}</span>
          <button type="button" disabled={vm.page >= vm.meta.totalPages} onClick={() => vm.setPage(vm.page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Sau</button>
        </div>
      )}
    </div>
  );
}
