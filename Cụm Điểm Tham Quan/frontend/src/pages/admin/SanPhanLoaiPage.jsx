import { useState } from 'react';
import { Tags } from 'lucide-react';
import { SanCatalogTab } from '../../components/san/SanCatalogTab';
import { CatalogIconCell } from '../../components/common/CatalogIconCell';

const LOAI_DV_FIELDS = [
  { key: 'ldvkql_ten', label: 'Tên loại dịch vụ', required: true, placeholder: 'Ví dụ: Vé tham quan' },
  { key: 'ldvkql_icon', label: 'Icon loại dịch vụ', type: 'icon', placeholder: 'Hoặc nhập emoji (VD: 🎟️)' },
  { key: 'ldvkql_mota', label: 'Mô tả', type: 'textarea' },
];

const LOAI_DV_COLUMNS = [
  { key: 'ldvkql_ten', label: 'Tên loại dịch vụ' },
  { key: 'ldvkql_icon', label: 'Icon', card: 'media', render: (r) => <CatalogIconCell value={r.ldvkql_icon} alt={r.ldvkql_ten} /> },
  { key: 'ldvkql_mota', label: 'Mô tả', render: (r) => r.ldvkql_mota || '—' },
];

const LOAI_DTQ_FIELDS = [
  { key: 'ldtq_ten', label: 'Tên loại điểm tham quan', required: true, placeholder: 'Ví dụ: Bảo tàng' },
  { key: 'ldtq_icon', label: 'Icon loại điểm tham quan', type: 'icon', placeholder: 'Hoặc nhập emoji (VD: 🏛️)' },
  { key: 'ldtq_mota', label: 'Mô tả', type: 'textarea' },
];

const LOAI_DTQ_COLUMNS = [
  { key: 'ldtq_ten', label: 'Tên loại điểm tham quan' },
  { key: 'ldtq_icon', label: 'Icon', card: 'media', render: (r) => <CatalogIconCell value={r.ldtq_icon} alt={r.ldtq_ten} /> },
  { key: 'ldtq_mota', label: 'Mô tả', render: (r) => r.ldtq_mota || '—' },
];

export default function SanPhanLoaiPage() {
  const [tab, setTab] = useState('loai-dv');

  const tabClass = (key) =>
    `touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
      tab === key ? 'bg-ocean-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Tags className="w-6 h-6 text-brand-700" />
          <span>Loại Dịch vụ &amp; Loại Điểm tham quan</span>
        </h1>
        <p className="text-sm text-slate-500">
          Danh mục phân loại dùng để gắn sản phẩm và tính hoa hồng toàn sàn. Không sửa được điểm đánh giá trung
          bình qua màn này.
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        <button type="button" onClick={() => setTab('loai-dv')} className={tabClass('loai-dv')}>
          Loại Dịch vụ
        </button>
        <button type="button" onClick={() => setTab('loai-dtq')} className={tabClass('loai-dtq')}>
          Loại Điểm tham quan
        </button>
      </div>

      {tab === 'loai-dv' ? (
        <SanCatalogTab
          kind="loai-dich-vu"
          maKey="ldvkql_ma"
          itemLabel="loại dịch vụ"
          addLabel="Thêm loại dịch vụ"
          columns={LOAI_DV_COLUMNS}
          fields={LOAI_DV_FIELDS}
          emptyDescription="Thêm loại dịch vụ đầu tiên để Khu du lịch gắn vào sản phẩm."
        />
      ) : (
        <SanCatalogTab
          kind="loai-diem-tham-quan"
          maKey="ldtq_ma"
          itemLabel="loại điểm tham quan"
          addLabel="Thêm loại điểm tham quan"
          columns={LOAI_DTQ_COLUMNS}
          fields={LOAI_DTQ_FIELDS}
          emptyDescription="Thêm loại điểm tham quan đầu tiên để Khu du lịch gắn vào điểm tham quan."
        />
      )}
    </div>
  );
}
