import { useCallback, useEffect, useState } from 'react';
import { khItineraryService } from '../services/kh/khItineraryService';
import { useAuth } from '../contexts/AuthContext';
import { toApiError } from '../config/http';

/**
 * Giỏ lịch trình đa KDL của KH: nạp danh sách lịch trình đang mở,
 * tạo/sửa/xóa lịch trình, thêm/sửa/xóa chi tiết và nhân bản lịch trình cũ.
 */
export function useKhItinerary({ enabled = true } = {}) {
  const { khSession } = useAuth();
  const token = khSession?.token || null;
  const [itineraries, setItineraries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(
    async (opts = {}) => {
      if (!enabled || !token) {
        setItineraries([]);
        setLoading(false);
        return;
      }
      if (!opts.silent) setLoading(true);
      try {
        const data = await khItineraryService.list();
        setItineraries(Array.isArray(data) ? data : []);
        setError(null);
      } catch (err) {
        setError(toApiError(err));
      } finally {
        if (!opts.silent) setLoading(false);
      }
    },
    [enabled, token]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const run = useCallback(
    async (task) => {
      setBusy(true);
      try {
        const res = await task();
        await reload({ silent: true });
        return res;
      } finally {
        setBusy(false);
      }
    },
    [reload]
  );

  const create = useCallback(
    (payload) => run(() => khItineraryService.create(payload)),
    [run]
  );
  const rename = useCallback(
    (ltToken, payload) => run(() => khItineraryService.update(ltToken, payload)),
    [run]
  );
  const remove = useCallback(
    (ltToken) => run(() => khItineraryService.remove(ltToken)),
    [run]
  );
  const addItem = useCallback(
    (ltToken, loai, productSlug, payload) =>
      run(() => khItineraryService.addItem(ltToken, loai, productSlug, payload)),
    [run]
  );
  const updateItem = useCallback(
    (ltToken, loai, itemToken, payload) =>
      run(() => khItineraryService.updateItem(ltToken, loai, itemToken, payload)),
    [run]
  );
  const removeItem = useCallback(
    (ltToken, loai, itemToken) => run(() => khItineraryService.removeItem(ltToken, loai, itemToken)),
    [run]
  );
  const clone = useCallback(
    (ltToken, payload) => run(() => khItineraryService.clone(ltToken, payload)),
    [run]
  );

  return {
    itineraries,
    loading,
    error,
    busy,
    needsLogin: !token,
    reload,
    create,
    rename,
    remove,
    addItem,
    updateItem,
    removeItem,
    clone,
  };
}
