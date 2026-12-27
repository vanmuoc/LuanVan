import { useStatsQuery } from './useStatsQuery';
import { sanStatsService } from '../services/san/sanStatsService';

/** [SAN-14] Số liệu dashboard toàn sàn (chỉ role SAN). */
export function useSanStats() {
  return useStatsQuery(sanStatsService.dashboard);
}
