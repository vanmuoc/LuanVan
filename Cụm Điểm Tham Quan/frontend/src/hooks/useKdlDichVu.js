import { kdlDichVuService } from '../services/kdl/kdlDichVuService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { useKdlProductCrud } from './useKdlProductCrud';

/** Danh sách cuộn-tải + CRUD + media/giá/khung giờ/số vé tối đa/tồn ngày cho Dịch vụ của KDL. */
export function useKdlDichVu({ skipList = false } = {}) {
  return useKdlProductCrud({
    service: kdlDichVuService,
    catalogKey: 'danh-muc-dich-vu',
    getLoai: danhMucChungService.getLoaiDichVu,
    skipList,
  });
}
