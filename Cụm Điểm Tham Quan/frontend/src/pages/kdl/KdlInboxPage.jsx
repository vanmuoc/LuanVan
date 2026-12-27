import { InboxViewerPanel } from '../../components/common/InboxViewerPanel';

export default function KdlInboxPage() {
  return (
    <InboxViewerPanel
      role="kdl"
      title="Hộp thư Khu du lịch"
      subtitle="Thông báo từ Sàn: duyệt sản phẩm, đối soát SePay, cảnh báo chất lượng và cập nhật vận hành."
      emptyText="Chưa có thông báo nào từ Sàn. Các cập nhật quan trọng sẽ xuất hiện tại đây."
    />
  );
}
