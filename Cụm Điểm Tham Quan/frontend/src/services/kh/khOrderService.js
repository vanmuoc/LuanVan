import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const BASE = '/kh/don-hang';

export const khOrderService = {
  preview: (payload) => axiosClient.post(`${BASE}/xem-truoc`, payload).then(unwrap),
  checkout: (payload) => axiosClient.post(BASE, payload).then(unwrap),
  list: (params) => axiosClient.get(BASE, { params }).then(unwrap),
  detail: (hdToken) => axiosClient.get(`${BASE}/${encodeURIComponent(hdToken)}`).then(unwrap),
  cancelPreview: (hdToken) => axiosClient.get(`${BASE}/${encodeURIComponent(hdToken)}/xem-truoc-phi-huy`).then(unwrap),
  cancel: (hdToken, payload) => axiosClient.post(`${BASE}/${encodeURIComponent(hdToken)}/huy`, payload).then(unwrap),
  cancelHold: (hdToken) => axiosClient.post(`${BASE}/${encodeURIComponent(hdToken)}/huy-giu-cho`).then(unwrap),
  devSimulateSePay: (payload) => axiosClient.post(`${BASE}/dev-simulate-sepay`, payload).then(unwrap),
  myTickets: (params) => axiosClient.get('/kh/ve-cua-toi', params ? { params } : undefined).then(unwrap),
};
