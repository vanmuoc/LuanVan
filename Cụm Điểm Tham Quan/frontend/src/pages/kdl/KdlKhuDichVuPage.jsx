import { Map } from 'lucide-react';
import { KdlCatalogTab } from '../../components/kdl/KdlCatalogTab';

const FIELDS = [
  { key: 'kdv_ten', label: 'Tên khu dịch vụ', required: true, placeholder: 'Ví dụ: Khu ẩm thực' },
  { key: 'kdv_mota', label: 'Mô tả', type: 'textarea' },
];

const COLUMNS = [
  { key: 'kdv_ten', label: 'Khu dịch vụ' },
  { key: 'kdv_mota', label: 'Mô tả', render: (r) => r.kdv_mota || '—' },
];

export default function KdlKhuDichVuPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Map className="w-6 h-6 text-brand-700" />
          <span>Khu dịch vụ nội bộ</span>
        </h1>
        <p className="text-sm text-slate-500">
          Chia Khu du lịch thành các khu vực (ẩm thực, vui chơi, nghỉ dưỡng...). Mỗi dịch vụ phải gắn ít nhất một
          khu dịch vụ, nên không thể xóa khu cuối cùng của một dịch vụ.
        </p>
      </div>

      <KdlCatalogTab
        kind="khu-dich-vu"
        maKey="kdv_ma"
        itemLabel="khu dịch vụ"
        addLabel="Thêm khu dịch vụ"
        columns={COLUMNS}
        fields={FIELDS}
        emptyDescription="Tạo khu dịch vụ đầu tiên để bắt đầu bố trí sản phẩm trong Khu du lịch."
      />
    </div>
  );
}
