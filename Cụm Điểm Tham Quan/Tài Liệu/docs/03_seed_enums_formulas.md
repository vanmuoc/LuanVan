# 03 — Dữ liệu tĩnh, Enum & Công thức tính

## 1. Dữ liệu tĩnh đã nêu trong schema
- **`trangthaiduyet`** *(mã `ttduyet_ma` cố định)*:
  - `CHUA_GUI_DUYET` — "Chưa gửi duyệt" (KDL tạo nhưng chưa gửi)
  - `CHUA_DUYET` — "Chưa Duyệt" (đã gửi, chờ Admin sàn)
  - `DA_DUYET` — "Đã Duyệt" (được hiển thị/bán cho KH)
  - `DA_TU_CHOI` — "Đã Từ Chối" (Admin từ chối duyệt)
  - `DINH_CHI` — "Đình Chỉ" (đã duyệt nhưng vi phạm/khiếu nại/đánh giá thấp nhiều lần)
- **`trangthaidon`** *(4 mã `ttd_ma` cố định — dùng chung cho cả đơn tổng `chitiettrangthai_hdkdl` và đơn KDL `chitiettrangthai_hdkdl_theokdl`)*:
  - `CHO_THANH_TOAN` — "Chờ thanh toán": Khởi tạo khi KH bấm Đặt đơn (đã khóa & trừ tồn vé + voucher, hiện QR VietQR của Sàn, **chưa sinh vé** trong `ve_dv_kdl` / `ve_dtq_kdl`). Cho phép hủy miễn phí (`0đ`) hoặc tự hủy sau `24 giờ` quá hạn thanh toán.
  - `DA_THANH_TOAN` — "Đã thanh toán": Kích hoạt khi Admin sàn xác nhận nhận tiền VietQR → đồng bộ xuống mọi KDL con và **tự động sinh `ctlt_*_soluong` vé** vào `ve_dv_kdl` / `ve_dtq_kdl`. Giữ nguyên `DA_THANH_TOAN` trong suốt lúc đang check-in từng vé. Mở quyền **Check-in vé** cho KDL (đúng ngày `DATE(thoidiemdukien)`), mở quyền **Báo sự cố** cho KH, và chỉ cho phép **Hủy toàn đơn** khi `0` vé nào được check-in, còn hạn `pphd_kdl_thoigiandoi` & trước `MIN(thoidiemdukien)`.
  - `HOAN_THANH` — "Đã hoàn thành": Cấp `hoadonkdltheokdl` tự kích hoạt ngay khi **100% vé thuộc KDL đó đã check-in** (hoặc tự động / KDL chốt quá giờ sau khi qua ca phục vụ cuối cùng của KDL đó trong đơn, vé bỏ dở giữ `NULL`). Cấp `hoadonkhudulich` tự kích hoạt khi **100% KDL con đều `HOAN_THANH`**. Mở quyền **Đánh giá** riêng cho từng KDL đã `HOAN_THANH` (chỉ trên DV/DTQ có `>= 1` vé đã check-in), vẫn cho phép **Báo sự cố**, và khi đơn tổng `HOAN_THANH` thì mở khóa cho KH **Đặt đơn mới**.
  - `DA_HUY` — "Đã hủy": Kích hoạt trên toàn đơn tổng và đồng bộ mọi KDL con khi hủy lúc `CHO_THANH_TOAN` hoặc đủ 3 điều kiện hủy lúc `DA_THANH_TOAN` (hoàn tồn vé, vô hiệu hóa vé đã sinh nếu có, mở khóa cho KH **Đặt đơn mới**).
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
- `ctlt_*_tongtienchieckhau`: tính theo `ctlt_*_thanhtien * phichieckhausan.pcks_phantram / 100` (lấy `pcks_thoidiem` gần nhất `<= thời điểm tính/đặt` của ngành dịch vụ lá cuối `ndv_ma`)
- `hdtkdl_tongtiendichvu = SUM(ctlt_dvkdl_thanhtien)` *(lọc theo từng `kdl_ma`)*
- `hdtkdl_tongtiendiemthamquan = SUM(ctlt_dtq_thanhtien)` *(lọc theo từng `kdl_ma`)*
- `hdtkdl_tongtienchieckhaudv = SUM(ctlt_dvkdl_tongtienchieckhau)` *(lọc theo từng `kdl_ma`)*
- `hdtkdl_tongtienchieckhaudtq = SUM(ctlt_dtq_tongtienchieckhau)` *(lọc theo từng `kdl_ma`)*
- `hd_kdl_tongtiendichvu = SUM(hdtkdl_tongtiendichvu)`
- `hd_kdl_tongtiendiemthamquan = SUM(hdtkdl_tongtiendiemthamquan)`
- `hd_kdl_tongtienchieckhaudv = SUM(hdtkdl_tongtienchieckhaudv)`
- `hd_kdl_tongtienchieckhaudtq = SUM(hdtkdl_tongtienchieckhaudtq)`
- `hd_kdl_tongtienphuphi = SUM(hdtkdl_tongtienphuphi)`
- `hd_kdl_tongtiengiamkdl = SUM(hdtkdl_tongtiengiamkdl)`
- Phí hủy đơn: chọn **duy nhất 1** bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất trước lúc hủy.

## 4. `[TODO]` — Các điểm cần chủ dự án chốt trước khi code
1. **Công thức đánh giá trung bình**: `khudulich.kdl_danhgia`, `loaidichvukdl.ldvkql_danhgia`, `loaidiemthamquan.ldtq_danhgia` *(lấy trung bình cộng đơn giản hay có trọng số số lượt đánh giá?)*.
2. **Phân bổ giảm giá sàn (`hdtkdl_tongtiengiamsan`)**: phân bổ theo tỷ lệ doanh thu từng KDL trong đơn hay giữ toàn bộ ở cấp hóa đơn tổng?
3. **Đơn vị `magiamgiakhudulich.mgg_kdl_tongthoigian`**: giờ hay ngày (hay số giây)?
4. **Ca phục vụ qua đêm trong `khunggiophucvu`**: cho phép (`22:00 → 02:00`) hay cấm (`CHECK ketthuc > batdau`)?
5. **Quy ước `khachhang.kh_gioitinh` (`BOOLEAN`)**: `TRUE` = Nam, `FALSE` = Nữ (hay ngược lại)?
6. **Quy trình xử lý sự cố & hoàn tiền**: KDL hay Admin sàn là người duyệt yêu cầu sự cố và thực hiện chuyển tiền hoàn?
7. **Định dạng `*_gps`**: `"lat,lng"` (vd: `"11.9404,108.4583"`) hay JSON/PostGIS?
