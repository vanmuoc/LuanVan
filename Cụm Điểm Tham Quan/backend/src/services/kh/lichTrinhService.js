const ltModel = require('../../models/kh/lichTrinhModel');
const detailModel = require('../../models/kh/chiTietLichTrinhModel');
const orderModel = require('../../models/kh/hoaDonKhModel');
const itemService = require('./lichTrinhItemService');
const queryService = require('./lichTrinhQueryService');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const MAX_OPEN = 10;

function tooManyOpen() {
  return new AppError(
    ERROR_CODES.VALIDATION_ERROR,
    422,
    `Mỗi khách hàng chỉ được có tối đa ${MAX_OPEN} lịch trình đang mở`
  );
}

async function create(khMa, payload) {
  return withTransaction(async (client) => {
    await ltModel.lockCustomer(khMa, client);
    if (await ltModel.countOpen(khMa, client) >= MAX_OPEN) throw tooManyOpen();
    const ltMa = await nextCode('LT', 'lichtrinh', 'lt_ma', 6, client);
    const row = await ltModel.insert(
      { lt_ma: ltMa, lt_ten: payload.lt_ten, lt_mota: payload.lt_mota, kh_ma: khMa },
      client
    );
    return queryService.decorateLt(row, []);
  });
}

async function ensureOpen(khMa, ltToken, client, forUpdate = false) {
  let ltMa;
  try {
    ltMa = decodeEntitySlug(ltToken);
  } catch (_) {
    throw itemService.notFound();
  }
  const lt = await ltModel.findOwned(ltMa, khMa, client, forUpdate);
  if (!lt) throw itemService.notFound();
  if (lt.lt_dadat) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'Lịch trình đã được đặt nên chỉ được xem, không thể thay đổi'
    );
  }
  return lt;
}

async function update(khMa, ltToken, payload) {
  const data = await withTransaction(async (client) => {
    const lt = await ensureOpen(khMa, ltToken, client, true);
    await ltModel.update(lt.lt_ma, khMa, payload, client);
    return { lt_ma: lt.lt_ma, lt_ten: payload.lt_ten, lt_mota: payload.lt_mota };
  });
  return {
    lt_token: encodeEntitySlug(data.lt_ten, data.lt_ma),
    lt_ten: data.lt_ten,
    lt_mota: data.lt_mota,
  };
}

async function remove(khMa, ltToken) {
  await withTransaction(async (client) => {
    const lt = await ensureOpen(khMa, ltToken, client, true);
    if (await orderModel.existsByItinerary(lt.lt_ma, client)) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        'Lịch trình đã có hóa đơn nên không thể xóa. Hãy nhân bản lịch trình nếu muốn đặt lại.'
      );
    }
    await ltModel.remove(lt.lt_ma, khMa, client);
  });
  return { da_xoa: true };
}

async function addItem(khMa, ltToken, loai, productSlug, payload) {
  const { key, conf } = itemService.normalizeKind(loai);
  let productMa;
  try {
    productMa = decodeEntitySlug(productSlug);
  } catch (_) {
    throw itemService.notFound();
  }
  return withTransaction(async (client) => {
    const lt = await ensureOpen(khMa, ltToken, client, true);
    const item = await itemService.buildItem(key, productMa, payload, client);
    const existing = await detailModel[conf.findItem](
      { lt_ma: lt.lt_ma, ...item, thoidiem: item.thoidiemdukien },
      client
    );
    if (existing) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        'Mục này đã có trong lịch trình, hãy sửa số lượng thay vì thêm mới'
      );
    }
    await detailModel[conf.insert]({ ...item, lt_ma: lt.lt_ma }, client);
    await ltModel.refreshDates(lt.lt_ma, client);
    return {
      lt_token: encodeEntitySlug(lt.lt_ten, lt.lt_ma),
      item_token: itemService.itemTokenOf(item),
    };
  });
}

async function updateItem(khMa, ltToken, loai, itemToken, payload) {
  const { key, conf } = itemService.normalizeKind(loai);
  return withTransaction(async (client) => {
    const lt = await ensureOpen(khMa, ltToken, client, true);
    const old = itemService.decodeItemToken(key, itemToken);
    const oldKey = { ...old, lt_ma: lt.lt_ma };
    const existing = await detailModel[conf.findItem](oldKey, client);
    if (!existing) throw itemService.notFound();
    const merged = {
      ...payload,
      dtv_ma: payload.dtv_ma || old.dtv_ma,
      kgpvkdl_ma: payload.kgpvkdl_ma || old.kgpvkdl_ma,
    };
    const item = await itemService.buildItem(key, old.ma, merged, client);
    const sameSlot = Date.parse(item.thoidiemdukien) === Date.parse(old.thoidiem);
    const sameIdentity =
      sameSlot && item.dtv_ma === old.dtv_ma && item.kgpvkdl_ma === old.kgpvkdl_ma;
    if (!sameIdentity) {
      const dup = await detailModel[conf.findItem](
        { lt_ma: lt.lt_ma, ...item, thoidiem: item.thoidiemdukien },
        client
      );
      if (dup) {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          409,
          'Đã có mục khác trùng khung giờ này trong lịch trình'
        );
      }
    }
    await detailModel[conf.remove](oldKey, client);
    await detailModel[conf.insert]({ ...item, lt_ma: lt.lt_ma }, client);
    await ltModel.refreshDates(lt.lt_ma, client);
    return {
      lt_token: encodeEntitySlug(lt.lt_ten, lt.lt_ma),
      item_token: itemService.itemTokenOf(item),
    };
  });
}

async function removeItem(khMa, ltToken, loai, itemToken) {
  const { key, conf } = itemService.normalizeKind(loai);
  await withTransaction(async (client) => {
    const lt = await ensureOpen(khMa, ltToken, client, true);
    const oldKey = { ...itemService.decodeItemToken(key, itemToken), lt_ma: lt.lt_ma };
    const existing = await detailModel[conf.findItem](oldKey, client);
    if (!existing) throw itemService.notFound();
    await detailModel[conf.remove](oldKey, client);
    await ltModel.refreshDates(lt.lt_ma, client);
  });
  return { da_xoa: true };
}

module.exports = {
  MAX_OPEN,
  list: queryService.list,
  create,
  update,
  remove,
  addItem,
  updateItem,
  removeItem,
};
