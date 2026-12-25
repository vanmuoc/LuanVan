const { throwIfErrors, optStr } = require('../common/rules');

const VALID = new Set(['DA_DUYET', 'DA_TU_CHOI', 'DINH_CHI']);

function validateModerate(body = {}) {
  const errors = [];
  const ttduyet_ma = String(body.ttduyet_ma ?? '').trim();
  if (!VALID.has(ttduyet_ma)) {
    errors.push({ field: 'ttduyet_ma', message: 'Trạng thái duyệt phải là Đã duyệt, Từ chối hoặc Đình chỉ' });
  }
  const noidung = optStr(body.noidung, 'noidung', 'Nội dung', 2000, errors);
  if (ttduyet_ma && ttduyet_ma !== 'DA_DUYET' && (!noidung || noidung.length < 5)) {
    errors.push({ field: 'noidung', message: 'Vui lòng nhập lý do ít nhất 5 ký tự khi từ chối hoặc đình chỉ' });
  }
  throwIfErrors(errors);
  return { ttduyet_ma, noidung };
}

module.exports = { validateModerate };
