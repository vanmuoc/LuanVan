const orderModel = require('../../models/kh/hoaDonKhModel');
const { nextCode } = require('../../shared/utils/codeGenerator');

/**
 * Sinh đủ vé điện tử (vé_dv_kdl / ve_dtq_kdl) cho 1 phần đơn theo KDL.
 * Dùng chung cho đơn 0đ ở Gói 4B và SePay Webhook xác nhận tiền ở Gói 4C.
 */
async function issueTicketsForSubOrder(hdMa, kdlMa, client) {
  const lines = await orderModel.listIssueLines(hdMa, kdlMa, client);
  let issued = 0;
  for (const line of lines) {
    const qty = Number(line.soluong) || 0;
    for (let i = 0; i < qty; i += 1) {
      if (line.loai === 'dich-vu') {
        const veMa = await nextCode('VEDV', 've_dv_kdl', 've_dv_kdl_ma', 6, client);
        await orderModel.insertVeDv({ ...line, ve_ma: veMa }, client);
      } else {
        const veMa = await nextCode('VEDTQ', 've_dtq_kdl', 've_dtq_kdl_ma', 6, client);
        await orderModel.insertVeDtq({ ...line, ve_ma: veMa }, client);
      }
      issued += 1;
    }
  }
  return issued;
}

module.exports = { issueTicketsForSubOrder };
