import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const BASE = '/san/hoa-don';

const clean = (query = {}) =>
  Object.fromEntries(Object.entries(query).filter(([, value]) => String(value ?? '').trim() !== ''));

/** Hóa đơn toàn sàn + nhật ký giao dịch SePay (BE trả { items, meta }). */
export const sanInvoiceMonitorService = {
  options: () => axiosClient.get(`${BASE}/bo-loc`).then(unwrap),
  detail: (hdToken) => axiosClient.get(`${BASE}/${encodeURIComponent(hdToken)}`).then(unwrap),
  listInvoices: (query) => axiosClient.get(BASE, { params: clean(query) }).then(unwrap),
  listSepay: (query) => axiosClient.get(`${BASE}/sepay`, { params: clean(query) }).then(unwrap),
};
