import { InboxViewerPanel } from '../../components/common/InboxViewerPanel';

export default function SanInboxPage() {
  return (
    <InboxViewerPanel
      role="san"
      title="Hộp thư Admin Sàn"
      subtitle="Cảnh báo chất lượng, sự cố hoàn tiền và thông báo vận hành toàn sàn."
      emptyText="Chưa có thông báo nào. Cảnh báo chất lượng và sự cố sẽ xuất hiện tại đây."
    />
  );
}
