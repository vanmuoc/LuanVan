import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const kdlVoucherService = {
  list: () => axiosClient.get('/kdl/ma-giam-gia').then(unwrap),
  create: (payload) => axiosClient.post('/kdl/ma-giam-gia', payload).then(unwrap),
  update: (ma, payload) => axiosClient.put(`/kdl/ma-giam-gia/${encodeURIComponent(ma)}`, payload).then(unwrap),
  remove: (ma) => axiosClient.delete(`/kdl/ma-giam-gia/${encodeURIComponent(ma)}`).then(unwrap),
};
