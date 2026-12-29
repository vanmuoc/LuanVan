import { useCallback, useState } from 'react';
import { useInfiniteList } from './useInfiniteList';
import { kdlDichVuService } from '../services/kdl/kdlDichVuService';
import { kdlConfigService } from '../services/kdl/kdlConfigService';
import { danhMucChungService } from '../services/common/danhMucChungService';

/** Danh sách cuộn-tải + CRUD + media/giá/tồn ngày cho Dịch vụ của KDL đang đăng nhập. */
export function useKdlDichVu({ skipList = false } = {}) {
  const loader = useCallback(
    ({ page, pageSize }) => (
      skipList
        ? Promise.resolve({ items: [], meta: { page: 1, pageSize, total: 0, totalPages: 0 } })
        : kdlDichVuService.list({ page, pageSize })
    ),
    [skipList]
  );
  const list = useInfiniteList(loader);
  const [options, setOptions] = useState(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [detail, setDetail] = useState(null);

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [danhMuc, kdv, khungGio, loai, nganh, dtv] = await Promise.all([
        kdlConfigService.listCatalog('danh-muc-dich-vu'),
        kdlConfigService.listCatalog('khu-dich-vu'),
        kdlConfigService.listKhungGio(),
        danhMucChungService.getLoaiDichVu(),
        danhMucChungService.getNganhDichVu(),
        danhMucChungService.getDoiTuongVe(),
      ]);
      setOptions({
        danh_muc: danhMuc || [],
        kdv: (kdv || []).filter((x) => x.kdv_trangthai !== false),
        khung_gio: (khungGio || []).filter((x) => x.kgpvkdl_trangthai !== false),
        loai: loai || [],
        nganh: (nganh || []).filter((x) => !x.so_con),
        dtv: dtv || [],
      });
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (ma) => {
    const data = await kdlDichVuService.get(ma);
    setDetail(data);
    return data;
  }, []);

  const create = useCallback(async (payload) => {
    const data = await kdlDichVuService.create(payload);
    if (!skipList) list.reload();
    return data;
  }, [list, skipList]);

  const update = useCallback(async (ma, payload) => {
    const data = await kdlDichVuService.update(ma, payload);
    setDetail(data);
    if (!skipList) await list.refreshLoaded();
    return data;
  }, [list, skipList]);

  const remove = useCallback(async (ma) => {
    const res = await kdlDichVuService.remove(ma);
    if (!skipList) {
      if (list.items.length <= 1 && list.page > 1) list.goToPage(list.page - 1);
      else await list.refreshLoaded();
    }
    return res?.message;
  }, [list, skipList]);

  const addMedia = useCallback(async (ma, payload) => {
    const data = await kdlDichVuService.addMedia(ma, payload);
    setDetail(data);
    if (!skipList) await list.refreshLoaded();
    return data;
  }, [list, skipList]);

  const removeMedia = useCallback(async (ma, kind, itemMa) => {
    const res = kind === 'anh'
      ? await kdlDichVuService.removeAnh(ma, itemMa)
      : await kdlDichVuService.removeVideo(ma, itemMa);
    setDetail(await kdlDichVuService.get(ma));
    if (!skipList) await list.refreshLoaded();
    return res?.message;
  }, [list, skipList]);

  const addGia = useCallback(async (ma, payload) => {
    const res = await kdlDichVuService.addGia(ma, payload);
    setDetail(await kdlDichVuService.get(ma));
    if (!skipList) await list.refreshLoaded();
    return res;
  }, [list, skipList]);

  const addTon = useCallback(async (ma, payload) => {
    const res = await kdlDichVuService.addTon(ma, payload);
    if (!skipList) await list.refreshLoaded();
    return res;
  }, [list, skipList]);

  const listTon = useCallback((ma, params) => kdlDichVuService.listTon(ma, params), []);

  const submitForReview = useCallback(async (ma) => {
    const res = await kdlDichVuService.submitForReview(ma);
    if (!skipList) await list.refreshLoaded();
    return res;
  }, [list, skipList]);

  return {
    ...list,
    options, optionsLoading, loadOptions, detail, loadDetail,
    create, update, remove, addMedia, removeMedia, addGia, addTon, listTon, submitForReview,
  };
}
