import { useCallback, useEffect, useState } from 'react';
import { khSocialService } from '../services/kh/khSocialService';
import { useAuth } from '../contexts/AuthContext';

/** Trạng thái Thích/Theo dõi của một DV/DTQ/KDL theo slug (null nghĩa là chưa đăng nhập KH). */
export function useKhInteraction(type, slug, initialCount = 0) {
  const { khSession } = useAuth();
  const token = khSession?.token || null;
  const [active, setActive] = useState(false);
  const [count, setCount] = useState(Number(initialCount) || 0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCount(Number(initialCount) || 0);
  }, [initialCount]);

  useEffect(() => {
    if (!token || !slug) {
      setActive(false);
      return undefined;
    }
    let cancelled = false;
    khSocialService
      .getStatus(type, slug)
      .then((data) => {
        if (cancelled) return;
        setActive(Boolean(data?.active));
        setCount(Number(data?.count ?? 0));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [type, slug, token]);

  const toggle = useCallback(async () => {
    if (!token) return { needsLogin: true };
    setBusy(true);
    try {
      const data = active
        ? await khSocialService.remove(type, slug)
        : await khSocialService.add(type, slug);
      setActive(Boolean(data?.active));
      setCount(Number(data?.count ?? 0));
      return data;
    } finally {
      setBusy(false);
    }
  }, [active, slug, token, type]);

  return { active, count, busy, toggle };
}
