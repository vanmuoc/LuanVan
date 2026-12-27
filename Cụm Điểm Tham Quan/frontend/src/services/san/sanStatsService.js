import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** [SAN-14] Dashboard GMV, hoa hồng, trợ giá và cảnh báo chất lượng toàn sàn. */
export const sanStatsService = {
  dashboard: (params) => axiosClient.get('/san/thong-ke', { params }).then(unwrap),
};
