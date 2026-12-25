const service = require('../../services/san/sanBaseCatalogService');
const { ok, created } = require('../../shared/http/respond');

function handlersFor(kind) {
  return {
    list: async (_req, res) => ok(res, await service.list(kind)),
    create: async (req, res) => created(res, await service.create(kind, req.body), 'Đã thêm mới danh mục'),
    update: async (req, res) =>
      ok(res, await service.update(kind, req.params.ma, req.body), 'Đã cập nhật danh mục'),
    remove: async (req, res) => {
      await service.remove(kind, req.params.ma);
      return ok(res, null, 'Đã xóa danh mục');
    },
  };
}

module.exports = { handlersFor };
