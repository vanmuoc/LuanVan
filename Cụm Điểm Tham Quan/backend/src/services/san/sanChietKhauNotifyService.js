const notification = require('../../shared/services/notificationService');
const audienceModel = require('../../models/san/sanNganhChietKhauAudienceModel');

const MAX_ITEMS = 10;
const MAX_TITLE = 100;

function fmtDateTime(value) {
  if (!value) return 'ngay khi lưu';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'ngay khi lưu';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit', minute: '2-digit',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour12: false,
  }).formatToParts(d);
  const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${m.hour}:${m.minute} ${m.day}/${m.month}/${m.year}`;
}

function fmtDay(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return fmtDateTime(null);
  return fmtDateTime(d).split(' ')[1];
}

function pct(value) {
  return `${Number(value).toFixed(2)}%`;
}

function fitName(name, max) {
  const text = String(name || '').trim();
  return text.length > max ? `${text.slice(0, Math.max(1, max - 3))}...` : text;
}

function groupAudience(list) {
  const map = new Map();
  for (const row of list) {
    if (!map.has(row.kdl_ma)) {
      map.set(row.kdl_ma, { kdl_ma: row.kdl_ma, kdl_ten: row.kdl_ten, dich_vu: [], diem_tham_quan: [] });
    }
    const group = map.get(row.kdl_ma);
    (row.loai === 'dich-vu' ? group.dich_vu : group.diem_tham_quan).push(row.ten);
  }
  return [...map.values()];
}

function productLine(label, names) {
  if (!names.length) return '';
  const shown = names.slice(0, MAX_ITEMS).join(', ');
  const extra = names.length > MAX_ITEMS ? ` và ${names.length - MAX_ITEMS} mục khác` : '';
  return `- ${label}: ${shown}${extra}\n`;
}

function buildTitle(ctx) {
  const name = fitName(ctx.ndv_ten, 45);
  const verb = ctx.hanh_dong === 'HUY' ? 'Hủy mốc phí' : 'Đổi phí';
  return `[Sàn] ${verb} ngành "${name}" từ ${fmtDay(ctx.thoidiem)}`.slice(0, MAX_TITLE);
}

function buildBody(group, ctx) {
  const dongCu = ctx.muc_cu == null ? 'Chưa có mức phí hiện hành' : pct(ctx.muc_cu);
  const head = [`Kính gửi Quý Khu du lịch ${group.kdl_ten},`, ''];
  if (ctx.hanh_dong === 'HUY') {
    head.push(`Sàn thông báo hủy mốc phí chiết khấu ngành "${ctx.ndv_ten}" dự kiến áp dụng từ ${fmtDateTime(ctx.thoidiem)}.`);
    head.push(`- Mức đang áp dụng vẫn giữ nguyên: ${dongCu}`);
  } else {
    head.push(`Sàn thông báo điều chỉnh phí chiết khấu ngành "${ctx.ndv_ten}":`);
    head.push(`- Mức đang áp dụng: ${dongCu}`);
    head.push(`- Mức mới: ${pct(ctx.muc_moi)}`);
    head.push(`- Thời điểm áp dụng: ${fmtDateTime(ctx.thoidiem)}`);
  }
  const products = `${productLine('Dịch vụ', group.dich_vu)}${productLine('Điểm tham quan', group.diem_tham_quan)}`;
  const notes = [
    'Lưu ý:',
    '- Phí chiết khấu được cộng vào giá hiển thị cho khách; giá KDL thực nhận không thay đổi.',
    '- Đơn hàng tạo trước thời điểm áp dụng giữ mức phí cũ.',
    '- Đơn hàng tạo từ thời điểm áp dụng tính theo mức mới.',
  ];
  if (ctx.hanh_dong !== 'HUY') {
    notes.push('- Quý KDL vui lòng kiểm tra và điều chỉnh sản phẩm (nếu cần) trước thời điểm áp dụng.');
  }
  const productBlock = products ? ['', 'Các sản phẩm của Quý KDL đang chọn ngành này:', products.trimEnd()] : [];
  return [...head, ...productBlock, '', ...notes, '', 'Trân trọng,', 'Sàn TMĐT Du lịch'].join('\n');
}

function summarize(list) {
  return {
    so_kdl_nhan: new Set(list.map((row) => row.kdl_ma)).size,
    so_dich_vu: list.filter((row) => row.loai === 'dich-vu').length,
    so_diem_tham_quan: list.filter((row) => row.loai === 'diem-tham-quan').length,
    kdl_ten: groupAudience(list).map((group) => group.kdl_ten),
  };
}

async function previewAudience(ndvMa) {
  return summarize(await audienceModel.listAudience(ndvMa));
}

async function notifyAudience(ndvMa, ctx, client) {
  const list = await audienceModel.listAudience(ndvMa, client);
  const ten = buildTitle(ctx);
  for (const group of groupAudience(list)) {
    await notification.notifyKdl({ kdl_ma: group.kdl_ma, ten, noidung: buildBody(group, ctx) }, client);
  }
  return summarize(list);
}

module.exports = { previewAudience, notifyAudience };
