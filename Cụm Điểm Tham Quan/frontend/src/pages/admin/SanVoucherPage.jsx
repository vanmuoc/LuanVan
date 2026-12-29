import { TicketPercent } from 'lucide-react';
import { useSanVouchers } from '../../hooks/useSanVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { CrudSection } from '../../components/common/CrudSection';
import { ListFooter } from '../../components/common/ListFooter';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { formatDateTimeVN, toLocalInputVN } from '../../utils/formatters';

const FIELDS = [
  { key: 'mgg_san_ten', label: 'Tên voucher', required: true, maxLength: 100, placeholder: 'Ví dụ: Voucher toàn sàn 15%' },
  { key: 'mgg_san_phantramgiam', label: '% Giảm giá', type: 'number', required: true, min: 0.01, max: 100, step: 0.01, placeholder: '15' },
  { key: 'mgg_san_soluongconlai', label: 'Số lượt còn lại', type: 'number', required: true, min: 0, step: 1, placeholder: '100' },
  {
    key: 'mgg_san_thoidiembatdau',
    label: 'Bắt đầu áp dụng',
    type: 'datetime-local',
    required: true,
    fromItem: toLocalInputVN,
  },
  {
    key: 'mgg_san_thoidiemketthuc',
    label: 'Kết thúc áp dụng',
    type: 'datetime-local',
    required: true,
    fromItem: toLocalInputVN,
  },
  {
    key: 'mgg_san_giatridontoithieu',
    label: 'Giá trị đơn tối thiểu (VNĐ)',
    type: 'number',
    min: 0,
    step: 0.01,
    placeholder: 'Không yêu cầu',
    hint: 'Để trống nếu áp dụng cho mọi giá trị đơn.',
  },
  { key: 'mgg_san_hinhanh', label: 'Ảnh voucher', type: 'image', removeKey: 'remove_hinhanh' },
  { key: 'mgg_san_video', label: 'Video voucher', type: 'video', removeKey: 'remove_video' },
  { key: 'mgg_san_mota', label: 'Mô tả voucher', type: 'textarea', required: true, placeholder: 'Mô tả điều kiện áp dụng voucher...' },
  {
    key: 'mgg_san_trangthai',
    label: 'Bật mã ngay sau khi lưu',
    type: 'checkbox',
    defaultValue: true,
    hint: 'Khi tắt mã, khách đã lưu mã sẽ nhận thông báo.',
  },
  {
    key: 'thong_bao_toan_san',
    label: 'Gửi thông báo voucher mới tới toàn bộ khách hàng',
    type: 'checkbox',
    defaultValue: false,
    hint: 'Chỉ áp dụng khi tạo mới. Hệ thống gửi thông báo tới hộp thư của mọi khách hàng.',
  },
];

const COLUMNS = [
  { key: 'mgg_san_ten', label: 'Voucher' },
  {
    key: 'mgg_san_phantramgiam',
    label: '% giảm',
    card: 'hero',
    render: (r) => `${Number(r.mgg_san_phantramgiam || 0).toLocaleString('vi-VN')}%`,
  },
  {
    key: 'hieu_luc',
    label: 'Hiệu lực',
    card: 'wide',
    render: (r) => `${formatDateTimeVN(r.mgg_san_thoidiembatdau)} → ${formatDateTimeVN(r.mgg_san_thoidiemketthuc)}`,
  },
  {
    key: 'mgg_san_soluongconlai',
    label: 'Còn lại',
    render: (r) => Number(r.mgg_san_soluongconlai || 0).toLocaleString('vi-VN'),
  },
  {
    key: 'luot_luu',
    label: 'Khách đã lưu',
    render: (r) => Number(r.luot_luu || 0).toLocaleString('vi-VN'),
  },
  {
    key: 'mgg_san_trangthai',
    label: 'Trạng thái',
    card: 'badge',
    render: (r) => (
      <span
        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
          r.mgg_san_trangthai ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
        }`}
      >
        {r.mgg_san_trangthai ? 'Đang bật' : 'Đã tắt'}
      </span>
    ),
  },
];

function toPayload(form) {
  return {
    mgg_san_ten: form.mgg_san_ten,
    mgg_san_mota: form.mgg_san_mota,
    mgg_san_hinhanh: form.mgg_san_hinhanh,
    mgg_san_video: form.mgg_san_video,
    ...(form.remove_hinhanh ? { remove_hinhanh: true } : {}),
    ...(form.remove_video ? { remove_video: true } : {}),
    mgg_san_thoidiembatdau: form.mgg_san_thoidiembatdau,
    mgg_san_thoidiemketthuc: form.mgg_san_thoidiemketthuc,
    mgg_san_soluongconlai: form.mgg_san_soluongconlai,
    mgg_san_phantramgiam: form.mgg_san_phantramgiam,
    mgg_san_giatridontoithieu: form.mgg_san_giatridontoithieu,
    mgg_san_trangthai: Boolean(form.mgg_san_trangthai),
    thong_bao_toan_san: Boolean(form.thong_bao_toan_san),
  };
}

export default function SanVoucherPage() {
  const v = useSanVouchers();
  const { items, loading, error, reload, create, update, remove } = v;
  const toast = useToast();

  if (loading && items.length === 0) return <PageSkeleton rows={4} />;
  if (error && items.length === 0) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <TicketPercent className="w-6 h-6 text-brand-700" /> Mã giảm giá toàn sàn
        </h1>
        <p className="text-sm text-slate-500">
          Voucher áp dụng cho mọi đơn hàng trên sàn. Khi tắt mã, khách đã lưu mã sẽ nhận thông báo để chọn ưu đãi khác.
        </p>
      </header>

      <CrudSection
        items={items}
        columns={COLUMNS}
        fields={FIELDS}
        idKey="mgg_san_ma"
        nameKey="mgg_san_ten"
        itemLabel="voucher"
        addLabel="Tạo voucher"
        emptyTitle="Chưa có voucher toàn sàn"
        emptyDescription="Tạo voucher đầu tiên để kích cầu đặt đơn trên toàn sàn."
        cardView
        cardTone="accent"
        card={{ coverKey: 'mgg_san_hinhanh', descKey: 'mgg_san_mota' }}
        totalCount={v.meta.total}
        footer={items.length > 0 ? (
          <ListFooter
            sentinelRef={v.sentinelRef} page={v.page} pageSize={v.pageSize} meta={v.meta}
            shown={items.length} loadingMore={v.loadingMore} hasMore={v.hasMore}
            error={items.length > 0 ? error : null} onPageSize={v.setPageSize}
            onGoto={v.goToPage} onRetry={v.loadMore} unit="voucher"
          />
        ) : null}
        onCreate={async (form) => {
          await create(toPayload(form));
        }}
        onUpdate={async (item, form) => {
          await update(item.mgg_san_ma, toPayload(form));
        }}
        onDelete={(item) => remove(item.mgg_san_ma)}
        onSuccess={(message) => toast.success(message)}
        onError={(err) => toast.error(toApiError(err).message)}
      />
    </div>
  );
}
