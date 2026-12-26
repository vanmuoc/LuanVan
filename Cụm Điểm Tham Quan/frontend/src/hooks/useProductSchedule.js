import { useCallback, useState } from 'react';
import { addDaysISO, todayVnStr } from '../utils/priceScheduleUtils';

/** Quản lý trạng thái mở Lịch giá & Tồn vé, Ma trận giá và Mở bán dải ngày cho trang Dịch vụ / Điểm tham quan. */
export function useProductSchedule({ idKey, loadDetail, listTon, addGia, addTon }) {
  const [target, setTarget] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockPrefill, setStockPrefill] = useState(null);
  const [startDate, setStartDate] = useState(() => todayVnStr());
  const [dayCount, setDayCount] = useState(14);
  const [tonList, setTonList] = useState([]);
  const [tonLoading, setTonLoading] = useState(false);

  const fetchTon = useCallback(
    async (ma, start, count) => {
      setTonLoading(true);
      try {
        const den = addDaysISO(start, count - 1);
        const rows = await listTon(ma, { tu_ngay: start, den_ngay: den });
        setTonList(rows || []);
      } finally {
        setTonLoading(false);
      }
    },
    [listTon]
  );

  const openSchedule = useCallback(
    async (item) => {
      const ma = item[idKey];
      const start = todayVnStr();
      setStartDate(start);
      const det = await loadDetail(ma);
      setTarget(det);
      setScheduleOpen(true);
      await fetchTon(ma, start, dayCount);
    },
    [idKey, loadDetail, fetchTon, dayCount]
  );

  const openPriceDirect = useCallback(
    async (item) => {
      const det = await loadDetail(item[idKey]);
      setTarget(det);
      setPriceOpen(true);
    },
    [idKey, loadDetail]
  );

  const openStockDirect = useCallback(
    async (item, prefill = null) => {
      const det = target && target[idKey] === item[idKey] ? target : await loadDetail(item[idKey]);
      setTarget(det);
      setStockPrefill(prefill);
      setStockOpen(true);
    },
    [idKey, target, loadDetail]
  );

  const changeWindow = useCallback(
    async (nextStart, nextCount) => {
      setStartDate(nextStart);
      setDayCount(nextCount);
      if (target?.[idKey]) await fetchTon(target[idKey], nextStart, nextCount);
    },
    [idKey, target, fetchTon]
  );

  const submitGia = useCallback(
    async (payload) => {
      if (!target?.[idKey]) return;
      const ma = target[idKey];
      await addGia(ma, payload);
      setTarget(await loadDetail(ma));
    },
    [idKey, target, addGia, loadDetail]
  );

  const submitTon = useCallback(
    async (payload) => {
      if (!target?.[idKey]) return null;
      const ma = target[idKey];
      const res = await addTon(ma, payload);
      if (scheduleOpen) await fetchTon(ma, startDate, dayCount);
      return res;
    },
    [idKey, target, addTon, scheduleOpen, fetchTon, startDate, dayCount]
  );

  return {
    target,
    scheduleOpen,
    closeSchedule: () => setScheduleOpen(false),
    priceOpen,
    setPriceOpen,
    stockOpen,
    setStockOpen,
    stockPrefill,
    setStockPrefill,
    startDate,
    dayCount,
    tonList,
    tonLoading,
    openSchedule,
    openPriceDirect,
    openStockDirect,
    changeWindow,
    submitGia,
    submitTon,
  };
}
