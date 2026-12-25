import { Layers } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';

export default function MilestonePlaceholderPage({ title, milestone = 'Chặng tiếp theo', description }) {
  return (
    <div className="py-6">
      <EmptyState
        icon={Layers}
        title={title || 'Phân hệ đang chờ triển khai'}
        description={
          description ||
          `Màn hình này đã được định tuyến sẵn trên thanh điều hướng và sẽ được hoàn thiện trọn gói E2E tại ${milestone} theo lộ trình 6 chặng.`
        }
      />
    </div>
  );
}
