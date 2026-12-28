import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;

export const khSocialService = {
  getInteractions: (params) => axiosClient.get('/kh/tuong-tac', { params }).then(unwrap),
  getStatus: (type, slug) =>
    axiosClient.get('/kh/tuong-tac/trang-thai', { params: { type, slug } }).then(unwrap),
  add: (type, slug) => axiosClient.post(`/kh/tuong-tac/${type}/${enc(slug)}`).then(unwrap),
  remove: (type, slug) => axiosClient.delete(`/kh/tuong-tac/${type}/${enc(slug)}`).then(unwrap),
};
