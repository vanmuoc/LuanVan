import { useCallback, useState } from 'react';
import { kdlRefundService } from '../services/kdl/kdlRefundService';
import { khIncidentRefundService } from '../services/kh/khIncidentRefundService';
import { useInfiniteList } from './useInfiniteList';

/** Hook danh sách & lưu minh chứng hoàn tiền cho KDL ([KDL-14]) — cuộn-tải + nhảy trang. */
export function useKdlRefunds() {
  const [status, setStatus] = useState('');

  const loader = useCallback(
    ({ page, pageSize }) => kdlRefundService.listRefunds({
      page, pageSize,
      ...(status ? { trangthai: status } : {}),
    }),
    [status]
  );
  const list = useInfiniteList(loader);

  const saveProof = useCallback(async (htToken, payload) => {
    const res = await kdlRefundService.saveProof(htToken, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  return {
    ...list,
    status,
    changeStatus: setStatus,
    saveProof,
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
