import { Landmark } from 'lucide-react';
import { SanCatalogTab } from '../../components/san/SanCatalogTab';
import { CatalogIconCell } from '../../components/common/CatalogIconCell';

const FIELDS = [
  { key: 'nhg_ten', label: 'Tên ngân hàng', required: true, placeholder: 'Ví dụ: Vietcombank' },
  {
    key: 'nhg_bin',
    label: 'Mã BIN (VietQR)',
    placeholder: 'Ví dụ: 970436',
    hint: 'Chỉ gồm 4 đến 10 chữ số, dùng để sinh mã VietQR.',
  },
  {
    key: 'nhg_logo',
    label: 'Logo ngân hàng',
    type: 'image',
    hint: 'Tải file ảnh logo (lưu trực tiếp vào thư mục uploads/catalogs).',
  },
];

const COLUMNS = [
  { key: 'nhg_ten', label: 'Ngân hàng' },
  { key: 'nhg_bin', label: 'Mã BIN', render: (r) => r.nhg_bin || '—' },
  {
    key: 'nhg_logo',
    label: 'Logo',
    render: (r) => <CatalogIconCell value={r.nhg_logo} alt={r.nhg_ten} sizeClass="h-7 w-auto max-w-[88px]" />,
  },
];

export default function SanNganHangPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Landmark className="w-6 h-6 text-brand-700" />
          <span>Danh mục Ngân hàng VietQR</span>
        </h1>
        <p className="text-sm text-slate-500">
          Danh mục ngân hàng dùng chung cho tài khoản nhận tiền của Sàn, Khu du lịch và Khách hàng. Mã BIN là cơ
          sở sinh VietQR.
        </p>
      </div>

      <SanCatalogTab
        kind="ngan-hang"
        maKey="nhg_ma"
        itemLabel="ngân hàng"
        addLabel="Thêm ngân hàng"
        columns={COLUMNS}
        fields={FIELDS}
        emptyDescription="Thêm ngân hàng đầu tiên để cấu hình tài khoản nhận tiền."
      />
    </div>
  );
}
