import { useCallback, useEffect, useRef, useState } from 'react';
import { inboxService } from '../services/common/inboxService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 1 };
// Đồng bộ badge chuông ngay khi đọc thư (layout và trang hộp thư là 2 cây component tách biệt).
const INBOX_EVENT = 'inbox:unread-changed';
const notifyInboxChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(INBOX_EVENT));
};

/** [KH-17] / [KDL-16] / [SAN-12] Danh sách hộp thư + đánh dấu đã đọc của chính vai trò. */
export function useInbox(role) {
  const [status, setStatusState] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const params = { page, pageSize: 20 };
      if (status) params.trang_thai = status;
      const res = await inboxService.list(role, params);
      if (seqRef.current !== seq) return;
      setItems(res?.data || []);
      setMeta(res?.meta || EMPTY_META);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [role, status, page]);

  useEffect(() => { load(); }, [load]);

  const setStatus = useCallback((next) => { setStatusState(next); setPage(1); }, []);
  const markRead = useCallback(async (token) => {
    await inboxService.markRead(role, token);
    notifyInboxChanged();
    await load();
  }, [role, load]);
  const markAll = useCallback(async () => {
    const res = await inboxService.markAll(role);
    notifyInboxChanged();
    await load();
    return res;
  }, [role, load]);

  return { status, setStatus, page, setPage, items, meta, loading, error, reload: load, markRead, markAll };
}

/** Đếm số thông báo chưa đọc cho badge chuông trên header. */
export function useInboxUnread(role, { enabled = true, pollMs = 60000 } = {}) {
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (!enabled) { setCount(0); return; }
    try {
      const res = await inboxService.unread(role);
      setCount(Number(res?.so_chua_doc || 0));
    } catch {
      // Badge không được làm hỏng layout khi mất mạng.
    }
  }, [role, enabled]);

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener(INBOX_EVENT, onChange);
    const id = enabled && pollMs ? setInterval(load, pollMs) : null;
    return () => {
      window.removeEventListener(INBOX_EVENT, onChange);
      if (id) clearInterval(id);
    };
  }, [load, enabled, pollMs]);

  return count;
}
