import { useCallback, useEffect, useRef, useState } from 'react';
import { sanIncidentService } from '../services/san/sanIncidentService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 1 };

/** Hook quản lý Sự cố & Phiếu hoàn tiền phía Admin Sàn ([SAN-10]). */
export function useSanIncidents() {
  const [tab, setTab] = useState('su-co');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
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
      if (q.trim()) params.q = q.trim();
      const res = tab === 'su-co'
        ? await sanIncidentService.listIncidents(params)
        : await sanIncidentService.listRefunds(params);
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
  }, [tab, status, q, page]);

  useEffect(() => { load(); }, [load]);

  const changeTab = (next) => { setTab(next); setStatus(''); setPage(1); };
  const changeStatus = (next) => { setStatus(next); setPage(1); };
  const changeQuery = (next) => { setQ(next); setPage(1); };

  const loadIncidentDetail = useCallback((token) => sanIncidentService.incidentDetail(token), []);
  const decideIncident = useCallback(async (token, payload) => {
    const res = await sanIncidentService.decideIncident(token, payload);
    await load();
    return res;
  }, [load]);

  const saveProof = useCallback(async (htToken, payload) => {
    const res = await sanIncidentService.saveProof(htToken, payload);
    await load();
    return res;
  }, [load]);

  const resolveDispute = useCallback(async (htToken, payload) => {
    const res = await sanIncidentService.resolveDispute(htToken, payload);
    await load();
    return res;
  }, [load]);

  return {
    tab, changeTab, status, changeStatus, q, changeQuery, page, setPage,
    items, meta, loading, error, reload: load,
    loadIncidentDetail, decideIncident, saveProof, resolveDispute,
  };
}
