import { useCallback, useEffect, useState } from 'react';
import { sanInvoiceMonitorService } from '../services/san/sanInvoiceMonitorService';
import { useInfiniteList } from './useInfiniteList';
import { toApiError } from '../config/http';

const EMPTY_INVOICE = { trangthai: '', kdl_token: '', tu_ngay: '', den_ngay: '', phi_san: '', tro_gia: '', q: '' };
const EMPTY_SEPAY = { loai: '', khop: '', tu_ngay: '', den_ngay: '', q: '' };

/** Giám sát hóa đơn toàn sàn + nhật ký tiền vào SePay cho Admin Sàn (cuộn-tải + nhảy trang). */
export function useSanInvoiceMonitor() {
  const [tab, setTab] = useState('hoa-don');
  const [invFilter, setInvFilter] = useState(EMPTY_INVOICE);
  const [sepFilter, setSepFilter] = useState(EMPTY_SEPAY);
  const [options, setOptions] = useState([]);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const loader = useCallback(
    ({ page, pageSize }) => (
      tab === 'hoa-don'
        ? sanInvoiceMonitorService.listInvoices({ ...invFilter, page, pageSize })
        : sanInvoiceMonitorService.listSepay({ ...sepFilter, page, pageSize })
    ),
    [tab, invFilter, sepFilter]
  );
  const list = useInfiniteList(loader);

  useEffect(() => {
    sanInvoiceMonitorService.options().then((rows) => setOptions(Array.isArray(rows) ? rows : [])).catch(() => {});
  }, []);

  const updateInvoice = useCallback((patch) => setInvFilter((prev) => ({ ...prev, ...patch })), []);
  const updateSepay = useCallback((patch) => setSepFilter((prev) => ({ ...prev, ...patch })), []);

  const openDetail = useCallback(async (hdToken) => {
    setDetailLoading(true);
    try {
      setDetail(await sanInvoiceMonitorService.detail(hdToken));
      setDetailError(null);
    } catch (err) {
      setDetailError(toApiError(err));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = useCallback(() => { setDetail(null); setDetailError(null); }, []);

  return {
    ...list,
    tab, setTab, invFilter, sepFilter,
    invoices: tab === 'hoa-don' ? list.items : [],
    sepay: tab === 'sepay' ? list.items : [],
    options, detail, detailLoading, detailError,
    updateInvoice, updateSepay, openDetail, closeDetail,
  };
}
