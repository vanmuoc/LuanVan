import { useCallback, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { useInfiniteList } from './useInfiniteList';

const EMPTY_COUNTS = { hom_nay: 0, sap_di: 0, da_dung: 0 };

/** Vé điện tử của khách, chia nhóm Hôm nay / Sắp đi / Đã dùng (cuộn-tải + chọn số dòng + nhảy trang). */
export function useKhTickets() {
  const [nhom, setNhomState] = useState('hom_nay');
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [autoPicked, setAutoPicked] = useState(false);

  const loader = useCallback(async ({ page, pageSize }) => {
    const res = await khOrderService.myTickets({ nhom, page, pageSize });
    const nextCounts = res?.nhom || EMPTY_COUNTS;
    setCounts(nextCounts);
    if (!autoPicked && (nextCounts[nhom] || 0) === 0) {
      const first = ['hom_nay', 'sap_di', 'da_dung'].find((key) => (nextCounts[key] || 0) > 0);
      if (first && first !== nhom) {
        setAutoPicked(true);
        setNhomState(first);
      }
    }
    return res;
  }, [nhom, autoPicked]);

  const list = useInfiniteList(loader);

  const setNhom = useCallback((next) => {
    setAutoPicked(true);
    setNhomState(next);
  }, []);

  return {
    ...list,
    filtered: list.items,
    counts,
    nhom,
    setNhom,
  };
}
