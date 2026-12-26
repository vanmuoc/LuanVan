import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;

/** [KDL-14] Dịch vụ quản lý phiếu hoàn tiền & lưu ảnh minh chứng chuyển khoản của KDL. */
export const kdlRefundService = {
  listRefunds: (params) => axiosClient.get('/kdl/hoan-tien', { params }).then(unwrap),
  saveProof: (htToken, payload) =>
    axiosClient.post(`/kdl/hoan-tien/${enc(htToken)}/minh-chung`, toFormDataIfNeeded(payload)).then(unwrap),
};
