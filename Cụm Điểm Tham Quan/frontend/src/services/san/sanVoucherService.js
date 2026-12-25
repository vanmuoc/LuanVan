import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const sanVoucherService = {
  list: () => axiosClient.get('/san/ma-giam-gia').then(unwrap),
  create: (payload) => axiosClient.post('/san/ma-giam-gia', payload).then(unwrap),
  update: (ma, payload) => axiosClient.put(`/san/ma-giam-gia/${encodeURIComponent(ma)}`, payload).then(unwrap),
  remove: (ma) => axiosClient.delete(`/san/ma-giam-gia/${encodeURIComponent(ma)}`).then(unwrap),
};
