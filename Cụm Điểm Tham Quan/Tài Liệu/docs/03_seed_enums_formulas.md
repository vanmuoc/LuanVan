# 03 — Dữ liệu tĩnh, Enum & Công thức tính

## 1. Dữ liệu tĩnh đã nêu trong schema
- **`trangthaiduyet`** *(cần chốt `ttduyet_ma` cố định)*:
  - `CHUA_GUI_DUYET` — "Chưa gửi duyệt" (KDL tạo nhưng chưa gửi)
  - `CHUA_DUYET` — "Chưa Duyệt" (đã gửi, chờ Admin sàn)
  - `DA_DUYET` — "Đã Duyệt" (được hiển thị/bán cho KH)
  - `DA_TU_CHOI` — "Đã Từ Chối" (Admin từ chối duyệt)
  - `DINH_CHI` — "Đình Chỉ" (đã duyệt nhưng vi phạm/khiếu nại/đánh giá thấp nhiều lần)
- **`doi_tuong_ve`**: Người lớn, Trẻ em, Sinh viên, Người cao tuổi, ... *(Admin sàn quản lý)*
- **`tinh` / `xa`**: Nạp sẵn dữ liệu hành chính Việt Nam, không có UI CRUD.
- **`santhuongmaidientudulich`**: Nạp sẵn 1 (hoặc nhóm) tài khoản Admin sàn.

## 2. Điều kiện khả dụng mã giảm giá (Runtime)
Áp dụng cho cả `magiamgiasan` và `magiamgiakhudulich`:
```sql
trangthai = TRUE
AND NOW() BETWEEN thoidiembatdau AND thoidiemketthuc
AND soluongconlai > 0
AND tong_tien_du_dieu_kien >= COALESCE(giatridontoithieu, 0) -- (với mã sàn)
```

## 3. Công thức tiền cơ bản trên hóa đơn
- `ctlt_*_thanhtien = ctlt_*_soluong * ctlt_*_dongia`
- `hdtkdl_tongtiendichvu = SUM(ctlt_dvkdl_thanhtien) + SUM(ctlt_dtq_thanhtien)` *(lọc theo từng `kdl_ma`)*
- `hdtkdl_tongtienchieckhau`: tính theo `phichieckhausan.pcks_phantram` có `pcks_thoidiem` gần nhất `<= thời điểm đặt` của từng ngành dịch vụ lá cuối.
- `hd_kdl_tongtiendichvu = SUM(hdtkdl_tongtiendichvu)`
- `hd_kdl_tongtienchieckhau = SUM(hdtkdl_tongtienchieckhau)`
- `hd_kdl_tongtienphuphi = SUM(hdtkdl_tongtienphuphi)`
- `hd_kdl_tongtiengiamkdl = SUM(hdtkdl_tongtiengiamkdl)`
- Phí hủy đơn: chọn **duy nhất 1** bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất trước lúc hủy.

## 4. `[TODO]` — Các điểm cần chủ dự án chốt trước khi code
1. **Công thức đánh giá trung bình**: `khudulich.kdl_danhgia`, `loaidichvukdl.ldvkql_danhgia`, `loaidiemthamquan.ldtq_danhgia` *(lấy trung bình cộng đơn giản hay có trọng số số lượt đánh giá?)*.
2. **Danh sách mã `trangthaidon`**: chốt đầy đủ mã + tên + trạng thái nào được phép **hủy**, **báo sự cố**, **đánh giá**.
3. **Phân bổ giảm giá sàn (`hdtkdl_tongtiengiamsan`)**: phân bổ theo tỷ lệ doanh thu từng KDL trong đơn hay giữ toàn bộ ở cấp hóa đơn tổng?
4. **Đơn vị `magiamgiakhudulich.mgg_kdl_tongthoigian`**: giờ hay ngày (hay số giây)?
5. **Ca phục vụ qua đêm trong `khunggiophucvu`**: cho phép (`22:00 → 02:00`) hay cấm (`CHECK ketthuc > batdau`)?
6. **Quy ước `khachhang.kh_gioitinh` (`BOOLEAN`)**: `TRUE` = Nam, `FALSE` = Nữ (hay ngược lại)?
7. **Quy trình xử lý sự cố & hoàn tiền**: KDL hay Admin sàn là người duyệt yêu cầu sự cố và thực hiện chuyển tiền hoàn?
8. **Định dạng `*_gps`**: `"lat,lng"` (vd: `"11.9404,108.4583"`) hay JSON/PostGIS?
9. **Thời điểm trừ tồn vé**: trừ ngay khi bấm đặt (chờ thanh toán có timeout tự hoàn vé) hay chỉ trừ sau khi thanh toán thành công?
