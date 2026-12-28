import { useState } from 'react';
import { CheckCircle2, Copy, Check, Save, Share2 } from 'lucide-react';
import { formatDateTimeVN } from '../../utils/formatters';

export function SePayWebhookCard({
  actorLabel = 'Khách hàng / Đối tác',
  webhookUrl = '',
  webhookLoading = false,
  webhookError = '',
  onRetryWebhook,
  secretValue = '',
  onSecretChange,
  daLuuSecret = false,
  thoiDiemLuuSecret = null,
  submitting = false,
  submitLabel = 'Lưu toàn bộ thông tin',
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const linkPlaceholder = webhookLoading
    ? 'Đang tạo đường link Webhook...'
    : webhookError
      ? 'Chưa tạo được đường link Webhook'
      : 'Đường link Webhook sẽ hiển thị tại đây';

  return (
    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 sm:p-6 space-y-4">
      <div>
        <div className="flex items-center gap-2 text-slate-900 font-bold text-base sm:text-lg">
          <Share2 className="w-5 h-5 text-indigo-600" />
          <span>Cấu hình tự động nhận tiền (SePay)</span>
        </div>
        <p className="text-xs sm:text-sm text-indigo-600 mt-1">
          Để hệ thống tự động cập nhật khi {actorLabel} chuyển tiền, bạn cần cấu hình Webhook trên trang SePay của bạn.
        </p>
      </div>

      {/* 1. Đường link Webhook của bạn */}
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-slate-800">
          1. Đường link Webhook của bạn
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            readOnly
            value={webhookUrl}
            placeholder={linkPlaceholder}
            className="flex-1 px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-slate-700 text-xs sm:text-sm font-mono focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            disabled={!webhookUrl || webhookLoading}
            className="touch-target inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-sm font-semibold shadow-sm transition shrink-0"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Đã Copy' : 'Copy Link'}</span>
          </button>
        </div>

        {webhookError && (
          <div className="flex items-center justify-between gap-2 pt-1 text-xs sm:text-sm text-rose-600">
            <span>{webhookError}</span>
            {onRetryWebhook && (
              <button
                type="button"
                onClick={onRetryWebhook}
                className="touch-target shrink-0 px-3 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold"
              >
                Thử lại
              </button>
            )}
          </div>
        )}

        {webhookUrl && (
          <p className="text-xs text-indigo-600 leading-relaxed">
            Copy đường link này dán vào mục Webhook trên SePay. Với tài khoản mới, link chỉ bắt đầu nhận
            Webhook sau khi bạn bấm Lưu tài khoản.
          </p>
        )}
      </div>

      {/* 2. Mã bảo mật (Webhook Secret) — WRITE_ONLY */}
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-slate-800">
          2. Mã bảo mật (Webhook Secret)
        </label>
        <input
          type="password"
          autoComplete="new-password"
          value={secretValue}
          onChange={(e) => onSecretChange?.(e.target.value)}
          placeholder={
            daLuuSecret
              ? 'Đã lưu secret — để trống nếu không đổi'
              : 'Dán Secret Key (HMAC-SHA256) hoặc API Key của webhook SePay (ít nhất 6 ký tự)'
          }
          className="w-full px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        {daLuuSecret && thoiDiemLuuSecret && (
          <p className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-700 pt-0.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>
              Đã lưu chuỗi bạn nhập vào lúc {formatDateTimeVN(thoiDiemLuuSecret)}. Chỉ nhập khi bạn muốn đổi secret mới.
            </span>
          </p>
        )}

        <p className="text-xs text-indigo-600 leading-relaxed">
          * Đây là <strong>Secret Key</strong> (nếu chọn HMAC-SHA256) hoặc <strong>API Key</strong> (nếu chọn API Key) trong mục Bảo mật của webhook SePay,{' '}
          <strong>không phải mật khẩu đăng nhập</strong> — nếu trình duyệt gợi ý mật khẩu thì bỏ qua. Hệ thống không hiển thị lại mã đầy đủ.
        </p>
      </div>

      <div className="pt-2 border-t border-indigo-100 flex justify-end">
        <button
          type="submit"
          disabled={submitting || webhookLoading || !webhookUrl}
          className="touch-target inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold shadow transition"
        >
          <Save className="w-4 h-4" />
          <span>{submitting ? 'Đang lưu...' : submitLabel}</span>
        </button>
      </div>
    </div>
  );
}
