import { useCallback, useEffect, useState } from 'react';
import { inboxService } from '../services/common/inboxService';
import { useInfiniteList } from './useInfiniteList';

// Đồng bộ badge chuông ngay khi đọc thư (layout và trang hộp thư là 2 cây component tách biệt).
const INBOX_EVENT = 'inbox:unread-changed';
const notifyInboxChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(INBOX_EVENT));
};

/** [KH-17] / [KDL-16] / [SAN-12] Danh sách hộp thư + đánh dấu đã đọc (cuộn tới đâu tải tới đó). */
export function useInbox(role) {
  const [status, setStatusState] = useState('');
  const loader = useCallback(({ page, pageSize }) => inboxService.list(role, {
    page, pageSize, ...(status ? { trang_thai: status } : {}),
  }), [role, status]);
  const list = useInfiniteList(loader);
  const { updateItems } = list;

  const setStatus = useCallback((next) => { setStatusState(next); }, []);

  const markRead = useCallback(async (token) => {
    await inboxService.markRead(role, token);
    notifyInboxChanged();
    updateItems((items) => items.map((item) => (item.token === token ? { ...item, da_xem: true } : item)));
  }, [role, updateItems]);

  const markAll = useCallback(async () => {
    const res = await inboxService.markAll(role);
    notifyInboxChanged();
    updateItems((items) => items.map((item) => (item.da_xem ? item : { ...item, da_xem: true })));
    return res;
  }, [role, updateItems]);

  return { status, setStatus, ...list, markRead, markAll };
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
