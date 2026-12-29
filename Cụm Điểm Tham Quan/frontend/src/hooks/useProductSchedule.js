import { useCallback, useState } from 'react';
import { addDaysISO, todayVnStr } from '../utils/priceScheduleUtils';

/** Quản lý trạng thái Lịch giá & Tồn vé, Ma trận giá, Số vé tối đa và Điều chỉnh tồn ngày lẻ. */
export function useProductSchedule({ idKey, loadDetail, listTon, addGia, addTon, updateSoVeToiDa }) {
  const [target, setTarget] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockPrefill, setStockPrefill] = useState(null);
  const [startDate, setStartDate] = useState(() => todayVnStr());
  const [dayCount, setDayCount] = useState(14);
  const [tonList, setTonList] = useState([]);
  const [tonLoading, setTonLoading] = useState(false);

  const fetchTon = useCallback(async (ma, start, count) => {
    setTonLoading(true);
    try {
      const den = addDaysISO(start, count - 1);
      setTonList((await listTon(ma, { tu_ngay: start, den_ngay: den })) || []);
    } finally {
      setTonLoading(false);
    }
  }, [listTon]);

  const openSchedule = useCallback(async (item) => {
    const ma = item[idKey];
    const start = todayVnStr();
    setStartDate(start);
    setTarget(await loadDetail(ma));
    setScheduleOpen(true);
    await fetchTon(ma, start, dayCount);
  }, [idKey, loadDetail, fetchTon, dayCount]);

  const openPriceDirect = useCallback(async (item) => {
    setTarget(await loadDetail(item[idKey]));
    setPriceOpen(true);
  }, [idKey, loadDetail]);

  const openStockDirect = useCallback(async (item, prefill = null) => {
    const det = target && target[idKey] === item[idKey] ? target : await loadDetail(item[idKey]);
    setTarget(det);
    setStockPrefill(prefill);
    setStockOpen(true);
  }, [idKey, target, loadDetail]);

  const changeWindow = useCallback(async (nextStart, nextCount) => {
    setStartDate(nextStart);
    setDayCount(nextCount);
    if (target?.[idKey]) await fetchTon(target[idKey], nextStart, nextCount);
  }, [idKey, target, fetchTon]);

  const submitGia = useCallback(async (payload) => {
    if (!target?.[idKey]) return;
    const ma = target[idKey];
    await addGia(ma, payload);
    setTarget(await loadDetail(ma));
    if (scheduleOpen) await fetchTon(ma, startDate, dayCount);
  }, [idKey, target, addGia, loadDetail, scheduleOpen, fetchTon, startDate, dayCount]);

  const submitTon = useCallback(async (payload) => {
    if (!target?.[idKey]) return null;
    const ma = target[idKey];
    const res = await addTon(ma, payload);
    if (scheduleOpen) await fetchTon(ma, startDate, dayCount);
    return res;
  }, [idKey, target, addTon, scheduleOpen, fetchTon, startDate, dayCount]);

  const submitMax = useCallback(async (sovetoida) => {
    if (!target?.[idKey] || !updateSoVeToiDa) return null;
    const ma = target[idKey];
    const det = await updateSoVeToiDa(ma, sovetoida);
    setTarget(det);
    if (scheduleOpen) await fetchTon(ma, startDate, dayCount);
    return det;
  }, [idKey, target, updateSoVeToiDa, scheduleOpen, fetchTon, startDate, dayCount]);

  return {
    target, scheduleOpen, closeSchedule: () => setScheduleOpen(false),
    priceOpen, setPriceOpen, stockOpen, setStockOpen, stockPrefill, setStockPrefill,
    startDate, dayCount, tonList, tonLoading,
    openSchedule, openPriceDirect, openStockDirect, changeWindow, submitGia, submitTon, submitMax,
  };
}
