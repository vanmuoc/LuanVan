const app = require('./src/app');
const env = require('./src/config/env');
const db = require('./src/config/db');
const checkinService = require('./src/services/kdl/kdlOrderCheckinService');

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
