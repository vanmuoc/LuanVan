import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const sanConfigService = {
  getConfig: () => axiosClient.get('/san/cau-hinh').then(unwrap),
  updateConfig: (payload) => axiosClient.put('/san/cau-hinh', payload).then(unwrap),
  changePassword: (payload) => axiosClient.put('/san/doi-mat-khau', payload).then(unwrap),
  listBankAccounts: () => axiosClient.get('/san/tai-khoan-nhan-tien').then(unwrap),
  createBankWebhookToken: () => axiosClient.post('/san/tai-khoan-nhan-tien/webhook-token').then(unwrap),
  createBankAccount: (payload) => axiosClient.post('/san/tai-khoan-nhan-tien', payload).then(unwrap),
  updateBankAccount: (nhgMa, soTaiKhoan, payload) =>
    axiosClient
      .put(`/san/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`, payload)
      .then(unwrap),
  deleteBankAccount: (nhgMa, soTaiKhoan) =>
    axiosClient
      .delete(`/san/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`)
      .then(unwrap),
};
