import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

const enc = encodeURIComponent;
const BASE = '/public/chi-tiet';
const EXPLORE = '/public/kham-pha';

/**
 * Chi tiết công khai KDL / Dịch vụ / Điểm tham quan theo slug đã mã hóa.
 * Khi mở kèm `?preview=san|kdl`, axiosClient tự gắn token để xem trước bản chưa duyệt.
 */
export const publicCatalogService = {
  getKhuDuLich: (slug) => axiosClient.get(`${BASE}/khu-du-lich/${enc(slug)}`).then(unwrap),
  getDichVu: (slug) => axiosClient.get(`${BASE}/dich-vu/${enc(slug)}`).then(unwrap),
  getDiemThamQuan: (slug) => axiosClient.get(`${BASE}/diem-tham-quan/${enc(slug)}`).then(unwrap),

  // Khám phá toàn sàn (chỉ trả DV/DTQ đã DA_DUYET)
  getHome: () => axiosClient.get(`${EXPLORE}/trang-chu`).then(unwrap),
  listKhuDuLich: (params) => axiosClient.get(`${EXPLORE}/khu-du-lich`, { params }).then(unwrapPage),
  listDichVu: (params) => axiosClient.get(`${EXPLORE}/dich-vu`, { params }).then(unwrapPage),
  listDiemThamQuan: (params) => axiosClient.get(`${EXPLORE}/diem-tham-quan`, { params }).then(unwrapPage),
  getKdlSanPham: (slug, params) =>
    axiosClient.get(`${EXPLORE}/khu-du-lich/${enc(slug)}/san-pham`, { params }).then(unwrap),
};
