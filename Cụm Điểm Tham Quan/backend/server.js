const app = require('./src/app');
const env = require('./src/config/env');
const db = require('./src/config/db');

const server = app.listen(env.PORT, () => {
  console.log(`[BACKEND] Sàn TMĐT Du lịch đang chạy tại http://localhost:${env.PORT}`);
});

function shutdown(signal) {
  console.log(`[BACKEND] Nhận tín hiệu ${signal}, đang đóng kết nối...`);
  server.close(async () => {
    await db.end().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
