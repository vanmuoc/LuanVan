import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const khProfileService = {
  getProfile: () => axiosClient.get('/kh/ho-so').then(unwrap),
  updateProfile: (payload) => axiosClient.put('/kh/ho-so', payload).then(unwrap),
  changePassword: (payload) => axiosClient.put('/kh/doi-mat-khau', payload).then(unwrap),
  listBankAccounts: () => axiosClient.get('/kh/tai-khoan-nhan-tien').then(unwrap),
  createBankAccount: (payload) => axiosClient.post('/kh/tai-khoan-nhan-tien', payload).then(unwrap),
  updateBankAccount: (nhgMa, soTaiKhoan, payload) =>
    axiosClient
      .put(`/kh/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`, payload)
      .then(unwrap),
  deleteBankAccount: (nhgMa, soTaiKhoan) =>
    axiosClient
      .delete(`/kh/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`)
      .then(unwrap),
};
