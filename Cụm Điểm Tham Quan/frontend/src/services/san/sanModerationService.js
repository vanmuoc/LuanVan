import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;
const BASE = '/san/kiem-duyet';

/**
 * Hàng đợi kiểm duyệt của Sàn cho 2 loại sản phẩm KDL.
 * `kind` là đoạn URL: 'dich-vu' | 'diem-tham-quan'.
 */
export const sanModerationService = {
  list: (kind, params) => axiosClient.get(`${BASE}/${kind}`, params ? { params } : undefined).then(unwrap),
  moderate: (kind, ma, payload) => axiosClient.post(`${BASE}/${kind}/${enc(ma)}`, payload).then(unwrap),
};
