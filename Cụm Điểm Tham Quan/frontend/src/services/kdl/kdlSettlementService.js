import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;

/** [KDL-19] Quyết toán phí sàn (PTTPS) & theo dõi nhận trợ giá (PTTG) qua SePay. */
export const kdlSettlementService = {
  overview: (params) => axiosClient.get('/kdl/tat-toan-phi-san', { params }).then(unwrap),
  createFeeTicket: (payload) => axiosClient.post('/kdl/tat-toan-phi-san', payload).then(unwrap),
  cancelFeeTicket: (ma) => axiosClient.delete(`/kdl/tat-toan-phi-san/${enc(ma)}`).then(unwrap),
  simulateFeeTicket: (ma) => axiosClient.post(`/kdl/tat-toan-phi-san/${enc(ma)}/gia-lap-sepay`).then(unwrap),
};
