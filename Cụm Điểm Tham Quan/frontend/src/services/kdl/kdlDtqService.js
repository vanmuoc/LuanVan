import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;
const BASE = '/kdl/diem-tham-quan';

export const kdlDtqService = {
  list: () => axiosClient.get(BASE).then(unwrap),
  get: (ma) => axiosClient.get(`${BASE}/${enc(ma)}`).then(unwrap),
  create: (payload) => axiosClient.post(BASE, payload).then(unwrap),
  update: (ma, payload) => axiosClient.put(`${BASE}/${enc(ma)}`, payload).then(unwrap),
  remove: (ma) => axiosClient.delete(`${BASE}/${enc(ma)}`).then(unwrap),
  addMedia: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/media`, payload).then(unwrap),
  removeAnh: (ma, itemMa) => axiosClient.delete(`${BASE}/${enc(ma)}/media/anh/${enc(itemMa)}`).then(unwrap),
  removeVideo: (ma, itemMa) => axiosClient.delete(`${BASE}/${enc(ma)}/media/video/${enc(itemMa)}`).then(unwrap),
  listGia: (ma) => axiosClient.get(`${BASE}/${enc(ma)}/gia`).then(unwrap),
  addGia: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/gia`, payload).then(unwrap),
  listTon: (ma, params) => axiosClient.get(`${BASE}/${enc(ma)}/ton-ngay`, { params }).then(unwrap),
  addTon: (ma, payload) => axiosClient.post(`${BASE}/${enc(ma)}/ton-ngay`, payload).then(unwrap),
  submitForReview: (ma) => axiosClient.post(`${BASE}/${enc(ma)}/gui-duyet`).then(unwrap),
};
