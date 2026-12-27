import { useCallback, useEffect, useRef, useState } from 'react';
import { sanSubsidyService } from '../services/san/sanSubsidyService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 10, total: 0, totalPages: 1 };
const EMPTY_DATA = {
  kdl_options: [],
  kdl_chon: null,
  cho_tra_tro_gia: [],
  phieu: [],
  meta: EMPTY_META,
};

/** [SAN-15] Chọn KDL, gom phiếu trợ giá PTTG, hủy phiếu chưa trả, giả lập SePay dev & xem lịch sử. */
export function useSanSubsidy() {
  const [kdlToken, setKdlToken] = useState('');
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
      if (kdlToken) params.kdl_token = kdlToken;
      if (status) params.trangthai = status;
      const res = await sanSubsidyService.overview(params);
      if (seqRef.current !== seq) return;
      setData({ ...EMPTY_DATA, ...(res || {}), meta: res?.meta || EMPTY_META });
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [kdlToken, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeKdl = useCallback((next) => {
    setKdlToken(next);
    setPage(1);
  }, []);

  const changeStatus = useCallback((next) => {
    setStatus(next);
    setPage(1);
  }, []);

  const createSubsidyTicket = useCallback(async (payload) => {
    const res = await sanSubsidyService.createSubsidyTicket(payload);
    await load();
    return res;
  }, [load]);

  const cancelSubsidyTicket = useCallback(async (ma) => {
    const res = await sanSubsidyService.cancelSubsidyTicket(ma);
    await load();
    return res;
  }, [load]);

  const simulateSubsidyTicket = useCallback(async (ma) => {
    const res = await sanSubsidyService.simulateSubsidyTicket(ma);
    await load();
    return res;
  }, [load]);

  return {
    kdlToken, changeKdl, status, changeStatus, page, setPage,
    data, meta: data.meta, loading, error, reload: load,
    createSubsidyTicket, cancelSubsidyTicket, simulateSubsidyTicket,
  };
}
