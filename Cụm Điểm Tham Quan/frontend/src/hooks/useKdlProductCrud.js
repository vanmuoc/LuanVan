import { useCallback, useState } from 'react';
import { useInfiniteList } from './useInfiniteList';
import { kdlConfigService } from '../services/kdl/kdlConfigService';
import { danhMucChungService } from '../services/common/danhMucChungService';

/** Hook CRUD + media/giá/khung giờ/số vé tối đa/tồn ngày dùng chung cho Dịch vụ và Điểm tham quan KDL. */
export function useKdlProductCrud({ service, catalogKey, getLoai, skipList = false }) {
  const loader = useCallback(
    ({ page, pageSize }) => (skipList
      ? Promise.resolve({ items: [], meta: { page: 1, pageSize, total: 0, totalPages: 0 } })
      : service.list({ page, pageSize })),
    [service, skipList]
  );
  const list = useInfiniteList(loader);
  const [options, setOptions] = useState(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const syncList = useCallback(async () => { if (!skipList) await list.refreshLoaded(); }, [list, skipList]);

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [danhMuc, kdv, khungGio, loai, nganh, dtv] = await Promise.all([
        kdlConfigService.listCatalog(catalogKey), kdlConfigService.listCatalog('khu-dich-vu'),
        kdlConfigService.listKhungGio(), getLoai(),
        danhMucChungService.getNganhDichVu(), danhMucChungService.getDoiTuongVe(),
      ]);
      setOptions({
        danh_muc: danhMuc || [], kdv: (kdv || []).filter((x) => x.kdv_trangthai !== false),
        khung_gio: (khungGio || []).filter((x) => x.kgpvkdl_trangthai !== false),
        loai: loai || [], nganh: (nganh || []).filter((x) => !x.so_con), dtv: dtv || [],
      });
    } finally { setOptionsLoading(false); }
  }, [catalogKey, getLoai]);

  const loadDetail = useCallback(async (ma) => {
    const data = await service.get(ma); setDetail(data); return data;
  }, [service]);
  const create = useCallback(async (payload) => {
    const data = await service.create(payload); if (!skipList) list.reload(); return data;
  }, [service, list, skipList]);
  const update = useCallback(async (ma, payload) => {
    const data = await service.update(ma, payload); setDetail(data); await syncList(); return data;
  }, [service, syncList]);
  const remove = useCallback(async (ma) => {
    const res = await service.remove(ma);
    if (!skipList) {
      if (list.items.length <= 1 && list.page > 1) list.goToPage(list.page - 1);
      else await list.refreshLoaded();
    }
    return res?.message;
  }, [service, list, skipList]);
  const addMedia = useCallback(async (ma, payload) => {
    const data = await service.addMedia(ma, payload); setDetail(data); await syncList(); return data;
  }, [service, syncList]);
  const removeMedia = useCallback(async (ma, kind, itemMa) => {
    const res = kind === 'anh' ? await service.removeAnh(ma, itemMa) : await service.removeVideo(ma, itemMa);
    setDetail(await service.get(ma)); await syncList(); return res?.message;
  }, [service, syncList]);
  const addGia = useCallback(async (ma, payload) => {
    const res = await service.addGia(ma, payload);
    setDetail(await service.get(ma)); await syncList(); return res;
  }, [service, syncList]);
  const addTon = useCallback(async (ma, payload) => {
    const res = await service.addTon(ma, payload); await syncList(); return res;
  }, [service, syncList]);
  const listTon = useCallback((ma, params) => service.listTon(ma, params), [service]);
  const updateKhungGio = useCallback(async (ma, kgIds) => {
    const data = await service.updateKhungGio(ma, kgIds); setDetail(data); await syncList(); return data;
  }, [service, syncList]);
  const updateSoVeToiDa = useCallback(async (ma, sovetoida) => {
    const data = await service.updateSoVeToiDa(ma, sovetoida); setDetail(data); await syncList(); return data;
  }, [service, syncList]);
  const submitForReview = useCallback(async (ma) => {
    const res = await service.submitForReview(ma); await syncList(); return res;
  }, [service, syncList]);

  return {
    ...list, options, optionsLoading, loadOptions, detail, loadDetail,
    create, update, remove, addMedia, removeMedia, addGia, addTon, listTon,
    submitForReview, updateKhungGio, updateSoVeToiDa,
  };
}
