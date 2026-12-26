import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const BASE = '/kh/lich-trinh';

export const khItineraryService = {
  list: () => axiosClient.get(BASE).then(unwrap),
  create: (payload) => axiosClient.post(BASE, payload).then(unwrap),
  update: (ltToken, payload) => axiosClient.patch(`${BASE}/${ltToken}`, payload).then(unwrap),
  remove: (ltToken) => axiosClient.delete(`${BASE}/${ltToken}`).then(unwrap),
  addItem: (ltToken, loai, productSlug, payload) =>
    axiosClient.post(`${BASE}/${ltToken}/chi-tiet/${loai}/${productSlug}`, payload).then(unwrap),
  updateItem: (ltToken, loai, itemToken, payload) =>
    axiosClient.patch(`${BASE}/${ltToken}/chi-tiet/${loai}/${itemToken}`, payload).then(unwrap),
  removeItem: (ltToken, loai, itemToken) =>
    axiosClient.delete(`${BASE}/${ltToken}/chi-tiet/${loai}/${itemToken}`).then(unwrap),
  clone: (ltToken, payload) => axiosClient.post(`${BASE}/${ltToken}/nhan-ban`, payload).then(unwrap),
};
