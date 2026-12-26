import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;

export const kdlConfigService = {
  // Khu dịch vụ & 2 danh mục nội bộ (kind: khu-dich-vu | danh-muc-dich-vu | danh-muc-dtq)
  listCatalog: (kind) => axiosClient.get(`/kdl/${kind}`).then(unwrap),
  createCatalog: (kind, payload) => axiosClient.post(`/kdl/${kind}`, toFormDataIfNeeded(payload)).then(unwrap),
  updateCatalog: (kind, ma, payload) => axiosClient.put(`/kdl/${kind}/${enc(ma)}`, toFormDataIfNeeded(payload)).then(unwrap),
  deleteCatalog: (kind, ma) => axiosClient.delete(`/kdl/${kind}/${enc(ma)}`).then(unwrap),

  listKhungGio: () => axiosClient.get('/kdl/khung-gio').then(unwrap),
  createKhungGio: (payload) => axiosClient.post('/kdl/khung-gio', payload).then(unwrap),
  updateKhungGio: (ma, payload) => axiosClient.put(`/kdl/khung-gio/${enc(ma)}`, payload).then(unwrap),
  deleteKhungGio: (ma) => axiosClient.delete(`/kdl/khung-gio/${enc(ma)}`).then(unwrap),

  // Lịch sử phí hủy (chỉ đọc danh sách + ghi thêm mốc mới)
  listPhiHuy: () => axiosClient.get('/kdl/phi-huy').then(unwrap),
  createPhiHuy: (payload) => axiosClient.post('/kdl/phi-huy', payload).then(unwrap),

  deXuatDanhMuc: (payload) => axiosClient.post('/kdl/de-xuat-danh-muc', toFormDataIfNeeded(payload)).then(unwrap),
};
