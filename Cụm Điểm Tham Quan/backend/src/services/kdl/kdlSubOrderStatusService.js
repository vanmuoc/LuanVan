const checkinModel = require('../../models/kdl/kdlOrderCheckinModel');
const expiryModel = require('../../models/kdl/kdlOrderExpiryModel');
const readModel = require('../../models/kdl/kdlOrderReadModel');
const notification = require('../../shared/services/notificationService');
const { withTransaction } = require('../../shared/utils/tx');

// Chốt 1 phần đơn KDL sang HOAN_THANH rồi đồng bộ trạng thái đơn tổng.
async function finishSub(client, hdMa, kdlMa, ghichu) {
  const latest = await checkinModel.findLatestSubStatus(hdMa, kdlMa, client);
  if (latest?.trang_thai === 'HOAN_THANH') return false;
  await checkinModel.insertSubStatus(hdMa, kdlMa, 'HOAN_THANH', new Date(Date.now() + 1), ghichu, client);
  await syncParent(client, hdMa);
  return true;
}

async function syncParent(client, hdMa) {
  // Khóa dòng đơn cha để 2 KDL con check-in đồng thời không cùng đọc trạng thái cũ.
  const parentRow = await checkinModel.lockParentOrder(hdMa, client);
  if (!parentRow) return false;
  const subs = await checkinModel.listLatestSubStatuses(hdMa, client);
  if (!subs.length || !subs.every((row) => row.trang_thai === 'HOAN_THANH')) return false;
  const parent = await checkinModel.findLatestParentStatus(hdMa, client);
  if (!parent || parent.trang_thai === 'HOAN_THANH') return false;
  await checkinModel.insertParentStatus(hdMa, 'HOAN_THANH', new Date(Date.now() + 2),
    'Toàn bộ Khu du lịch trong đơn đã hoàn thành', client);
  const info = await checkinModel.findNotifyInfo(hdMa, subs[0].kdl_ma, client);
  if (info?.kh_ma) {
    await notification.notifyKh({
      kh_ma: info.kh_ma,
      ten: 'Chuyến đi đã hoàn thành',
      noidung: `Bạn đã hoàn thành chuyến đi "${info.lt_ten}" tại ${info.kdl_ten}. Hãy chia sẻ cảm nhận của bạn nhé!`,
    }, client);
  }
  return true;
}

// Tự chốt HOAN_THANH cho mọi phần đơn đã thanh toán nhưng quá ca cuối (timer 5 phút + khi tải danh sách).
async function autoCompleteExpiredPaidSubOrders() {
  return withTransaction(async (client) => {
    const rows = await expiryModel.listExpiredSubOrders(client);
    let daChot = 0;
    for (const row of rows) {
      // Khóa dòng phần đơn trước khi đọc trạng thái: không chốt trùng với check-in/timer khác.
      if (!(await readModel.lockSubOrder(row.hd_kdl_ma, row.kdl_ma, client))) continue;
      const latest = await checkinModel.findLatestSubStatus(row.hd_kdl_ma, row.kdl_ma, client);
      if (latest?.trang_thai !== 'DA_THANH_TOAN') continue;
      await finishSub(client, row.hd_kdl_ma, row.kdl_ma, 'Tự động hoàn thành do đã qua ca phục vụ cuối');
      daChot += 1;
    }
    return { da_chot: daChot };
  });
}

module.exports = { finishSub, syncParent, autoCompleteExpiredPaidSubOrders };
