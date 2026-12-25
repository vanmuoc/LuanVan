import { Clock } from 'lucide-react';
import { useKdlKhungGio } from '../../hooks/useKdlConfig';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { CrudSection } from '../../components/common/CrudSection';

const FIELDS = [
  { key: 'kgpvkdl_ten', label: 'Tên khung giờ', required: true, placeholder: 'Ví dụ: Ca sáng' },
  {
    key: 'kgpvkdl_batdau',
    label: 'Giờ bắt đầu',
    type: 'time',
    required: true,
    fromItem: (v) => (v ? String(v).slice(0, 5) : ''),
  },
  {
    key: 'kgpvkdl_ketthuc',
    label: 'Giờ kết thúc',
    type: 'time',
    required: true,
    hint: 'Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng một ngày (không hỗ trợ ca qua đêm).',
    fromItem: (v) => (v ? String(v).slice(0, 5) : ''),
  },
  {
    key: 'kgpvkdl_trangthai',
    label: 'Trạng thái phục vụ',
    type: 'select',
    defaultValue: 'true',
    options: [
      { value: 'true', label: 'Đang hoạt động' },
      { value: 'false', label: 'Ngừng phục vụ' },
    ],
    fromItem: (v) => (v === false || v === 'false' ? 'false' : 'true'),
  },
  { key: 'kgpvkdl_mota', label: 'Mô tả', type: 'textarea' },
];

const COLUMNS = [
  { key: 'kgpvkdl_ten', label: 'Khung giờ' },
  {
    key: 'kgpvkdl_batdau',
    label: 'Thời gian',
    render: (r) => `${String(r.kgpvkdl_batdau || '').slice(0, 5)} – ${String(r.kgpvkdl_ketthuc || '').slice(0, 5)}`,
  },
  {
    key: 'kgpvkdl_trangthai',
    label: 'Trạng thái',
    render: (r) =>
      r.kgpvkdl_trangthai ? (
        <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
          Đang hoạt động
        </span>
      ) : (
        <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
          Ngừng phục vụ
        </span>
      ),
  },
  { key: 'kgpvkdl_mota', label: 'Mô tả', render: (r) => r.kgpvkdl_mota || '—' },
];

function toPayload(form) {
  return {
    kgpvkdl_ten: form.kgpvkdl_ten,
    kgpvkdl_batdau: form.kgpvkdl_batdau,
    kgpvkdl_ketthuc: form.kgpvkdl_ketthuc,
    kgpvkdl_mota: form.kgpvkdl_mota,
    kgpvkdl_trangthai: String(form.kgpvkdl_trangthai) !== 'false',
  };
}

export default function KdlKhungGioPage() {
  const { items, loading, error, reload, create, update, remove } = useKdlKhungGio();
  const toast = useToast();

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Clock className="w-6 h-6 text-brand-700" />
          <span>Khung giờ phục vụ</span>
        </h1>
        <p className="text-sm text-slate-500">
          Khung giờ đã phát sinh trong lịch trình sẽ không bị xóa cứng mà tự động chuyển sang trạng thái Ngừng
          phục vụ để giữ nguyên dữ liệu lịch sử.
        </p>
      </div>

      <CrudSection
        items={items}
        columns={COLUMNS}
        fields={FIELDS}
        idKey="kgpvkdl_ma"
        nameKey="kgpvkdl_ten"
        itemLabel="khung giờ"
        addLabel="Thêm khung giờ"
        emptyDescription="Tạo khung giờ đầu tiên để Khu du lịch xếp lịch trình và giá theo ca."
        onCreate={async (form) => {
          await create(toPayload(form));
        }}
        onUpdate={async (item, form) => {
          await update(item.kgpvkdl_ma, toPayload(form));
        }}
        onDelete={async (item) => remove(item.kgpvkdl_ma)}
        onSuccess={(msg) => toast.success(msg)}
        onError={(err) => toast.error(toApiError(err).message)}
      />
    </div>
  );
}
