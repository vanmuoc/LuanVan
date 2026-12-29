import { useCallback, useState } from 'react';
import { sanIncidentService } from '../services/san/sanIncidentService';
import { useInfiniteList } from './useInfiniteList';

/** Hook quản lý Sự cố & Phiếu hoàn tiền phía Admin Sàn ([SAN-10]) — cuộn-tải + nhảy trang. */
export function useSanIncidents() {
  const [tab, setTab] = useState('su-co');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');

  const loader = useCallback(({ page, pageSize }) => {
    const params = {
      page, pageSize,
      ...(status ? { trangthai: status } : {}),
      ...(q.trim() ? { q: q.trim() } : {}),
    };
    return tab === 'su-co'
      ? sanIncidentService.listIncidents(params)
      : sanIncidentService.listRefunds(params);
  }, [tab, status, q]);

  const list = useInfiniteList(loader);

  const changeTab = useCallback((next) => { setTab(next); setStatus(''); }, []);

  const loadIncidentDetail = useCallback((token) => sanIncidentService.incidentDetail(token), []);

  const decideIncident = useCallback(async (token, payload) => {
    const res = await sanIncidentService.decideIncident(token, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const saveProof = useCallback(async (htToken, payload) => {
    const res = await sanIncidentService.saveProof(htToken, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const resolveDispute = useCallback(async (htToken, payload) => {
    const res = await sanIncidentService.resolveDispute(htToken, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  return {
    ...list,
    tab, changeTab, status, changeStatus: setStatus, q, changeQuery: setQ,
    loadIncidentDetail, decideIncident, saveProof, resolveDispute,
  };
}
