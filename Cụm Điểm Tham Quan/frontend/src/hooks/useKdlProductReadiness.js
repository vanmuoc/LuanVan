import { useCallback, useState } from 'react';
import { kdlReadinessService } from '../services/kdl/kdlReadinessService';
import { toApiError } from '../config/http';

/** Gọi preflight điều kiện sản phẩm; mỗi lần gọi đều lấy dữ liệu mới (không cache). */
export function useKdlProductReadiness() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const check = useCallback(async ({ loai, ma = null } = {}) => {
    setLoading(true);
    setError('');
    try {
      const res = await kdlReadinessService.get({ loai, ma });
      setData(res);
      return res;
    } catch (err) {
      setError(toApiError(err).message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError('');
  }, []);

  return { data, loading, error, check, reset };
}
