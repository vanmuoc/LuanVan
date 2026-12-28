import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const kdlProfileService = {
  getProfile: () => axiosClient.get('/kdl/ho-so').then(unwrap),
  updateProfile: (formData) =>
    axiosClient
      .put('/kdl/ho-so', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(unwrap),
  changePassword: (payload) => axiosClient.put('/kdl/doi-mat-khau', payload).then(unwrap),
  addMedia: (formData) =>
    axiosClient
      .post('/kdl/media', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(unwrap),
  setMainImage: (hsgtkdlMa) =>
    axiosClient.put(`/kdl/media/anh/${encodeURIComponent(hsgtkdlMa)}/dat-anh-chinh`).then(unwrap),
  removeImage: (hsgtkdlMa) =>
    axiosClient.delete(`/kdl/media/anh/${encodeURIComponent(hsgtkdlMa)}`).then(unwrap),
  removeVideo: (vgtkdlMa) =>
    axiosClient.delete(`/kdl/media/video/${encodeURIComponent(vgtkdlMa)}`).then(unwrap),
  listBankAccounts: () => axiosClient.get('/kdl/tai-khoan-nhan-tien').then(unwrap),
  createBankWebhookToken: () => axiosClient.post('/kdl/tai-khoan-nhan-tien/webhook-token').then(unwrap),
  createBankAccount: (payload) => axiosClient.post('/kdl/tai-khoan-nhan-tien', payload).then(unwrap),
  updateBankAccount: (nhgMa, soTaiKhoan, payload) =>
    axiosClient
      .put(`/kdl/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`, payload)
      .then(unwrap),
  deleteBankAccount: (nhgMa, soTaiKhoan) =>
    axiosClient
      .delete(`/kdl/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/${encodeURIComponent(soTaiKhoan)}`)
      .then(unwrap),
};
