import { useCallback, useEffect, useRef, useState } from 'react';
import { kdlRefundService } from '../services/kdl/kdlRefundService';
import { khIncidentRefundService } from '../services/kh/khIncidentRefundService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 1 };

/** Hook danh sách & lưu minh chứng hoàn tiền cho KDL ([KDL-14]). */
export function useKdlRefunds() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const params = { page, pageSize: 20 };
      if (status) params.trangthai = status;
      const res = await kdlRefundService.listRefunds(params);
      if (seqRef.current !== seq) return;
      setItems(res?.items || []);
      setMeta(res?.meta || EMPTY_META);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);

  const saveProof = useCallback(async (htToken, payload) => {
    const res = await kdlRefundService.saveProof(htToken, payload);
    await load();
    return res;
  }, [load]);

  return {
    status, changeStatus: (next) => { setStatus(next); setPage(1); },
    page, setPage, items, meta, loading, error, reload: load, saveProof,
  };
}

/** Hook thao tác báo sự cố / xác nhận / khiếu nại hoàn tiền phía Khách hàng ([KH-15]). */
export function useKhIncidentActions(onChanged) {
  const reportIncident = useCallback(async (payload) => {
    const res = await khIncidentRefundService.reportIncident(payload);
    await onChanged?.();
    return res;
  }, [onChanged]);

  const confirmRefund = useCallback(async (htToken) => {
    const res = await khIncidentRefundService.confirmRefund(htToken);
    await onChanged?.();
    return res;
  }, [onChanged]);

  const disputeRefund = useCallback(async (htToken, lyDo) => {
    const res = await khIncidentRefundService.disputeRefund(htToken, lyDo);
    await onChanged?.();
    return res;
  }, [onChanged]);

  return { reportIncident, confirmRefund, disputeRefund };
}
