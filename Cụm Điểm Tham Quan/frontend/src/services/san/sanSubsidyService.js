import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;

/** [SAN-15] Trả trợ giá giảm giá Sàn (PTTG) cho KDL qua SePay & theo dõi lịch sử. */
export const sanSubsidyService = {
  overview: (params) => axiosClient.get('/san/tro-gia-kdl', { params }).then(unwrap),
  createSubsidyTicket: (payload) => axiosClient.post('/san/tro-gia-kdl', payload).then(unwrap),
  cancelSubsidyTicket: (ma) => axiosClient.delete(`/san/tro-gia-kdl/${enc(ma)}`).then(unwrap),
  simulateSubsidyTicket: (ma) => axiosClient.post(`/san/tro-gia-kdl/${enc(ma)}/gia-lap-sepay`).then(unwrap),
};
