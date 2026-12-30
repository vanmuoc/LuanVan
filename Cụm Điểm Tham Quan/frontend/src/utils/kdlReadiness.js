import { ROUTES } from '../constants/routes';
import { getShiftKey } from './kdlProductForm';

/**
 * Ánh xạ mã hành động backend -> nơi khắc phục trên giao diện.
 * `tab=bank` mở thẳng tab Tài khoản nhận tiền & SePay của trang Hồ sơ.
 */
export const FIX_ACTIONS = Object.freeze({
  cau_hinh_sepay: { label: 'Mở Hồ sơ & Ngân hàng', route: `${ROUTES.KDL_HO_SO}?tab=bank` },
  cau_hinh_phi_huy: { label: 'Cấu hình phí hủy', route: ROUTES.KDL_PHI_HUY },
  cau_hinh_khu_dich_vu: { label: 'Tạo khu dịch vụ', route: ROUTES.KDL_KHU_DICH_VU },
  cau_hinh_danh_muc: { label: 'Tạo danh mục', route: ROUTES.KDL_DANH_MUC },
  de_xuat_danh_muc: { label: 'Gửi đề xuất tới Sàn', route: ROUTES.KDL_DE_XUAT_DANH_MUC },
});

/** Gộp điều kiện backend với điều kiện sống trong form (trùng mã thì bản trong form thắng). */
export function mergeConditions(base = [], extra = []) {
  const map = new Map();
  for (const item of base || []) if (item?.ma) map.set(item.ma, item);
  for (const item of extra || []) if (item?.ma) map.set(item.ma, item);
  return [...map.values()];
}

export function summarizeConditions(items = []) {
  const list = items || [];
  const chanTao = list.filter((x) => x.muc_do === 'chan_tao');
  const chanGuiDuyet = list.filter((x) => x.muc_do === 'chan_gui_duyet');
  const coTheTaoNhap = chanTao.every((x) => x.dat);
  return {
    tong: list.length,
    dat: list.filter((x) => x.dat).length,
    thieu: list.filter((x) => !x.dat).length,
    coTheTaoNhap,
    coTheGuiDuyet: coTheTaoNhap && chanGuiDuyet.every((x) => x.dat),
  };
}

function liveItem(ma, dat, tieu_de, mo_ta) {
  return { ma, muc_do: 'chan_gui_duyet', dat, tieu_de, mo_ta, hanh_dong: null };
}

/**
 * Điều kiện phụ thuộc nội dung đang soạn (backend không thấy được trước khi lưu):
 * ảnh, khung giờ đang bật, bảng giá và % phí của ngành đã chọn.
 */
export function buildLiveConditions({ kind, form, item, priceValues, pendingImages, options, selectedShifts }) {
  const label = kind === 'dv' ? 'dịch vụ' : 'điểm tham quan';
  const soAnh = (pendingImages?.length || 0) + (item?.hinh_anh?.length || 0);
  const activeKeys = new Set((selectedShifts || []).map((s) => getShiftKey(s)));
  const soGia = Object.entries(priceValues || {}).filter(([key, value]) => {
    const [dtvMa, kgKey] = String(key).split('|');
    return Boolean(dtvMa) && activeKeys.has(kgKey) && String(value ?? '').trim() !== '';
  }).length;

  const list = [
    liveItem('anh', soAnh > 0, 'Ảnh sản phẩm', `Cần ít nhất 1 ảnh cho ${label}.`),
    liveItem('khung_gio', activeKeys.size > 0, 'Khung giờ đang bật', `Cần ít nhất 1 khung giờ phục vụ đang hoạt động cho ${label}.`),
    liveItem('gia', soGia > 0, 'Bảng giá', `Cần ít nhất 1 mức giá cho ${label}.`),
  ];

  const nganhMa = form?.nganh;
  if (nganhMa) {
    const nganh = (options?.nganh || []).find((x) => x.ndv_ma === nganhMa);
    const fee = nganh?.pcks_phantram_hien_hanh;
    list.push(liveItem(
      'phi_nganh',
      fee !== null && fee !== undefined,
      'Biểu phí chiết khấu ngành dịch vụ',
      fee === null || fee === undefined
        ? 'Ngành đã chọn chưa có % phí chiết khấu — gửi đề xuất để Sàn bổ sung.'
        : `Ngành đã chọn đang áp dụng ${fee}% phí chiết khấu.`
    ));
  }
  return list;
}
