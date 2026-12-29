import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;
const BASE = '/kdl/diem-tham-quan';

export const kdlDtqService = {
  list: (params) => axiosClient.get(BASE, params ? { params } : undefined).then(unwrap),
  get: (ma) => axiosClient.get(`${BASE}/${enc(ma)}`).then(unwrap),
  create: (payload) => axiosClient.post(BASE, toFormDataIfNeeded(payload)).then(unwrap),
  update: (ma, payload) => axiosClient.put(`${BASE}/${enc(ma)}`, toFormDataIfNeeded(payload)).then(unwrap),
  remove: (ma) => axiosClient.delete(`${BASE}/${enc(ma)}`).then(unwrap),
  addMedia: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/media`, toFormDataIfNeeded(payload)).then(unwrap),
  removeAnh: (ma, itemMa) => axiosClient.delete(`${BASE}/${enc(ma)}/media/anh/${enc(itemMa)}`).then(unwrap),
  removeVideo: (ma, itemMa) => axiosClient.delete(`${BASE}/${enc(ma)}/media/video/${enc(itemMa)}`).then(unwrap),
  listGia: (ma) => axiosClient.get(`${BASE}/${enc(ma)}/gia`).then(unwrap),
  addGia: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/gia`, payload).then(unwrap),
  updateKhungGio: (ma, kgpvkdl_ma) => axiosClient.put(`${BASE}/${enc(ma)}/khung-gio`, { kgpvkdl_ma }).then(unwrap),
  updateSoVeToiDa: (ma, sovetoida) => axiosClient.put(`${BASE}/${enc(ma)}/so-ve-toi-da`, { sovetoida }).then(unwrap),
  listTon: (ma, params) => axiosClient.get(`${BASE}/${enc(ma)}/ton-ngay`, { params }).then(unwrap),
  addTon: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/ton-ngay`, payload).then(unwrap),
  submitForReview: (ma) => axiosClient.post(`${BASE}/${enc(ma)}/gui-duyet`).then(unwrap),
};
