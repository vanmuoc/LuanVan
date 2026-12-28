import { useCallback, useEffect, useRef, useState } from 'react';

export function useSepayWebhookPreview(issueToken, autoLoad = false) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busyRef = useRef(false);
  const previewRef = useRef(null);
  const issueRef = useRef(issueToken);
  issueRef.current = issueToken;

  const load = useCallback(async (force = false) => {
    if (busyRef.current) return;
    if (!force && previewRef.current) return;
    busyRef.current = true;
    setLoading(true);
    setError('');
    try {
      const res = await issueRef.current();
      previewRef.current = res || null;
      setPreview(res || null);
    } catch {
      previewRef.current = null;
      setPreview(null);
      setError('Không thể tạo đường link Webhook. Vui lòng thử lại.');
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoLoad) load();
  }, [autoLoad, load]);

  const ensure = useCallback(() => load(false), [load]);
  const retry = useCallback(() => load(true), [load]);
  const reset = useCallback(() => {
    previewRef.current = null;
    setPreview(null);
    setError('');
  }, []);

  return { preview, loading, error, ensure, retry, reset };
}
