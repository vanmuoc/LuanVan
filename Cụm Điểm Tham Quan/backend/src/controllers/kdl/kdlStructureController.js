const service = require('../../services/kdl/kdlStructureService');
const { ok, created } = require('../../shared/http/respond');

// Tên hàm service để dạng chuỗi: vừa giúp route gắn gọn, vừa giữ khả năng
// thay thế (mock) khi kiểm thử mà không cần nạp lại module.
const OPS = Object.freeze({
  'khu-dich-vu': {
    list: 'listKhuDichVu',
    create: 'createKhuDichVu',
    update: 'updateKhuDichVu',
    remove: 'deleteKhuDichVu',
  },
  'danh-muc-dich-vu': {
    list: 'listDanhMucDv',
    create: 'createDanhMucDv',
    update: 'updateDanhMucDv',
    remove: 'deleteDanhMucDv',
  },
  'danh-muc-dtq': {
    list: 'listDanhMucDtq',
    create: 'createDanhMucDtq',
    update: 'updateDanhMucDtq',
    remove: 'deleteDanhMucDtq',
  },
});

function handlersFor(kind) {
  const ops = OPS[kind];
  return {
    list: async (req, res) => ok(res, await service[ops.list](req.auth.kdl_ma)),
    create: async (req, res) =>
      created(res, await service[ops.create](req.auth.kdl_ma, req.body), 'Đã thêm mới'),
    update: async (req, res) =>
      ok(res, await service[ops.update](req.auth.kdl_ma, req.params.ma, req.body), 'Đã cập nhật'),
    remove: async (req, res) => {
      const result = await service[ops.remove](req.auth.kdl_ma, req.params.ma);
      return ok(res, result, result.message || 'Đã xóa');
    },
  };
}

async function deXuat(req, res) {
  const data = await service.deXuatDanhMuc(req.auth.kdl_ma, req.body, req.files || {});
  return created(res, data, data.message);
}

module.exports = { handlersFor, deXuat };
