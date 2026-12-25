import { Users } from 'lucide-react';
import { SanCatalogTab } from '../../components/san/SanCatalogTab';

const FIELDS = [
  { key: 'dtv_ten', label: 'Tên đối tượng vé', required: true, placeholder: 'Ví dụ: Người lớn' },
  { key: 'dtv_mota', label: 'Mô tả', type: 'textarea', placeholder: 'Điều kiện áp dụng (nếu có)' },
];

const COLUMNS = [
  { key: 'dtv_ten', label: 'Đối tượng vé' },
  { key: 'dtv_mota', label: 'Mô tả', render: (r) => r.dtv_mota || '—' },
];

export default function SanDoiTuongVePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-brand-700" />
          <span>Danh mục Đối tượng vé</span>
        </h1>
        <p className="text-sm text-slate-500">
          Đối tượng vé dùng để Khu du lịch khai báo giá và tồn vé theo từng nhóm khách (người lớn, trẻ em, người
          cao tuổi...).
        </p>
      </div>

      <SanCatalogTab
        kind="doi-tuong-ve"
        maKey="dtv_ma"
        itemLabel="đối tượng vé"
        addLabel="Thêm đối tượng vé"
        columns={COLUMNS}
        fields={FIELDS}
        emptyDescription="Thêm đối tượng vé đầu tiên để Khu du lịch cấu hình giá và tồn vé."
      />
    </div>
  );
}
