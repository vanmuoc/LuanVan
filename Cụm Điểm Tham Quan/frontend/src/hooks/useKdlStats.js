import { useStatsQuery } from './useStatsQuery';
import { kdlStatsService } from '../services/kdl/kdlStatsService';

/** [KDL-18] Số liệu dashboard của KDL đang đăng nhập (backend tự lọc theo JWT). */
export function useKdlStats() {
  return useStatsQuery(kdlStatsService.dashboard);
}
