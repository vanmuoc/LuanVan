import { MapPinCheck } from 'lucide-react';
import { useSanModeration } from '../../hooks/useSanModeration';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ModerationBoard } from '../../components/common/ModerationBoard';
import { ListFooter } from '../../components/common/ListFooter';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { formatDateTimeVN } from '../../utils/formatters';

const COLUMNS = [
  { key: 'dtq_ten', label: 'Điểm tham quan', render: (r) => <EntityNewTabLink type="diem-tham-quan" slug={r.dtq_slug} label={r.dtq_ten} /> },
  { key: 'kdl_ten', label: 'Khu du lịch', render: (r) => <EntityNewTabLink type="kdl" slug={r.kdl_slug} label={r.kdl_ten} /> },
  { key: 'dtq_sovetoidatrongngay', label: 'Vé tối đa/ngày' },
  { key: 'thoidiem', label: 'Cập nhật gần nhất', render: (r) => formatDateTimeVN(r.thoidiem) },
];

export default function SanDuyetDtqPage() {
  const mod = useSanModeration('diem-tham-quan');
  const toast = useToast();

  const onDecide = async (ma, payload) => {
    try {
      const res = await mod.moderate(ma, payload);
      toast.success(res?.message || 'Đã ghi quyết định kiểm duyệt');
    } catch (err) {
      toast.error(toApiError(err).message);
      throw err;
    }
  };

  return (
    <ModerationBoard
      title="Kiểm duyệt Điểm tham quan"
      subtitle="Duyệt, từ chối hoặc đình chỉ điểm tham quan do các khu du lịch gửi lên. Khi từ chối/đình chỉ bắt buộc nêu lý do để KDL chỉnh sửa."
      icon={MapPinCheck}
      items={mod.items}
      counts={mod.counts}
      filterTab={mod.filterTab}
      onFilterTab={mod.setFilterTab}
      loading={mod.loading}
      error={mod.error}
      reload={mod.reload}
      onDecide={onDecide}
      columns={COLUMNS}
      idKey="dtq_ma"
      nameKey="dtq_ten"
      footer={mod.items.length > 0 ? (
        <ListFooter
          sentinelRef={mod.sentinelRef} page={mod.page} pageSize={mod.pageSize} meta={mod.meta}
          shown={mod.items.length} loadingMore={mod.loadingMore} hasMore={mod.hasMore}
          error={mod.items.length > 0 ? mod.error : null} onPageSize={mod.setPageSize}
          onGoto={mod.goToPage} onRetry={mod.loadMore} unit="hồ sơ điểm tham quan"
        />
      ) : null}
    />
  );
}
