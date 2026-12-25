import { Eye } from 'lucide-react';

/** Dải cảnh báo hiển thị khi Sàn/chủ KDL xem trước sản phẩm chưa được duyệt. */
export function PreviewModeBanner({ lyDo }) {
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-3">
      <Eye className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
      <div className="text-sm text-amber-900 space-y-0.5">
        <p className="font-semibold">Chế độ xem trước nội bộ</p>
        <p className="text-amber-800">
          Nội dung chưa được Sàn duyệt nên chỉ chủ KDL và Sàn xem được; khách hàng sẽ nhận trang không tồn tại.
        </p>
        {lyDo && (
          <p className="text-amber-800">
            <span className="font-semibold">Ghi chú gần nhất: </span>
            {lyDo}
          </p>
        )}
      </div>
    </div>
  );
}
