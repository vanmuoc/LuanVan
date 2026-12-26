import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;

/** [SAN-10..11] Dịch vụ thẩm định sự cố, hoàn tiền thay KDL, phân xử & tra cứu tài khoản. */
export const sanIncidentService = {
  listIncidents: (params) => axiosClient.get('/san/su-co', { params }).then(unwrap),
  incidentDetail: (token) => axiosClient.get(`/san/su-co/${enc(token)}`).then(unwrap),
  decideIncident: (token, payload) => axiosClient.post(`/san/su-co/${enc(token)}/phan-xu`, payload).then(unwrap),
  listRefunds: (params) => axiosClient.get('/san/hoan-tien', { params }).then(unwrap),
  saveProof: (htToken, payload) =>
    axiosClient.post(`/san/hoan-tien/${enc(htToken)}/minh-chung`, toFormDataIfNeeded(payload)).then(unwrap),
  resolveDispute: (htToken, payload) => axiosClient.post(`/san/hoan-tien/${enc(htToken)}/phan-xu`, payload).then(unwrap),
  lookupAccounts: (params) => axiosClient.get('/san/tai-khoan', { params }).then(unwrap),
};
