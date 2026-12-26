import { useCallback, useEffect, useState } from 'react';
import { sanInvoiceMonitorService } from '../services/san/sanInvoiceMonitorService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 0 };
const EMPTY_INVOICE = { trangthai: '', kdl_token: '', tu_ngay: '', den_ngay: '', phi_san: '', tro_gia: '', q: '' };
const EMPTY_SEPAY = { loai: '', khop: '', tu_ngay: '', den_ngay: '', q: '' };

/** Giám sát hóa đơn toàn sàn + nhật ký tiền vào SePay cho Admin Sàn. */
export function useSanInvoiceMonitor() {
  const [tab, setTab] = useState('hoa-don');
  const [invFilter, setInvFilter] = useState(EMPTY_INVOICE);
  const [sepFilter, setSepFilter] = useState(EMPTY_SEPAY);
  const [invPage, setInvPage] = useState(1);
  const [sepPage, setSepPage] = useState(1);
  const [invoices, setInvoices] = useState([]);
  const [sepay, setSepay] = useState([]);
  const [invMeta, setInvMeta] = useState(EMPTY_META);
  const [sepMeta, setSepMeta] = useState(EMPTY_META);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'hoa-don') {
        const data = await sanInvoiceMonitorService.listInvoices({ ...invFilter, page: invPage, pageSize: 10 });
        setInvoices(data?.items || []);
        setInvMeta(data?.meta || EMPTY_META);
      } else {
        const data = await sanInvoiceMonitorService.listSepay({ ...sepFilter, page: sepPage, pageSize: 15 });
        setSepay(data?.items || []);
        setSepMeta(data?.meta || EMPTY_META);
      }
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [tab, invFilter, sepFilter, invPage, sepPage]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    sanInvoiceMonitorService.options().then((rows) => setOptions(Array.isArray(rows) ? rows : [])).catch(() => {});
  }, []);

  const updateInvoice = useCallback((patch) => {
    setInvFilter((prev) => ({ ...prev, ...patch }));
    setInvPage(1);
  }, []);

  const updateSepay = useCallback((patch) => {
    setSepFilter((prev) => ({ ...prev, ...patch }));
    setSepPage(1);
  }, []);

  const openDetail = useCallback(async (hdToken) => {
    setDetailLoading(true);
    try {
      setDetail(await sanInvoiceMonitorService.detail(hdToken));
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = useCallback(() => setDetail(null), []);

  return {
    tab, setTab, invFilter, sepFilter, invPage, sepPage, setInvPage, setSepPage,
    invoices, sepay, invMeta, sepMeta, options, loading, error, detail, detailLoading,
    reload: load, updateInvoice, updateSepay, openDetail, closeDetail,
  };
}
