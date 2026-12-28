import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const khVoucherService = {
  listPublic: (params) => axiosClient.get('/public/ma-giam-gia', params ? { params } : undefined).then(unwrap),
  listWallet: (params) => axiosClient.get('/kh/kho-ma', { params }).then(unwrap),
  save: (loai, voucherToken) =>
    axiosClient.post('/kh/kho-ma/luu', { loai, voucher_token: voucherToken }).then(unwrap),
  unsave: (loai, voucherToken) =>
    axiosClient.delete('/kh/kho-ma/luu', { data: { loai, voucher_token: voucherToken } }).then(unwrap),
};
