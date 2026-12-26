const ticketModel = require('../../models/kh/khTicketReadModel');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');

const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

// Chia vé thành 3 nhóm hiển thị: hôm nay, sắp đi, đã dùng/quá ngày.
function groupOf(row, today) {
  if (row.checkin || row.trang_thai === 'HOAN_THANH' || row.ngay < today) return 'da_dung';
  return row.ngay === today ? 'hom_nay' : 'sap_di';
}

function mapTicket(row, today) {
  return {
    ma_ve: row.ma_ve,
    loai: row.loai,
    ten: row.ten,
    slug: encodeEntitySlug(row.ten, row.ma),
    kdl_ten: row.kdl_ten,
    kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
    khu_ten: row.kdv_ten,
    khung_gio: row.khung_gio,
    kgpvkdl_ten: row.kgpvkdl_ten,
    ngay: row.ngay,
    gio: row.gio,
    dtv_ten: row.dtv_ten,
    da_checkin: Boolean(row.checkin),
    thoidiem_checkin: row.checkin,
    hd_token: encodeEntitySlug(row.lt_ten, row.hd_kdl_ma),
    nhom: groupOf(row, today),
  };
}

/** Danh sách vé điện tử của khách, kèm QR (FE render) và bộ đếm theo nhóm thời gian. */
async function listMyTickets(khMa) {
  const rows = await ticketModel.listTicketsByCustomer(khMa);
  const today = todayVN();
  const items = rows.map((row) => mapTicket(row, today));
  const nhom = { hom_nay: 0, sap_di: 0, da_dung: 0 };
  for (const item of items) nhom[item.nhom] += 1;
  return { items, nhom };
}

module.exports = { listMyTickets };
