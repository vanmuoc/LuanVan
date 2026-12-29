import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

export const kdlVoucherService = {
  list: (params) => axiosClient.get('/kdl/ma-giam-gia', params ? { params } : undefined).then(unwrap),
  create: (payload) => axiosClient.post('/kdl/ma-giam-gia', toFormDataIfNeeded(payload)).then(unwrap),
  update: (ma, payload) => axiosClient.put(`/kdl/ma-giam-gia/${encodeURIComponent(ma)}`, toFormDataIfNeeded(payload)).then(unwrap),
  remove: (ma) => axiosClient.delete(`/kdl/ma-giam-gia/${encodeURIComponent(ma)}`).then(unwrap),
};
