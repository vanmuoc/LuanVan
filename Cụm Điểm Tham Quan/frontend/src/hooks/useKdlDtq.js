import { kdlDtqService } from '../services/kdl/kdlDtqService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { useKdlProductCrud } from './useKdlProductCrud';

/** Danh sách cuộn-tải + CRUD + media/giá/khung giờ/số vé tối đa/tồn ngày cho Điểm tham quan của KDL. */
export function useKdlDtq({ skipList = false } = {}) {
  return useKdlProductCrud({
    service: kdlDtqService,
    catalogKey: 'danh-muc-dtq',
    getLoai: danhMucChungService.getLoaiDiemThamQuan,
    skipList,
  });
}
