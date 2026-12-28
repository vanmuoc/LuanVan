const app = require('./src/app');
const env = require('./src/config/env');
const db = require('./src/config/db');
const checkinService = require('./src/services/kdl/kdlOrderCheckinService');
const cancelService = require('./src/services/kh/khCancelOrderService');
const holdCancelService = require('./src/services/kh/khHoldCancelService');
const incidentRefundService = require('./src/services/common/incidentRefundService');

const server = app.listen(env.PORT, () => {
  console.log(`[BACKEND] Sàn TMĐT Du lịch đang chạy tại http://localhost:${env.PORT}`);
});

// Timer 5 phút tự chốt HOAN_THANH cho phần đơn đã thanh toán nhưng quá ca phục vụ cuối.
if (env.NODE_ENV !== 'test') {
  const timer = setInterval(() => {
    checkinService.autoCompleteExpiredPaidSubOrders().catch((err) => {
      console.error('[BACKEND] Lỗi tự động chốt đơn quá giờ:', err.message);
    });
  }, 5 * 60 * 1000);
  timer.unref();

  // NC-04: quét đơn giữ chỗ quá hạn thanh toán (3 phút + 60 giây ân hạn) mỗi 20 giây.
  if (env.PAYMENT_EXPIRY_SCAN_MS > 0) {
    const holdTimer = setInterval(() => {
      holdCancelService.autoCancelExpiredHeldOrders().catch((err) => {
        console.error('[BACKEND] Lỗi tự hủy đơn hết hạn giữ chỗ:', err.message);
      });
    }, env.PAYMENT_EXPIRY_SCAN_MS);
    holdTimer.unref();
  }

  // Timer 10 phút tự hủy đơn CHO_THANH_TOAN quá 24 giờ chưa thanh toán.
  const cancelTimer = setInterval(() => {
    cancelService.autoCancelExpiredUnpaidOrders().catch((err) => {
      console.error('[BACKEND] Lỗi tự động hủy đơn quá hạn:', err.message);
    });
  }, 10 * 60 * 1000);
  cancelTimer.unref();

  // Timer 15 phút tự chốt DA_HOAN_TIEN cho phiếu hoàn tiền quá 72 giờ khách chưa phản hồi.
  const refundTimer = setInterval(() => {
    incidentRefundService.autoConfirmRefundsAfter72Hours().catch((err) => {
      console.error('[BACKEND] Lỗi tự chốt hoàn tiền 72 giờ:', err.message);
    });
  }, 15 * 60 * 1000);
  refundTimer.unref();
}

function shutdown(signal) {
  console.log(`[BACKEND] Nhận tín hiệu ${signal}, đang đóng kết nối...`);
  server.close(async () => {
    await db.end().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
