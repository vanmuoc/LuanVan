import { useCallback, useEffect, useState } from 'react';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { toApiError } from '../config/http';

/** Dữ liệu Trang chủ công khai: KDL nổi bật, Dịch vụ & Điểm tham quan phổ biến. */
export function usePublicHome() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await publicCatalogService.getHome());
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}

/** Danh mục bộ lọc dùng chung cho các trang Khám phá (nạp 1 lần). */
export function useExploreOptions() {
  const [options, setOptions] = useState({ tinh: [], nganh: [], loai_dich_vu: [], loai_diem_tham_quan: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [tinh, nganh, loaiDv, loaiDtq] = await Promise.all([
          danhMucChungService.getTinh(),
          danhMucChungService.getNganhDichVu(),
          danhMucChungService.getLoaiDichVu(),
          danhMucChungService.getLoaiDiemThamQuan(),
        ]);
        if (alive) setOptions({ tinh, nganh, loai_dich_vu: loaiDv, loai_diem_tham_quan: loaiDtq });
      } catch {
        if (alive) setOptions((prev) => prev);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { options, loading };
}

/** Nạp danh sách Xã/Phường khi đổi Tỉnh/Thành. */
export function useXaOptions(thMa) {
  const [xa, setXa] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!thMa) {
      setXa([]);
      return undefined;
    }
    setLoading(true);
    danhMucChungService
      .getXa(thMa)
      .then((rows) => {
        if (alive) setXa(rows);
      })
      .catch(() => {
        if (alive) setXa([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [thMa]);

  return { xa, loading };
}
