import { useCallback, useEffect, useRef, useState } from 'react';
import { kdlSettlementService } from '../services/kdl/kdlSettlementService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 10, total: 0, totalPages: 1 };
const EMPTY_DATA = {
  cho_thanh_toan: [],
  cho_tra_tro_gia: [],
  phieu: [],
  tro_gia: [],
  meta: EMPTY_META,
};

/** [KDL-19] Gom phiếu tất toán phí sàn, hủy phiếu chưa trả, giả lập SePay dev & xem lịch sử trợ giá. */
export function useKdlSettlement() {
  const [tab, setTab] = useState('phi-san');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const params = { page, pageSize: 10 };
      if (status) params.trangthai = status;
      const res = await kdlSettlementService.overview(params);
      if (seqRef.current !== seq) return;
      setData({ ...EMPTY_DATA, ...(res || {}), meta: res?.meta || EMPTY_META });
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = useCallback((next) => {
    setStatus(next);
    setPage(1);
  }, []);

  const createFeeTicket = useCallback(async (payload) => {
    const res = await kdlSettlementService.createFeeTicket(payload);
    await load();
    return res;
  }, [load]);

  const cancelFeeTicket = useCallback(async (ma) => {
    const res = await kdlSettlementService.cancelFeeTicket(ma);
    await load();
    return res;
  }, [load]);

  const simulateFeeTicket = useCallback(async (ma) => {
    const res = await kdlSettlementService.simulateFeeTicket(ma);
    await load();
    return res;
  }, [load]);

  return {
    tab, setTab, status, changeStatus, page, setPage,
    data, meta: data.meta, loading, error, reload: load,
    createFeeTicket, cancelFeeTicket, simulateFeeTicket,
  };
}
