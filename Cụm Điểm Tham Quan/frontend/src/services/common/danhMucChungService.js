import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const danhMucChungService = {
  getBootstrap: () => axiosClient.get('/public/danh-muc/bootstrap').then(unwrap),
  getTinh: () => axiosClient.get('/public/danh-muc/tinh').then(unwrap),
  getXa: (th_ma) => axiosClient.get('/public/danh-muc/xa', { params: { th_ma } }).then(unwrap),
  getNganHang: () => axiosClient.get('/public/danh-muc/ngan-hang').then(unwrap),
  getDoiTuongVe: () => axiosClient.get('/public/danh-muc/doi-tuong-ve').then(unwrap),
  getPhuongThucThanhToan: () =>
    axiosClient.get('/public/danh-muc/phuong-thuc-thanh-toan').then(unwrap),
};
