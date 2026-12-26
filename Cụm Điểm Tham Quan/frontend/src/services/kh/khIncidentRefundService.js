import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;

/** [KH-15] Dịch vụ báo cáo sự cố và xác nhận/khiếu nại hoàn tiền của Khách hàng. */
export const khIncidentRefundService = {
  listIncidents: (params) => axiosClient.get('/kh/su-co', { params }).then(unwrap),
  reportIncident: (payload) => axiosClient.post('/kh/su-co', toFormDataIfNeeded(payload)).then(unwrap),
  confirmRefund: (htToken) => axiosClient.post(`/kh/hoan-tien/${enc(htToken)}/xac-nhan`).then(unwrap),
  disputeRefund: (htToken, lyDo) =>
    axiosClient.post(`/kh/hoan-tien/${enc(htToken)}/khieu-nai`, { ly_do: lyDo }).then(unwrap),
};
