/**
 * Token voucher do backend mã hóa ngẫu nhiên ở mỗi lần xem trước (slug hai chiều),
 * nên không được dùng token làm giá trị lựa chọn bền vững. Mọi lựa chọn lưu bằng
 * "khóa nghiệp vụ" (tên + % + mức giảm) rồi quy đổi lại token từ đúng bảng xem trước
 * đang hiển thị ngay trước khi gửi lên server.
 */
export function voucherKey(option) {
  const extra = option.giam_toi_da ?? option.gia_tri_toi_thieu ?? '';
  return `${option.ten}|${option.phantram ?? ''}|${extra}`;
}

export function selectedToken(options, key) {
  if (!key) return '';
  const found = (options || []).find((option) => voucherKey(option) === key);
  return found?.token || '';
}

export function buildCheckoutPayload(ltToken, selection, preview, ghichu) {
  const sanToken = selectedToken(preview?.vouchers?.san, selection.san);
  const kdlTokens = [];
  (preview?.vouchers?.kdl || []).forEach((group, index) => {
    const token = selectedToken(group.options, selection.kdl[index]);
    if (token) kdlTokens.push({ kdl_slug: group.kdl_slug, mgg_token: token });
  });
  const note = (ghichu || '').trim();
  return {
    lt_token: ltToken,
    mgg_san_token: sanToken || null,
    mgg_kdl_tokens: kdlTokens,
    ghichu: note || null,
  };
}
