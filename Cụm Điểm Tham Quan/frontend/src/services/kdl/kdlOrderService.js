import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const BASE = '/kdl/don-hang';

export const kdlOrderService = {
  list: (params) => axiosClient.get(BASE, { params }).then(unwrap),
  detail: (hdToken) => axiosClient.get(`${BASE}/${encodeURIComponent(hdToken)}`).then(unwrap),
  scan: (maVe) => axiosClient.get(`${BASE}/ve/${encodeURIComponent(maVe)}`).then(unwrap),
  checkin: (payload) => axiosClient.post(`${BASE}/check-in`, payload).then(unwrap),
  undo: (payload) => axiosClient.post(`${BASE}/hoan-tac`, payload).then(unwrap),
  complete: (payload) => axiosClient.post(`${BASE}/chot-hoan-tat`, payload).then(unwrap),
};
