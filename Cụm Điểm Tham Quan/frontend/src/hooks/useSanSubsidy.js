import { useCallback, useState } from 'react';
import { sanSubsidyService } from '../services/san/sanSubsidyService';
import { useInfiniteList } from './useInfiniteList';

/** [SAN-15] Chọn KDL, gom phiếu trợ giá PTTG, hủy phiếu chưa trả, giả lập SePay dev & lịch sử (cuộn-tải + nhảy trang). */
export function useSanSubsidy() {
  const [kdlToken, setKdlToken] = useState('');
  const [status, setStatus] = useState('');
  const [headerCache, setHeaderCache] = useState({ kdl_options: [], cho_tra_tro_gia: [] });

  const loader = useCallback(async ({ page, pageSize }) => {
    const params = {
      page, pageSize,
      ...(kdlToken ? { kdl_token: kdlToken } : {}),
      ...(status ? { trangthai: status } : {}),
    };
    const res = await sanSubsidyService.overview(params);
    setHeaderCache({
      kdl_options: res?.kdl_options || [],
      cho_tra_tro_gia: res?.cho_tra_tro_gia || [],
    });
    return res;
  }, [kdlToken, status]);

  const list = useInfiniteList(loader);

  const createSubsidyTicket = useCallback(async (payload) => {
    const res = await sanSubsidyService.createSubsidyTicket(payload);
    list.reload();
    return res;
  }, [list]);

  const cancelSubsidyTicket = useCallback(async (ma) => {
    const res = await sanSubsidyService.cancelSubsidyTicket(ma);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const simulateSubsidyTicket = useCallback(async (ma) => {
    const res = await sanSubsidyService.simulateSubsidyTicket(ma);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const data = {
    kdl_options: list.payload?.kdl_options ?? headerCache.kdl_options,
    cho_tra_tro_gia: list.payload?.cho_tra_tro_gia ?? headerCache.cho_tra_tro_gia,
    phieu: list.items,
  };

  return {
    ...list,
    kdlToken, changeKdl: setKdlToken,
    status, changeStatus: setStatus,
    data,
    createSubsidyTicket, cancelSubsidyTicket, simulateSubsidyTicket,
  };
}
