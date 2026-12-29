import { useCallback, useState } from 'react';
import { sanIncidentService } from '../services/san/sanIncidentService';
import { useInfiniteList } from './useInfiniteList';

/** Hook tra cứu tài khoản KDL & Khách hàng cho Admin Sàn ([SAN-11]) — cuộn-tải + nhảy trang. */
export function useSanAccounts() {
  const [loai, setLoai] = useState('kdl');
  const [q, setQ] = useState('');
  const [danhGia, setDanhGia] = useState('');

  const loader = useCallback(({ page, pageSize }) => sanIncidentService.lookupAccounts({
    loai, page, pageSize,
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(loai === 'kdl' && danhGia ? { danh_gia: danhGia } : {}),
  }), [loai, q, danhGia]);

  const list = useInfiniteList(loader);

  return {
    ...list,
    loai, changeLoai: setLoai,
    q, changeQuery: setQ,
    danhGia, changeDanhGia: setDanhGia,
  };
}
