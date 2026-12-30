const reviewModel = require('../../models/kdl/productReviewModel');
const readinessModel = require('../../models/kdl/kdlReadinessModel');

/**
 * Danh mục điều kiện tạo / gửi duyệt sản phẩm — nguồn sự thật duy nhất.
 * `muc_do`:
 * - `chan_tao`: thiếu thì không thể lưu nháp (khu dịch vụ, danh mục, ngành lá).
 * - `chan_gui_duyet`: vẫn lưu nháp được, chỉ chặn bước gửi Sàn duyệt.
 * `hanh_dong` là mã khắc phục; FE tự ánh xạ sang route (backend không biết route FE).
 */
const KIND = Object.freeze({
  dv: { label: 'dịch vụ', danh_muc_label: 'danh mục dịch vụ' },
  dtq: { label: 'điểm tham quan', danh_muc_label: 'danh mục điểm tham quan' },
});

const SEPAY_MSG = 'Khu du lịch chưa cấu hình tài khoản nhận tiền SePay mặc định có Webhook Secret';
const POLICY_MSG = 'Khu du lịch chưa cấu hình chính sách phí hủy đơn';
const FEE_MSG = 'Ngành dịch vụ này chưa được Sàn cấu hình % phí chiết khấu';

function item(ma, muc_do, dat, tieu_de, mo_ta, hanh_dong = null, thong_diep_gui_duyet = null) {
  return { ma, muc_do, dat: Boolean(dat), tieu_de, mo_ta, hanh_dong, thong_diep_gui_duyet };
}

function sepayItem(dat, tieu_de, mo_ta) {
  return item('sepay_webhook', 'chan_gui_duyet', dat, tieu_de, mo_ta, 'cau_hinh_sepay', SEPAY_MSG);
}

/** Kiểm tra Webhook Secret; `detailed` chỉ dùng cho preflight để báo đúng bước còn thiếu. */
async function sepayCondition(kdlMa, detailed = false) {
  if (!detailed) {
    const soMacDinh = await reviewModel.countKdlSepayDefault(kdlMa);
    return sepayItem(
      soMacDinh > 0,
      'Tài khoản nhận tiền SePay mặc định',
      'Cần 1 tài khoản nhận tiền đã lưu Webhook Secret và được bật mặc định.'
    );
  }
  const status = await readinessModel.kdlPayeeStatus(kdlMa);
  if (status.so_mac_dinh > 0) {
    return sepayItem(true, 'Tài khoản nhận tiền SePay mặc định', 'Đã có tài khoản mặc định lưu Webhook Secret để đối soát tiền vào.');
  }
  if (!status.so_tai_khoan) {
    return sepayItem(false, 'Chưa có tài khoản nhận tiền', 'Thêm tài khoản ngân hàng nhận tiền VietQR để khách thanh toán đơn.');
  }
  if (!status.so_co_secret) {
    return sepayItem(false, 'Chưa lưu Webhook Secret', 'Dán Secret Key của webhook SePay vào tài khoản nhận tiền để hệ thống tự đối soát tiền vào.');
  }
  return sepayItem(false, 'Chưa bật tài khoản nhận tiền mặc định', 'Tài khoản đã lưu Webhook Secret nhưng chưa được bật làm tài khoản mặc định.');
}

async function cancelPolicyCondition(kdlMa) {
  const so = await reviewModel.countKdlCancelPolicy(kdlMa);
  return item(
    'chinh_sach_huy', 'chan_gui_duyet', so > 0,
    'Chính sách phí hủy đơn',
    'Cần ít nhất 1 chính sách phí hủy để khách biết trước khi đặt.',
    'cau_hinh_phi_huy', POLICY_MSG
  );
}

/** Hai chốt cấu hình KDL dùng trong luồng Gửi duyệt (giữ nguyên câu lỗi 422 hiện hành). */
async function kdlConfigConditions(kdlMa) {
  return Promise.all([sepayCondition(kdlMa, false), cancelPolicyCondition(kdlMa)]);
}

async function nganhFeeCondition(ndvMa) {
  const so = await reviewModel.countNganhFee(ndvMa);
  return item(
    'phi_nganh', 'chan_gui_duyet', so > 0,
    'Biểu phí chiết khấu ngành dịch vụ',
    'Sàn chưa cấu hình % phí chiết khấu cho ngành đã chọn.',
    'de_xuat_danh_muc', FEE_MSG
  );
}

/** Điều kiện cấp sản phẩm, dựng từ bộ đếm `readyDv` / `readyDtq`. */
function productConditions(loai, ready) {
  const { label } = KIND[loai] || KIND.dv;
  return [
    item(
      'anh', 'chan_gui_duyet', ready?.so_anh > 0,
      'Ảnh sản phẩm',
      `Cần ít nhất 1 ảnh cho ${label} để Sàn kiểm duyệt.`,
      null, `Vui lòng thêm ít nhất 1 ảnh cho ${label} trước khi gửi duyệt`
    ),
    item(
      'khung_gio', 'chan_gui_duyet', ready?.so_khung_gio > 0,
      'Khung giờ đang bật',
      `Cần ít nhất 1 khung giờ phục vụ đang hoạt động cho ${label}.`,
      null, `Vui lòng chọn ít nhất 1 khung giờ đang bật cho ${label}`
    ),
    item(
      'gia', 'chan_gui_duyet', ready?.so_gia > 0,
      'Bảng giá',
      `Cần ít nhất 1 mức giá cho ${label}.`,
      null, `Vui lòng thêm ít nhất 1 mức giá cho ${label}`
    ),
  ];
}

module.exports = {
  KIND,
  item,
  sepayCondition,
  cancelPolicyCondition,
  kdlConfigConditions,
  nganhFeeCondition,
  productConditions,
};
