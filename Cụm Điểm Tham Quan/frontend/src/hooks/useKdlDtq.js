import { useCallback, useState } from 'react';
import { useResourceList } from './useResourceList';
import { kdlDtqService } from '../services/kdl/kdlDtqService';
import { kdlConfigService } from '../services/kdl/kdlConfigService';
import { danhMucChungService } from '../services/common/danhMucChungService';

/** Danh sách + CRUD + media/giá/tồn ngày cho Điểm tham quan của KDL đang đăng nhập. */
export function useKdlDtq() {
  const loader = useCallback(() => kdlDtqService.list(), []);
  const { items, loading, error, reload } = useResourceList(loader);
  const [options, setOptions] = useState(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [danhMuc, kdv, khungGio, loai, nganh, dtv] = await Promise.all([
        kdlConfigService.listCatalog('danh-muc-dtq'),
        kdlConfigService.listCatalog('khu-dich-vu'),
        kdlConfigService.listKhungGio(),
        danhMucChungService.getLoaiDiemThamQuan(),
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
    const data = await kdlDtqService.get(ma);
    setDetail(data);
    return data;
  }, []);
  const create = useCallback(async (payload) => {
    const data = await kdlDtqService.create(payload);
    await reload({ silent: true });
    return data;
  }, [reload]);

  const update = useCallback(async (ma, payload) => {
    const data = await kdlDtqService.update(ma, payload);
    setDetail(data);
    await reload({ silent: true });
    return data;
  }, [reload]);

  const remove = useCallback(async (ma) => {
    const res = await kdlDtqService.remove(ma);
    await reload({ silent: true });
    return res?.message;
  }, [reload]);

  const addMedia = useCallback(async (ma, payload) => {
    const data = await kdlDtqService.addMedia(ma, payload);
    setDetail(data);
    await reload({ silent: true });
    return data;
  }, [reload]);

  const removeMedia = useCallback(async (ma, kind, itemMa) => {
    const res =
      kind === 'anh'
        ? await kdlDtqService.removeAnh(ma, itemMa)
        : await kdlDtqService.removeVideo(ma, itemMa);
    setDetail(await kdlDtqService.get(ma));
    await reload({ silent: true });
    return res?.message;
  }, [reload]);

  const addGia = useCallback(async (ma, payload) => {
    const res = await kdlDtqService.addGia(ma, payload);
    setDetail(await kdlDtqService.get(ma));
    await reload({ silent: true });
    return res;
  }, [reload]);

  const addTon = useCallback(async (ma, payload) => {
    const res = await kdlDtqService.addTon(ma, payload);
    await reload({ silent: true });
    return res;
  }, [reload]);

  const listTon = useCallback((ma, params) => kdlDtqService.listTon(ma, params), []);

  const submitForReview = useCallback(async (ma) => {
    const res = await kdlDtqService.submitForReview(ma);
    await reload({ silent: true });
    return res;
  }, [reload]);

  return {
    items, loading, error, reload,
    options, optionsLoading, loadOptions,
    detail, loadDetail,
    create, update, remove, addMedia, removeMedia, addGia, addTon, listTon, submitForReview,
  };
}
