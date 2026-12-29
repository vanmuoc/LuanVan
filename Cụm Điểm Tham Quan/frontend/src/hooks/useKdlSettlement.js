import { useCallback, useState } from 'react';
import { kdlSettlementService } from '../services/kdl/kdlSettlementService';
import { useInfiniteList } from './useInfiniteList';

/** [KDL-19] Gom phiếu tất toán phí sàn, hủy phiếu chưa trả, giả lập SePay dev & lịch sử trợ giá (cuộn-tải + nhảy trang). */
export function useKdlSettlement() {
  const [tab, setTabState] = useState('phi-san');
  const [status, setStatus] = useState('');
  const [eligibleCache, setEligibleCache] = useState({ cho_thanh_toan: [], cho_tra_tro_gia: [] });

  const loader = useCallback(async ({ page, pageSize }) => {
    const params = {
      page, pageSize,
      ...(tab === 'tro-gia' ? { loai: 'tro-gia' } : {}),
      ...(status ? { trangthai: status } : {}),
    };
    const res = await kdlSettlementService.overview(params);
    setEligibleCache((prev) => ({
      cho_thanh_toan: res?.cho_thanh_toan ?? prev.cho_thanh_toan,
      cho_tra_tro_gia: res?.cho_tra_tro_gia ?? prev.cho_tra_tro_gia,
    }));
    return res;
  }, [tab, status]);

  const list = useInfiniteList(loader);

  const setTab = useCallback((next) => {
    setTabState(next);
    setStatus('');
  }, []);

  const createFeeTicket = useCallback(async (payload) => {
    const res = await kdlSettlementService.createFeeTicket(payload);
    list.reload();
    return res;
  }, [list]);

  const cancelFeeTicket = useCallback(async (ma) => {
    const res = await kdlSettlementService.cancelFeeTicket(ma);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const simulateFeeTicket = useCallback(async (ma) => {
    const res = await kdlSettlementService.simulateFeeTicket(ma);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const data = {
    cho_thanh_toan: list.payload?.cho_thanh_toan ?? eligibleCache.cho_thanh_toan,
    cho_tra_tro_gia: list.payload?.cho_tra_tro_gia ?? eligibleCache.cho_tra_tro_gia,
    phieu: tab === 'phi-san' ? list.items : [],
    tro_gia: tab === 'tro-gia' ? list.items : [],
  };

  return {
    ...list,
    tab, setTab, status, changeStatus: setStatus,
    data,
    createFeeTicket, cancelFeeTicket, simulateFeeTicket,
  };
}
