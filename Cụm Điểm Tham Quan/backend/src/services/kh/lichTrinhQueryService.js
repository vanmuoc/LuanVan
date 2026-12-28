const ltModel = require('../../models/kh/lichTrinhModel');
const detailModel = require('../../models/kh/chiTietLichTrinhModel');
const itemService = require('./lichTrinhItemService');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { toCents, fromCents } = require('../../shared/utils/money');
const paymentWindow = require('./paymentWindow');

function decorateDetail(row) {
  return {
    loai: row.loai,
    item_token: itemService.itemTokenOf(row),
    ten: row.ten,
    slug: encodeEntitySlug(row.ten, row.ma),
    kdl_ten: row.kdl_ten,
    kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
    dtv_ten: row.dtv_ten,
    kgpvkdl_ten: row.kgpvkdl_ten,
    gio_bat_dau: itemService.hhmm(row.gio_bat_dau),
    gio_ket_thuc: itemService.hhmm(row.gio_ket_thuc),
    ngay: row.ngay_vn,
    gio: row.gio,
    thoidiemdukien: row.thoidiemdukien,
    soluong: Number(row.soluong),
    dongia: String(row.dongia),
    thanhtien: String(row.thanhtien),
    ghichu: row.ghichu || null,
  };
}

function decorateLt(row, chiTiet, giuCho = null) {
  const totalCents = chiTiet.reduce((sum, item) => sum + toCents(item.thanhtien), 0n);
  return {
    lt_token: encodeEntitySlug(row.lt_ten, row.lt_ma),
    lt_ten: row.lt_ten,
    lt_mota: row.lt_mota,
    lt_ngaybatdau: row.lt_ngaybatdau,
    lt_ngayketthuc: row.lt_ngayketthuc,
    lt_thoidiemcapnhat: row.lt_thoidiemcapnhat,
    so_luong: chiTiet.length,
    tong_tien: fromCents(totalCents),
    dang_giu_cho: Boolean(giuCho),
    giu_cho: giuCho,
    chi_tiet: chiTiet,
  };
}

async function loadDetails(ltMas) {
  const map = new Map(ltMas.map((ma) => [ma, []]));
  if (!ltMas.length) return map;
  const [dvRows, dtqRows] = await Promise.all([
    detailModel.listDichVuByLts(ltMas),
    detailModel.listDtqByLts(ltMas),
  ]);
  const rows = [...dvRows, ...dtqRows].sort(
    (a, b) => Date.parse(a.thoidiem_key) - Date.parse(b.thoidiem_key)
  );
  for (const row of rows) {
    const list = map.get(row.lt_ma);
    if (list) list.push(decorateDetail(row));
  }
  return map;
}

async function list(khMa) {
  const rows = await ltModel.listOpen(khMa, paymentWindow.expireAfterSeconds());
  const details = await loadDetails(rows.map((row) => row.lt_ma));
  return rows.map((row) => {
    const window = row.giu_cho_hd_ma ? paymentWindow.windowOf(row.giu_cho_thoidiemlap) : null;
    const giuCho = window
      ? { hd_token: encodeEntitySlug(row.lt_ten, row.giu_cho_hd_ma), ...window }
      : null;
    return decorateLt(row, details.get(row.lt_ma) || [], giuCho);
  });
}

module.exports = { decorateDetail, decorateLt, loadDetails, list };
