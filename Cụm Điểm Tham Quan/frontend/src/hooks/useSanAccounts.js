import { useCallback, useEffect, useRef, useState } from 'react';
import { sanIncidentService } from '../services/san/sanIncidentService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 1 };

/** Hook tra cứu tài khoản KDL & Khách hàng cho Admin Sàn ([SAN-11]). */
export function useSanAccounts() {
  const [loai, setLoai] = useState('kdl');
  const [q, setQ] = useState('');
  const [danhGia, setDanhGia] = useState('');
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
      const params = { loai, page, pageSize: 20 };
      if (q.trim()) params.q = q.trim();
      if (loai === 'kdl' && danhGia) params.danh_gia = danhGia;
      const res = await sanIncidentService.lookupAccounts(params);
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
  }, [loai, q, danhGia, page]);

  useEffect(() => { load(); }, [load]);

  return {
    loai, changeLoai: (next) => { setLoai(next); setPage(1); },
    q, changeQuery: (next) => { setQ(next); setPage(1); },
    danhGia, changeDanhGia: (next) => { setDanhGia(next); setPage(1); },
    page, setPage, items, meta, loading, error, reload: load,
  };
}
