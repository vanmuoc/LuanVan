import { TicketPercent } from 'lucide-react';
import { useKdlVouchers } from '../../hooks/useKdlVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { CrudSection } from '../../components/common/CrudSection';
import { ListFooter } from '../../components/common/ListFooter';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { formatDateTimeVN, toLocalInputVN } from '../../utils/formatters';

const FIELDS = [
  { key: 'mgg_kdl_ten', label: 'Tên mã giảm giá', required: true, maxLength: 100, placeholder: 'Ví dụ: Giảm 10% vé cáp treo' },
  { key: 'mgg_kdl_phantram', label: '% Giảm giá', type: 'number', required: true, min: 0.01, max: 100, step: 0.01, placeholder: '10' },
  { key: 'mgg_kdl_soluongconlai', label: 'Số lượt còn lại', type: 'number', required: true, min: 0, step: 1, placeholder: '50' },
  {
    key: 'mgg_kdl_thoigianbatdau',
    label: 'Bắt đầu áp dụng',
    type: 'datetime-local',
    required: true,
    fromItem: toLocalInputVN,
  },
  {
    key: 'mgg_kdl_thoigianketthuc',
    label: 'Kết thúc áp dụng',
    type: 'datetime-local',
    required: true,
    fromItem: toLocalInputVN,
  },
  {
    key: 'mgg_kdl_sotiengiamtoidamoilan',
    label: 'Giảm tối đa mỗi lần (VNĐ)',
    type: 'number',
    min: 0,
    step: 0.01,
    placeholder: 'Không giới hạn',
    hint: 'Để trống nếu không giới hạn số tiền giảm.',
  },
  {
    key: 'mgg_kdl_hinhanh',
    label: 'Ảnh voucher',
    type: 'image',
    removeKey: 'remove_hinhanh',
    hint: 'Ảnh minh họa hiển thị trên thẻ voucher.',
  },
  { key: 'mgg_kdl_mota', label: 'Mô tả điều kiện áp dụng', type: 'textarea', placeholder: 'Mô tả ngắn gọn điều kiện sử dụng mã...' },
  {
    key: 'mgg_kdl_trangthai',
    label: 'Bật mã ngay sau khi lưu',
    type: 'checkbox',
    defaultValue: true,
    hint: 'Khi bật, khách đang theo dõi KDL sẽ nhận thông báo ưu đãi mới.',
  },
];

const COLUMNS = [
  { key: 'mgg_kdl_ten', label: 'Mã giảm giá' },
  {
    key: 'mgg_kdl_phantram',
    label: '% giảm',
    card: 'hero',
    render: (r) => `${Number(r.mgg_kdl_phantram || 0).toLocaleString('vi-VN')}%`,
  },
  {
    key: 'hieu_luc',
    label: 'Hiệu lực',
    card: 'wide',
    render: (r) => `${formatDateTimeVN(r.mgg_kdl_thoigianbatdau)} → ${formatDateTimeVN(r.mgg_kdl_thoigianketthuc)}`,
  },
  {
    key: 'mgg_kdl_tongthoigian',
    label: 'Tổng giờ',
    render: (r) => `${Number(r.mgg_kdl_tongthoigian || 0).toLocaleString('vi-VN')} giờ`,
  },
  {
    key: 'mgg_kdl_soluongconlai',
    label: 'Còn lại',
    render: (r) => Number(r.mgg_kdl_soluongconlai || 0).toLocaleString('vi-VN'),
  },
  {
    key: 'luot_luu',
    label: 'Khách đã lưu',
    render: (r) => Number(r.luot_luu || 0).toLocaleString('vi-VN'),
  },
  {
    key: 'mgg_kdl_trangthai',
    label: 'Trạng thái',
    card: 'badge',
    render: (r) => (
      <span
        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
          r.mgg_kdl_trangthai ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
        }`}
      >
        {r.mgg_kdl_trangthai ? 'Đang bật' : 'Đã tắt'}
      </span>
    ),
  },
];

function toPayload(form) {
  return {
    mgg_kdl_ten: form.mgg_kdl_ten,
    mgg_kdl_mota: form.mgg_kdl_mota,
    mgg_kdl_hinhanh: form.mgg_kdl_hinhanh,
    ...(form.remove_hinhanh ? { remove_hinhanh: true } : {}),
    mgg_kdl_thoigianbatdau: form.mgg_kdl_thoigianbatdau,
    mgg_kdl_thoigianketthuc: form.mgg_kdl_thoigianketthuc,
    mgg_kdl_soluongconlai: form.mgg_kdl_soluongconlai,
    mgg_kdl_phantram: form.mgg_kdl_phantram,
    mgg_kdl_sotiengiamtoidamoilan: form.mgg_kdl_sotiengiamtoidamoilan,
    mgg_kdl_trangthai: Boolean(form.mgg_kdl_trangthai),
  };
}

export default function KdlVoucherPage() {
  const v = useKdlVouchers();
  const { items, loading, error, reload, create, update, remove } = v;
  const toast = useToast();

  if (loading && items.length === 0) return <PageSkeleton rows={4} />;
  if (error && items.length === 0) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <TicketPercent className="w-6 h-6 text-brand-700" /> Mã giảm giá của KDL
        </h1>
        <p className="text-sm text-slate-500">
          Tạo ưu đãi riêng cho khách của KDL. Khi bật mã, khách đang theo dõi KDL sẽ nhận thông báo; khi tắt mã,
          khách đã lưu mã cũng được thông báo để chọn ưu đãi khác.
        </p>
      </header>

      <CrudSection
        items={items}
        columns={COLUMNS}
        fields={FIELDS}
        idKey="mgg_kdl_ma"
        nameKey="mgg_kdl_ten"
        itemLabel="mã giảm giá"
        addLabel="Tạo mã giảm giá"
        emptyTitle="Chưa có mã giảm giá nào"
        emptyDescription="Tạo mã đầu tiên để thu hút khách đặt dịch vụ của KDL."
        cardView
        cardTone="accent"
        card={{ coverKey: 'mgg_kdl_hinhanh', descKey: 'mgg_kdl_mota' }}
        totalCount={v.meta.total}
        footer={items.length > 0 ? (
          <ListFooter
            sentinelRef={v.sentinelRef} page={v.page} pageSize={v.pageSize} meta={v.meta}
            shown={items.length} loadingMore={v.loadingMore} hasMore={v.hasMore}
            error={items.length > 0 ? error : null} onPageSize={v.setPageSize}
            onGoto={v.goToPage} onRetry={v.loadMore} unit="mã giảm giá"
          />
        ) : null}
        onCreate={async (form) => {
          await create(toPayload(form));
        }}
        onUpdate={async (item, form) => {
          await update(item.mgg_kdl_ma, toPayload(form));
        }}
        onDelete={(item) => remove(item.mgg_kdl_ma)}
        onSuccess={(message) => toast.success(message)}
        onError={(err) => toast.error(toApiError(err).message)}
      />
    </div>
  );
}
