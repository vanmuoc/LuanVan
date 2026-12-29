const productModel = require('../../models/kh/itineraryProductModel');
const { calcMarkupPrice, fromCents } = require('../../shared/utils/money');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const KINDS = {
  'dich-vu': {
    label: 'Dịch vụ',
    context: 'findDichVuContext',
    rate: 'findDichVuRate',
    stock: 'findDichVuStock',
    ensureStock: 'ensureDichVuStock',
    findItem: 'findDichVuItem',
    insert: 'insertDichVu',
    remove: 'removeDichVu',
    name: 'dvkdl_ten',
  },
  'diem-tham-quan': {
    label: 'Điểm tham quan',
    context: 'findDtqContext',
    rate: 'findDtqRate',
    stock: 'findDtqStock',
    ensureStock: 'ensureDtqStock',
    findItem: 'findDtqItem',
    insert: 'insertDtq',
    remove: 'removeDtq',
    name: 'dtq_ten',
  },
};

const ALIASES = { dvkdl: 'dich-vu', dtq: 'diem-tham-quan' };

function normalizeKind(raw) {
  const value = String(raw || '').trim();
  const key = ALIASES[value] || value;
  const conf = KINDS[key];
  if (!conf) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại mục lịch trình không hợp lệ');
  }
  return { key, conf };
}

function notFound() {
  return new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy lịch trình hoặc mục cần thao tác');
}

function hhmm(value) {
  return String(value || '').slice(0, 5);
}

function formatDateVN(value) {
  const m = String(value || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(value || '');
}

function itemTokenOf(item) {
  const raw = JSON.stringify({
    loai: item.loai,
    ma: item.ma,
    dtv_ma: item.dtv_ma,
    kgpvkdl_ma: item.kgpvkdl_ma,
    thoidiem: item.thoidiem_key || item.thoidiemdukien,
  });
  return encodeEntitySlug(item.ten || 'muc', raw);
}

function decodeItemToken(kind, token) {
  let data;
  try {
    data = JSON.parse(decodeEntitySlug(token));
  } catch (_) {
    throw notFound();
  }
  if (!data || data.loai !== kind || !data.ma || !data.dtv_ma || !data.kgpvkdl_ma || !data.thoidiem) {
    throw notFound();
  }
  return data;
}

async function buildItem(kind, productMa, payload, client) {
  const { conf } = normalizeKind(kind);
  const product = await productModel[conf.context](productMa);
  if (!product) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${conf.label.toLowerCase()}`);
  }
  if (product.ttduyet_ma !== 'DA_DUYET') {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      `${conf.label} chưa được duyệt nên chưa thể thêm vào lịch trình`
    );
  }
  const rate = await productModel[conf.rate](
    productMa,
    payload.dtv_ma,
    payload.kgpvkdl_ma,
    payload.thoidiemdukien
  );
  if (!rate) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ phục vụ không thuộc sản phẩm này');
  }
  if (!rate.kgpvkdl_trangthai) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ phục vụ đang tạm ngưng');
  }
  if (!rate.trong_ca) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      `Thời điểm dự kiến phải nằm trong ca ${hhmm(rate.kgpvkdl_batdau)} - ${hhmm(rate.kgpvkdl_ketthuc)}`
    );
  }
  if (!rate.trong_tuong_lai) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Thời điểm dự kiến phải sau thời điểm hiện tại');
  }
  let stock = await productModel[conf.stock](
    productMa,
    payload.dtv_ma,
    payload.kgpvkdl_ma,
    rate.ngay,
    client
  );
  if (!stock && rate.gia !== null && rate.gia !== undefined) {
    await productModel[conf.ensureStock](productMa, payload.dtv_ma, payload.kgpvkdl_ma, rate.ngay, client);
    stock = await productModel[conf.stock](productMa, payload.dtv_ma, payload.kgpvkdl_ma, rate.ngay, client);
  }
  if (!stock) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      `Ngày ${formatDateVN(rate.ngay)} chưa được mở bán cho khung giờ này`
    );
  }
  if (Number(stock.soluongton) < payload.soluong) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      `Không đủ vé cho ngày ${formatDateVN(rate.ngay)} (chỉ còn ${stock.soluongton} vé)`
    );
  }
  if (rate.gia === null || rate.gia === undefined) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      `${conf.label} chưa có giá nên chưa thể thêm vào lịch trình`
    );
  }
  // Giá khách trả = giá KDL nhận (net) + phí sàn; chiết khấu tính trên net, tròn 1đ/vé (docs/03 §3).
  const markup = calcMarkupPrice(rate.gia, rate.pcks_phantram ?? '0');
  const qty = BigInt(payload.soluong);
  return {
    loai: kind,
    ma: productMa,
    ten: product[conf.name],
    kdl_ma: product.kdl_ma,
    kdl_ten: product.kdl_ten,
    dtv_ma: payload.dtv_ma,
    kgpvkdl_ma: payload.kgpvkdl_ma,
    kgpvkdl_ten: rate.kgpvkdl_ten,
    gio_bat_dau: hhmm(rate.kgpvkdl_batdau),
    gio_ket_thuc: hhmm(rate.kgpvkdl_ketthuc),
    thoidiemdukien: payload.thoidiemdukien,
    soluong: payload.soluong,
    dongia: markup.gia_khach,
    thanhtien: fromCents(markup.customerCents * qty),
    tongtienchieckhau: fromCents(markup.feeCents * qty),
    ghichu: payload.ghichu || null,
  };
}

module.exports = { KINDS, normalizeKind, notFound, hhmm, formatDateVN, itemTokenOf, decodeItemToken, buildItem };
