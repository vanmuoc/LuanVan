import { useCallback, useEffect, useState } from 'react';
import { kdlConfigService } from '../services/kdl/kdlConfigService';
import { kdlDichVuService } from '../services/kdl/kdlDichVuService';
import { kdlDtqService } from '../services/kdl/kdlDtqService';
import { useResourceList } from './useResourceList';

/** CRUD cho khu dịch vụ & 2 danh mục nội bộ của KDL (kind: khu-dich-vu | danh-muc-dich-vu | danh-muc-dtq). */
export function useKdlCatalog(kind) {
  const loader = useCallback(() => kdlConfigService.listCatalog(kind), [kind]);
  const { items, loading, error, reload } = useResourceList(loader);

  const create = useCallback(async (payload) => {
    await kdlConfigService.createCatalog(kind, payload);
    await reload({ silent: true });
  }, [kind, reload]);

  const update = useCallback(async (ma, payload) => {
    await kdlConfigService.updateCatalog(kind, ma, payload);
    await reload({ silent: true });
  }, [kind, reload]);

  const remove = useCallback(async (ma) => {
    const res = await kdlConfigService.deleteCatalog(kind, ma);
    await reload({ silent: true });
    return res?.message;
  }, [kind, reload]);

  return { items, loading, error, reload, create, update, remove };
}

/** Khung giờ phục vụ riêng theo sản phẩm + danh sách Dịch vụ & Điểm tham quan của KDL để lọc/tạo mới. */
export function useKdlKhungGio() {
  const loader = useCallback(() => kdlConfigService.listKhungGio(), []);
  const { items, loading, error, reload } = useResourceList(loader);
  const [dichVuList, setDichVuList] = useState([]);
  const [dtqList, setDtqList] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([kdlDichVuService.list(), kdlDtqService.list()])
      .then(([dv, dtq]) => {
        if (!active) return;
        setDichVuList(Array.isArray(dv) ? dv : dv?.items || []);
        setDtqList(Array.isArray(dtq) ? dtq : dtq?.items || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const create = useCallback(async (payload) => {
    await kdlConfigService.createKhungGio(payload);
    await reload({ silent: true });
  }, [reload]);

  const update = useCallback(async (ma, payload) => {
    await kdlConfigService.updateKhungGio(ma, payload);
    await reload({ silent: true });
  }, [reload]);

  const remove = useCallback(async (ma) => {
    const res = await kdlConfigService.deleteKhungGio(ma);
    await reload({ silent: true });
    return res?.message;
  }, [reload]);

  return { items, dichVuList, dtqList, loading, error, reload, create, update, remove };
}

/** Chính sách phí hủy: bản ghi mới nhất là hiện hành, các mốc cũ là lịch sử bất biến. */
export function useKdlPhiHuy() {
  const loader = useCallback(() => kdlConfigService.listPhiHuy(), []);
  const { items, loading, error, reload } = useResourceList(loader);

  const create = useCallback(async (payload) => {
    const created = await kdlConfigService.createPhiHuy(payload);
    await reload({ silent: true });
    return created;
  }, [reload]);

  return { items, current: items[0] || null, loading, error, reload, create };
}

/** Gửi đề xuất bổ sung danh mục gốc tới Admin Sàn. */
export function useKdlDeXuat() {
  const [submitting, setSubmitting] = useState(false);
  const submit = useCallback(async (payload) => {
    setSubmitting(true);
    try { return await kdlConfigService.deXuatDanhMuc(payload); }
    finally { setSubmitting(false); }
  }, []);
  return { submitting, submit };
}
