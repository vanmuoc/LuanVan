const ltModel = require('../../models/kh/lichTrinhModel');
const detailModel = require('../../models/kh/chiTietLichTrinhModel');
const itemService = require('./lichTrinhItemService');
const { MAX_OPEN } = require('./lichTrinhService');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const DAY_MS = 86400000;

function dayNumber(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY_MS;
}

async function clone(khMa, ltToken, payload) {
  let srcMa;
  try {
    srcMa = decodeEntitySlug(ltToken);
  } catch (_) {
    throw itemService.notFound();
  }
  return withTransaction(async (client) => {
    await ltModel.lockCustomer(khMa, client);
    const src = await ltModel.findOwned(srcMa, khMa, client, true);
    if (!src) throw itemService.notFound();
    if (await ltModel.countOpen(khMa, client) >= MAX_OPEN) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        422,
        `Mỗi khách hàng chỉ được có tối đa ${MAX_OPEN} lịch trình đang mở`
      );
    }
    const [dvRows, dtqRows] = await Promise.all([
      detailModel.listDichVuByLts([src.lt_ma], client),
      detailModel.listDtqByLts([src.lt_ma], client),
    ]);
    const rows = [
      ...dvRows.map((row) => ({ loai: 'dich-vu', ...row })),
      ...dtqRows.map((row) => ({ loai: 'diem-tham-quan', ...row })),
    ];
    const ngayGoc = dayNumber(src.lt_ngaybatdau)
      ?? rows.reduce((min, row) => {
        const day = dayNumber(row.ngay_vn);
        return day !== null && (min === null || day < min) ? day : min;
      }, null);
    const offset = ngayGoc === null ? 0 : dayNumber(payload.ngay_bat_dau_moi) - ngayGoc;

    const ltTen = (payload.lt_ten || `${src.lt_ten} (bản sao)`).slice(0, 100);
    const ltMa = await nextCode('LT', 'lichtrinh', 'lt_ma', 6, client);
    await ltModel.insert(
      { lt_ma: ltMa, lt_ten: ltTen, lt_mota: src.lt_mota, kh_ma: khMa },
      client
    );

    const giu = [];
    const boQua = [];
    for (const row of rows) {
      const newTime = new Date(Date.parse(row.thoidiem_key) + offset * DAY_MS).toISOString();
      try {
        const item = await itemService.buildItem(row.loai, row.ma, {
          dtv_ma: row.dtv_ma,
          kgpvkdl_ma: row.kgpvkdl_ma,
          thoidiemdukien: newTime,
          soluong: Number(row.soluong),
          ghichu: row.ghichu,
        }, client);
        const { conf } = itemService.normalizeKind(row.loai);
        const dup = await detailModel[conf.findItem](
          { lt_ma: ltMa, ...item, thoidiem: item.thoidiemdukien },
          client
        );
        if (dup) {
          boQua.push({ loai: row.loai, ten: row.ten, ly_do: 'Trùng khung giờ với mục khác trong lịch trình mới' });
          continue;
        }
        await detailModel[conf.insert]({ ...item, lt_ma: ltMa }, client);
        giu.push({ loai: row.loai, ten: row.ten });
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        boQua.push({ loai: row.loai, ten: row.ten, ly_do: err.message });
      }
    }
    await ltModel.refreshDates(ltMa, client);
    return {
      lt_token: encodeEntitySlug(ltTen, ltMa),
      lt_ten: ltTen,
      so_luong_giu: giu.length,
      giu,
      bo_qua: boQua,
    };
  });
}

module.exports = { clone };
