import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** Điều kiện tạo / gửi duyệt Dịch vụ & Điểm tham quan (preflight dùng chung với backend). */
export const kdlReadinessService = {
  get: ({ loai, ma }) =>
    axiosClient
      .get('/kdl/dieu-kien-san-pham', { params: ma ? { loai, ma } : { loai } })
      .then(unwrap),
};
