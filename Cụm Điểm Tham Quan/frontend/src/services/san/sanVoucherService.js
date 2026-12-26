import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

export const sanVoucherService = {
  list: () => axiosClient.get('/san/ma-giam-gia').then(unwrap),
  create: (payload) => axiosClient.post('/san/ma-giam-gia', toFormDataIfNeeded(payload)).then(unwrap),
  update: (ma, payload) => axiosClient.put(`/san/ma-giam-gia/${encodeURIComponent(ma)}`, toFormDataIfNeeded(payload)).then(unwrap),
  remove: (ma) => axiosClient.delete(`/san/ma-giam-gia/${encodeURIComponent(ma)}`).then(unwrap),
};
