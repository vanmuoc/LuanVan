import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;
const url = (kind, ma = '') => `/san/${kind}${ma ? `/${enc(ma)}` : ''}`;

export const sanCatalogService = {
  // 4 danh mục gốc dùng chung khuôn CRUD
  listCatalog: (kind) => axiosClient.get(url(kind)).then(unwrap),
  createCatalog: (kind, payload) => axiosClient.post(url(kind), payload).then(unwrap),
  updateCatalog: (kind, ma, payload) => axiosClient.put(url(kind, ma), payload).then(unwrap),
  deleteCatalog: (kind, ma) => axiosClient.delete(url(kind, ma)).then(unwrap),

  // Cây ngành dịch vụ & lịch sử % chiết khấu
  listNganh: () => axiosClient.get(url('nganh-dich-vu')).then(unwrap),
  createNganh: (payload) => axiosClient.post(url('nganh-dich-vu'), payload).then(unwrap),
  updateNganh: (ma, payload) => axiosClient.put(url('nganh-dich-vu', ma), payload).then(unwrap),
  deleteNganh: (ma) => axiosClient.delete(url('nganh-dich-vu', ma)).then(unwrap),
  listChietKhau: (ma) => axiosClient.get(`${url('nganh-dich-vu', ma)}/chiec-khau`).then(unwrap),
  addChietKhau: (ma, payload) =>
    axiosClient.post(`${url('nganh-dich-vu', ma)}/chiec-khau`, payload).then(unwrap),
};
