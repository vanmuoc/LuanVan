import { InboxViewerPanel } from '../../components/common/InboxViewerPanel';

export default function KhInboxPage() {
  return (
    <InboxViewerPanel
      role="kh"
      title="Hộp thư thông báo"
      subtitle="Thông báo từ Sàn và các Khu du lịch bạn đã đặt dịch vụ."
      emptyText="Bạn chưa có thông báo nào. Các cập nhật về đơn hàng, khuyến mãi và phản hồi sẽ xuất hiện tại đây."
    />
  );
}
