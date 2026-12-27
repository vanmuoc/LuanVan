import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';
import { toFormDataIfNeeded } from '../../utils/mediaUpload';

const enc = encodeURIComponent;
const base = (role) => `/${role}/thong-bao`;

/** Hộp thư thông báo dùng chung cho KH ([KH-17]) / KDL ([KDL-16]) / Sàn ([SAN-12]). */
export const inboxService = {
  list: (role, params) => axiosClient.get(base(role), { params }).then(unwrapPage),
  unread: (role) => axiosClient.get(`${base(role)}/chua-doc`).then(unwrap),
  markRead: (role, token) => axiosClient.post(`${base(role)}/${enc(token)}/daxem`).then(unwrap),
  markAll: (role) => axiosClient.post(`${base(role)}/daxem-tat-ca`).then(unwrap),

  // KDL: gửi thông báo cho nhóm khách theo dõi ([KDL-17])
  kdlAudience: (params) =>
    axiosClient.get('/kdl/thong-bao-khach/nguoi-nhan', { params }).then(unwrap),
  kdlBroadcast: (payload) =>
    axiosClient.post('/kdl/thong-bao-khach', toFormDataIfNeeded(payload)).then(unwrap),

  // Sàn: chọn người nhận + gửi thông báo/cảnh báo ([SAN-13])
  sanRecipients: (params) =>
    axiosClient.get('/san/gui-thong-bao/nguoi-nhan', { params }).then(unwrap),
  sanBroadcast: (payload) =>
    axiosClient.post('/san/gui-thong-bao', toFormDataIfNeeded(payload)).then(unwrap),
};
