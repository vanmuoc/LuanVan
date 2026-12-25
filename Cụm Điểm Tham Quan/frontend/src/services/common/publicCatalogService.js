import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

const enc = encodeURIComponent;
const BASE = '/public/chi-tiet';

/**
 * Chi tiết công khai KDL / Dịch vụ / Điểm tham quan theo slug đã mã hóa.
 * Khi mở kèm `?preview=san|kdl`, axiosClient tự gắn token để xem trước bản chưa duyệt.
 */
export const publicCatalogService = {
  getKhuDuLich: (slug) => axiosClient.get(`${BASE}/khu-du-lich/${enc(slug)}`).then(unwrap),
  getDichVu: (slug) => axiosClient.get(`${BASE}/dich-vu/${enc(slug)}`).then(unwrap),
  getDiemThamQuan: (slug) => axiosClient.get(`${BASE}/diem-tham-quan/${enc(slug)}`).then(unwrap),
};
