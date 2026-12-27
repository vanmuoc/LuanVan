import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;

/** Đánh giá của Khách hàng ([KH-16]), phản hồi của KDL ([KDL-15]) và danh sách công khai. */
export const reviewService = {
  // KH: mục đã đủ điều kiện đánh giá trong 1 phần đơn KDL
  khEligibility: (params) => axiosClient.get('/kh/danh-gia/kha-thi', { params }).then(unwrap),
  khCreate: (payload) => axiosClient.post('/kh/danh-gia', toFormDataIfNeeded(payload)).then(unwrap),

  // KDL: danh sách gộp 3 bảng + phản hồi
  kdlList: (params) => axiosClient.get('/kdl/danh-gia', { params }).then(unwrapPage),
  kdlReply: (token, payload) =>
    axiosClient.post(`/kdl/danh-gia/${enc(token)}/phan-hoi`, payload).then(unwrap),

  // Công khai: theo loại + slug đã mã hóa, không lộ *_ma
  publicList: (type, slug, params) =>
    axiosClient.get(`/public/danh-gia/${enc(type)}/${enc(slug)}`, { params }).then(unwrap),
};
