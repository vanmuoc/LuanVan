import { useState } from 'react';
import { FolderTree } from 'lucide-react';
import { KdlCatalogTab } from '../../components/kdl/KdlCatalogTab';
import { CatalogIconCell } from '../../components/common/CatalogIconCell';

const DV_FIELDS = [
  { key: 'dmdvkdl_ten', label: 'Tên danh mục dịch vụ', required: true, placeholder: 'Ví dụ: Đồ uống' },
  { key: 'dmdvkdl_icon', label: 'Icon danh mục dịch vụ', type: 'icon', placeholder: 'Hoặc nhập emoji (VD: 🥤)' },
  { key: 'dmdvkdl_mota', label: 'Mô tả', type: 'textarea' },
];

const DV_COLUMNS = [
  { key: 'dmdvkdl_ten', label: 'Danh mục dịch vụ' },
  { key: 'dmdvkdl_icon', label: 'Icon', card: 'media', render: (r) => <CatalogIconCell value={r.dmdvkdl_icon} alt={r.dmdvkdl_ten} /> },
  { key: 'dmdvkdl_mota', label: 'Mô tả', render: (r) => r.dmdvkdl_mota || '—' },
];

const DTQ_FIELDS = [
  { key: 'dmdtq_ten', label: 'Tên danh mục điểm tham quan', required: true, placeholder: 'Ví dụ: Khu bảo tồn' },
  { key: 'dmdtq_icon', label: 'Icon danh mục điểm tham quan', type: 'icon', placeholder: 'Hoặc nhập emoji (VD: 🌿)' },
  { key: 'dmdtq_mota', label: 'Mô tả', type: 'textarea' },
];

const DTQ_COLUMNS = [
  { key: 'dmdtq_ten', label: 'Danh mục điểm tham quan' },
  { key: 'dmdtq_icon', label: 'Icon', card: 'media', render: (r) => <CatalogIconCell value={r.dmdtq_icon} alt={r.dmdtq_ten} /> },
  { key: 'dmdtq_mota', label: 'Mô tả', render: (r) => r.dmdtq_mota || '—' },
];

export default function KdlDanhMucPage() {
  const [tab, setTab] = useState('dv');

  const tabClass = (key) =>
    `touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
      tab === key ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <FolderTree className="w-6 h-6 text-brand-700" />
          <span>Danh mục Dịch vụ &amp; Điểm tham quan</span>
        </h1>
        <p className="text-sm text-slate-500">
          Danh mục phân loại riêng của Khu du lịch. Chỉ xóa được khi danh mục không còn chứa dịch vụ hoặc điểm
          tham quan.
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        <button type="button" onClick={() => setTab('dv')} className={tabClass('dv')}>
          Danh mục Dịch vụ
        </button>
        <button type="button" onClick={() => setTab('dtq')} className={tabClass('dtq')}>
          Danh mục Điểm tham quan
        </button>
      </div>

      {tab === 'dv' ? (
        <KdlCatalogTab
          kind="danh-muc-dich-vu"
          maKey="dmdvkdl_ma"
          itemLabel="danh mục dịch vụ"
          addLabel="Thêm danh mục dịch vụ"
          columns={DV_COLUMNS}
          fields={DV_FIELDS}
          emptyDescription="Tạo danh mục dịch vụ đầu tiên để nhóm các dịch vụ cùng loại."
        />
      ) : (
        <KdlCatalogTab
          kind="danh-muc-dtq"
          maKey="dmdtq_ma"
          itemLabel="danh mục điểm tham quan"
          addLabel="Thêm danh mục điểm tham quan"
          columns={DTQ_COLUMNS}
          fields={DTQ_FIELDS}
          emptyDescription="Tạo danh mục điểm tham quan đầu tiên để nhóm các điểm tham quan cùng loại."
        />
      )}
    </div>
  );
}
