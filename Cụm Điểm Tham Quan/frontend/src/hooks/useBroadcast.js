import { useCallback, useEffect, useRef, useState } from 'react';
import { inboxService } from '../services/common/inboxService';
import { toApiError } from '../config/http';

/** [KDL-17] Gửi thông báo cho khách theo dõi, lọc nhóm từng đặt đơn 30/90 ngày. */
export function useKdlBroadcast() {
  const [nhom, setNhom] = useState('tat_ca');
  const [audience, setAudience] = useState({ so_luong: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const loadAudience = useCallback(async (value) => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await inboxService.kdlAudience({ nhom: value });
      if (seqRef.current !== seq) return;
      setAudience({ so_luong: res?.so_luong || 0, items: res?.items || [] });
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, []);

  useEffect(() => { loadAudience(nhom); }, [loadAudience, nhom]);

  const send = useCallback(async (payload) => {
    const res = await inboxService.kdlBroadcast({ ...payload, nhom });
    await loadAudience(nhom);
    return res;
  }, [nhom, loadAudience]);

  return { nhom, setNhom, audience, loading, error, send, reload: () => loadAudience(nhom) };
}

/** [SAN-13] Sàn chọn 1 KDL / 1 KH hoặc gửi toàn bộ. */
export function useSanBroadcast() {
  const [doiTuong, setDoiTuongState] = useState('kdl');
  const [q, setQState] = useState('');
  const [recipients, setRecipients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const loadRecipients = useCallback(async (doi, keyword) => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const params = { doi_tuong: doi };
      if (keyword.trim()) params.q = keyword.trim();
      const res = await inboxService.sanRecipients(params);
      if (seqRef.current !== seq) return;
      setRecipients(res?.items || []);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, []);

  useEffect(() => { loadRecipients(doiTuong, q); }, [loadRecipients, doiTuong, q]);

  const setDoiTuong = useCallback((next) => { setDoiTuongState(next); setQState(''); }, []);
  const send = useCallback(async (payload) => {
    const res = await inboxService.sanBroadcast({ ...payload, doi_tuong: doiTuong });
    await loadRecipients(doiTuong, q);
    return res;
  }, [doiTuong, q, loadRecipients]);

  return { doiTuong, setDoiTuong, q, setQ: setQState, recipients, loading, error, send };
}
