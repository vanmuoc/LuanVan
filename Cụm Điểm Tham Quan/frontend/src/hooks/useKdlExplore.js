import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { useInfiniteList } from './useInfiniteList';

const EMPTY = {
  q: '', kdv_ma: '', dmdvkdl_ma: '', dmdtq_ma: '', kgpvkdl_ma: '', ngay: '',
  ndv_ma: '', ldvkql_ma: '', ldtq_ma: '', gia_tu: '', gia_den: '',
};
const KEYS = Object.keys(EMPTY);

function readParams(sp) {
  const next = { ...EMPTY };
  for (const k of KEYS) {
    const v = sp.get(k);
    if (v !== null) next[k] = v;
  }
  return next;
}

/** Nạp KDL + Dịch vụ/Điểm tham quan phân trang từ server theo 1 Khu du lịch (màn hình [KH-18]). */
export function useKdlExplore(slug) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => readParams(searchParams));
  const [header, setHeader] = useState(null);

  const rawTab = searchParams.get('tab');
  const tab = rawTab === 'dich-vu' || rawTab === 'diem-tham-quan' ? rawTab : 'tat-ca';

  const syncUrl = useCallback((nextFilters, nextTab) => {
    const params = {};
    if (nextTab && nextTab !== 'tat-ca') params.tab = nextTab;
    for (const k of KEYS) {
      if (nextFilters[k]) params[k] = nextFilters[k];
    }
    setSearchParams(params, { replace: true });
  }, [setSearchParams]);

  const setTab = useCallback((nextTab) => {
    syncUrl(filters, nextTab);
  }, [filters, syncUrl]);

  const loader = useCallback(async ({ page, pageSize }) => {
    if (!slug) throw Object.assign(new Error('Đường dẫn khu du lịch không hợp lệ'), { status: 404 });
    const res = await publicCatalogService.getKdlSanPham(slug, { ...filters, loai: tab, page, pageSize });
    setHeader(res);
    const dv = (res?.dich_vu || []).map((x) => ({ ...x, _kind: 'dich-vu' }));
    const dtq = (res?.diem_tham_quan || []).map((x) => ({ ...x, _kind: 'diem-tham-quan' }));
    const items = tab === 'dich-vu' ? dv : tab === 'diem-tham-quan' ? dtq : [...dv, ...dtq];
    return { ...res, items };
  }, [slug, filters, tab]);

  const list = useInfiniteList(loader);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      syncUrl(next, tab);
      return next;
    });
  }, [syncUrl, tab]);

  const resetFilters = useCallback(() => {
    setFilters(EMPTY);
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const dichVu = list.items.filter((x) => x._kind === 'dich-vu');
  const diemThamQuan = list.items.filter((x) => x._kind === 'diem-tham-quan');
  const counts = header?.so_luong || { dich_vu: dichVu.length, diem_tham_quan: diemThamQuan.length };

  return {
    ...list,
    tab, setTab,
    data: header,
    dichVu, diemThamQuan, counts,
    filters, updateFilters, resetFilters,
  };
}
