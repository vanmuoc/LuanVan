import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;
const url = (kind, ma = '') => `/san/${kind}${ma ? `/${enc(ma)}` : ''}`;

export const sanCatalogService = {
  // 4 danh mục gốc dùng chung khuôn CRUD
  listCatalog: (kind) => axiosClient.get(url(kind)).then(unwrap),
  createCatalog: (kind, payload) => axiosClient.post(url(kind), toFormDataIfNeeded(payload)).then(unwrap),
  updateCatalog: (kind, ma, payload) => axiosClient.put(url(kind, ma), toFormDataIfNeeded(payload)).then(unwrap),
  deleteCatalog: (kind, ma) => axiosClient.delete(url(kind, ma)).then(unwrap),

  // Cây ngành dịch vụ & lịch sử % chiết khấu
  listNganh: (asOf) =>
    axiosClient
      .get(url('nganh-dich-vu'), { params: asOf ? { tai_thoi_diem: asOf } : {} })
      .then(unwrap),
  createNganh: (payload) => axiosClient.post(url('nganh-dich-vu'), toFormDataIfNeeded(payload)).then(unwrap),
  updateNganh: (ma, payload) => axiosClient.put(url('nganh-dich-vu', ma), toFormDataIfNeeded(payload)).then(unwrap),
  deleteNganh: (ma) => axiosClient.delete(url('nganh-dich-vu', ma)).then(unwrap),
  listChietKhau: (ma, asOf) =>
    axiosClient
      .get(`${url('nganh-dich-vu', ma)}/chiec-khau`, { params: asOf ? { tai_thoi_diem: asOf } : {} })
      .then(unwrap),
  previewTacDong: (ma) =>
    axiosClient.get(`${url('nganh-dich-vu', ma)}/chiec-khau/tac-dong`).then(unwrap),
  addChietKhau: (ma, payload) =>
    axiosClient.post(`${url('nganh-dich-vu', ma)}/chiec-khau`, payload).then(unwrap),
  updateChietKhau: (ma, thoidiem, payload) =>
    axiosClient
      .put(`${url('nganh-dich-vu', ma)}/chiec-khau`, payload, { params: { thoidiem } })
      .then(unwrap),
  removeChietKhau: (ma, thoidiem) =>
    axiosClient
      .delete(`${url('nganh-dich-vu', ma)}/chiec-khau`, { params: { thoidiem } })
      .then(unwrap),
};
