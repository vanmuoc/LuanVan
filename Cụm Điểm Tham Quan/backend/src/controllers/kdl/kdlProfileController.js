const khuDuLichService = require('../../services/kdl/khuDuLichService');
const kdlMediaService = require('../../services/kdl/kdlMediaService');
const { ok, created } = require('../../shared/http/respond');

async function register(req, res) {
  const files = req.files || {};
  const data = await khuDuLichService.register(req.body, {
    avatar: files.avatar?.[0] || null,
    images: files.images || [],
    videos: files.videos || [],
  });
  return created(res, data, 'Đăng ký đối tác Khu du lịch thành công');
}

async function login(req, res) {
  const data = await khuDuLichService.login(req.body);
  return ok(res, data, 'Đăng nhập Khu du lịch thành công');
}

async function getProfile(req, res) {
  const data = await khuDuLichService.getFullProfile(req.auth.kdl_ma);
  return ok(res, data);
}

async function updateProfile(req, res) {
  const avatarUrl = req.file?._publicUrl || null;
  const data = await khuDuLichService.updateProfile(req.auth.kdl_ma, req.body, avatarUrl);
  return ok(res, data, 'Cập nhật hồ sơ Khu du lịch thành công');
}

async function changePassword(req, res) {
  await khuDuLichService.changePassword(req.auth.kdl_ma, req.body);
  return ok(res, null, 'Đổi mật khẩu Khu du lịch thành công');
}

async function addMedia(req, res) {
  const files = req.files || {};
  const data = await kdlMediaService.addMedia(req.auth.kdl_ma, files.images || [], files.videos || []);
  return created(res, data, 'Đã tải lên media giới thiệu');
}

async function setMainImage(req, res) {
  const data = await kdlMediaService.setMainImage(req.auth.kdl_ma, req.params.hsgtkdlMa);
  return ok(res, data, 'Đã đặt làm ảnh chính giới thiệu');
}

async function removeImage(req, res) {
  await kdlMediaService.removeImage(req.auth.kdl_ma, req.params.hsgtkdlMa);
  return ok(res, null, 'Đã xóa hình ảnh giới thiệu');
}

async function removeVideo(req, res) {
  await kdlMediaService.removeVideo(req.auth.kdl_ma, req.params.vgtkdlMa);
  return ok(res, null, 'Đã xóa video giới thiệu');
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  addMedia,
  setMainImage,
  removeImage,
  removeVideo,
};
