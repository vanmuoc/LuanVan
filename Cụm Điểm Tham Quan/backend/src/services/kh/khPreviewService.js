const lockModel = require('../../models/kh/checkoutLockModel');
const voucherModel = require('../../models/kh/checkoutVoucherModel');
const readModel = require('../../models/kh/khOrderReadModel');
const { computeOrder } = require('./orderPricingHelper');
const {
  fail, decodeOrFail, priceLine, decodeSelections, previewDto, kdlVoucherDto, sanVoucherDto,
} = require('./checkoutShared');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { ERROR_CODES } = require('../../shared/errors/codes');

async function preview(khMa, payload) {
  const ltMa = decodeOrFail(payload.lt_token, 'Lịch trình không hợp lệ');
  const lt = await lockModel.findItinerary(ltMa, khMa);
  if (!lt) throw fail(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy lịch trình');
  const priced = (await readModel.loadOrderLines(ltMa)).map(priceLine);
  if (!priced.length) throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Lịch trình đang trống');
  const gTotal = priced.reduce((sum, line) => sum + line.thanhtienCents, 0n);
  const kdlMas = [...new Set(priced.map((line) => line.kdl_ma))].sort();
  const { sanMa, kdl } = decodeSelections(payload);
  const [sanRows, kdlRows] = await Promise.all([
    voucherModel.listSanVouchers(gTotal),
    voucherModel.listKdlVouchers(kdlMas),
  ]);
  const sanPairs = sanRows.map((row) => ({ row, dto: sanVoucherDto(row) }));
  const kdlPairs = kdlRows.map((row) => ({ row, dto: kdlVoucherDto(row) }));
  const selectedSan = sanMa ? sanPairs.find((p) => p.row.mgg_san_ma === sanMa) : null;
  if (sanMa && !selectedSan) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Mã giảm giá Sàn không còn hiệu lực hoặc chưa đủ giá trị đơn tối thiểu');
  }
  const kdlVouchers = {};
  const selectedKdl = new Map();
  for (const [kdlMa, mggMa] of kdl) {
    const pair = kdlPairs.find((p) => p.row.mgg_kdl_ma === mggMa && p.row.kdl_ma === kdlMa);
    if (!pair) throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Mã giảm giá Khu du lịch không còn hiệu lực');
    kdlVouchers[kdlMa] = { phantram: pair.row.mgg_kdl_phantram, max: pair.row.mgg_kdl_sotiengiamtoidamoilan };
    selectedKdl.set(kdlMa, pair.dto.token);
  }
  const computed = computeOrder(priced, { sanPercent: selectedSan?.row.mgg_san_phantramgiam, kdlVouchers });
  const dto = previewDto(lt, computed);
  const kdlSlug = new Map(priced.map((line) => [line.kdl_ma, encodeEntitySlug(line.kdl_ten, line.kdl_ma)]));
  dto.vouchers = {
    san: sanPairs.map((p) => p.dto),
    kdl: kdlMas.map((kdlMa) => ({
      kdl_slug: kdlSlug.get(kdlMa),
      kdl_ten: priced.find((line) => line.kdl_ma === kdlMa)?.kdl_ten,
      options: kdlPairs.filter((p) => p.row.kdl_ma === kdlMa).map((p) => p.dto),
    })),
  };
  dto.da_chon = {
    mgg_san_token: selectedSan?.dto.token || null,
    mgg_kdl: Object.fromEntries(
      kdlMas.map((kdlMa) => [kdlSlug.get(kdlMa), selectedKdl.get(kdlMa) || null])
    ),
  };
  return dto;
}

module.exports = { preview };
