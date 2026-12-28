import { resolveMediaUrl } from './formatters';

export const PRODUCT_SPEC = {
  'dich-vu': {
    type: 'dich-vu',
    label: 'Dịch vụ',
    name: 'dvkdl_ten',
    slug: 'dvkdl_slug',
    group: 'dmdvkdl_ten',
    category: 'ldvkql_ten',
    max: 'dvkdl_sovetoidatrongngay',
    likes: 'dvkdl_luotthich',
    buys: 'dvkdl_luotmua',
  },
  'diem-tham-quan': {
    type: 'diem-tham-quan',
    label: 'Điểm tham quan',
    name: 'dtq_ten',
    slug: 'dtq_slug',
    group: 'dmdtq_ten',
    category: 'ldtq_ten',
    max: 'dtq_sovetoidatrongngay',
    likes: 'dtq_luotthich',
    buys: 'dtq_luotmua',
  },
};

export const DETAIL_BASE = { 'dich-vu': '/dich-vu', 'diem-tham-quan': '/diem-tham-quan' };
// Phủ toàn card bằng pseudo-element của link tên sản phẩm (tránh lồng <a> trong <a>).
export const CARD_LINK = "after:absolute after:inset-0 after:content-['']";

/** Gộp ảnh bìa + album, bỏ trùng, tối đa 6 ảnh để slideshow nhẹ. */
export function albumImages(item) {
  const seen = new Set();
  const out = [];
  const raw = [item?.anh_bia, ...(Array.isArray(item?.hinh_anh) ? item.hinh_anh : [])];
  for (const entry of raw) {
    const link = typeof entry === 'string' ? entry : entry?.link;
    const url = link ? resolveMediaUrl(link) : '';
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
    if (out.length >= 6) break;
  }
  return out;
}
