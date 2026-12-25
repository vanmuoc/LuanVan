import { useCallback, useEffect, useRef, useState } from 'react';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { toApiError } from '../config/http';

export function useDanhMucDiaChinh(initialThMa = '') {
  const [tinhList, setTinhList] = useState([]);
  const [xaList, setXaList] = useState([]);
  const [nganHangList, setNganHangList] = useState([]);
  const [selectedThMa, setSelectedThMa] = useState(initialThMa);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingXa, setLoadingXa] = useState(false);
  const [error, setError] = useState(null);
  const xaSeq = useRef(0);

  const reloadInit = useCallback(async () => {
    setLoadingInit(true);
    setError(null);
    try {
      const [tinh, nganHang] = await Promise.all([
        danhMucChungService.getTinh(),
        danhMucChungService.getNganHang(),
      ]);
      setTinhList(tinh || []);
      setNganHangList(nganHang || []);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    reloadInit();
  }, [reloadInit]);

  useEffect(() => {
    if (!selectedThMa) {
      setXaList([]);
      return;
    }
    const ticket = ++xaSeq.current;
    setLoadingXa(true);
    danhMucChungService
      .getXa(selectedThMa)
      .then((rows) => {
        if (ticket === xaSeq.current) setXaList(rows || []);
      })
      .catch(() => {
        if (ticket === xaSeq.current) setXaList([]);
      })
      .finally(() => {
        if (ticket === xaSeq.current) setLoadingXa(false);
      });
  }, [selectedThMa]);

  return {
    tinhList,
    xaList,
    nganHangList,
    selectedThMa,
    setSelectedThMa,
    loadingInit,
    loadingXa,
    error,
    reloadInit,
  };
}
