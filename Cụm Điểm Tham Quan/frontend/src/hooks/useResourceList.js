import { useCallback, useEffect, useState } from 'react';
import { toApiError } from '../config/http';

/**
 * Nạp danh sách bất đồng bộ dùng chung cho các hook cấu hình.
 * `loader` phải là hàm ổn định (useCallback) để tránh vòng lặp nạp lại.
 */
export function useResourceList(loader) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(
    async (opts = {}) => {
      // silent: nạp lại sau khi ghi dữ liệu, không làm nhấp nháy bảng bằng skeleton.
      if (!opts.silent) setLoading(true);
      try {
        setItems((await loader()) || []);
        setError(null);
      } catch (err) {
        setError(toApiError(err));
      } finally {
        if (!opts.silent) setLoading(false);
      }
    },
    [loader]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, loading, error, reload };
}
