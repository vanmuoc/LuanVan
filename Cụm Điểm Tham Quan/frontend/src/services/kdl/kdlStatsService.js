import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** [KDL-18] Dashboard thống kê doanh thu, vé, đánh giá của KDL đang đăng nhập. */
export const kdlStatsService = {
  dashboard: (params) => axiosClient.get('/kdl/thong-ke', { params }).then(unwrap),
};
