# 03 — Dữ liệu tĩnh, Enum, Công thức Tiền & Quy ước Nghiệp vụ đã chốt

## 1. Dữ liệu tĩnh đã nêu trong schema
- **`trangthaiduyet`** *(5 mã `ttduyet_ma` cố định)*:
  - `CHUA_GUI_DUYET` — "Chưa gửi duyệt" (KDL tạo mới hoặc sửa thông tin/ảnh DV-DTQ; lưu ý thêm Giá hoặc chỉnh Tồn vé ngày **không** đẩy về trạng thái này)
  - `CHUA_DUYET` — "Chưa Duyệt" (đã gửi, chờ Admin sàn)
  - `DA_DUYET` — "Đã Duyệt" (được hiển thị/bán cho KH)
  - `DA_TU_CHOI` — "Đã Từ Chối" (Admin từ chối duyệt)
  - `DINH_CHI` — "Đình Chỉ" (đã duyệt nhưng vi phạm/khiếu nại/đánh giá thấp nhiều lần)
- **`trangthaidon`** *(4 mã `ttd_ma` cố định — dùng chung cho đơn tổng `chitiettrangthai_hdkdl` và đơn KDL `chitiettrangthai_hdkdl_theokdl`)*:
  - `CHO_THANH_TOAN` — "Chờ thanh toán": Khởi tạo khi KH bấm Đặt đơn (đã khóa & trừ tồn vé + voucher, hiện mã VietQR chuyển thẳng vào `thongtinnhantien_kdl` mặc định của từng KDL kèm `hdtkdl_madoisoat`, **chưa sinh vé**). Cho phép hủy miễn phí (`0đ`) hoặc tự động hủy sau `24 giờ` quá hạn thanh toán.
  - `DA_THANH_TOAN` — "Đã thanh toán": Kích hoạt **tự động qua SePay Webhook** ngay khi KDL nhận được tiền chuyển khoản khớp `hdtkdl_madoisoat` → **tự động sinh `ctlt_*_soluong` vé** vào `ve_dv_kdl` / `ve_dtq_kdl` cho phần đơn KDL đó (khi mọi KDL con đều `DA_THANH_TOAN` thì đơn tổng tự lên `DA_THANH_TOAN`). Giữ nguyên `DA_THANH_TOAN` trong lúc đang check-in từng vé. Mở quyền **Check-in vé** cho KDL (đúng ngày `DATE(thoidiemdukien)`), mở quyền **Báo sự cố** cho KH, và chỉ cho phép **Hủy toàn đơn** khi `0` vé nào check-in, còn trước mốc `pphd_kdl_thoigiandoi` giờ trước giờ nhận vé của từng KDL & trước `MIN(thoidiemdukien)` toàn đơn.
  - `HOAN_THANH` — "Đã hoàn thành": Cấp `hoadonkdltheokdl` tự kích hoạt khi **100% vé thuộc KDL đó đã check-in** (hoặc sau khi qua giờ kết thúc ca phục vụ cuối cùng của KDL đó trong đơn, vé bỏ dở giữ `NULL`). Cấp `hoadonkhudulich` tự kích hoạt khi **100% KDL con đều `HOAN_THANH`**. Mở quyền **Đánh giá** riêng cho từng KDL đã `HOAN_THANH` (chỉ trên DV/DTQ có `>= 1` vé đã check-in), mở quyền lập **Phiếu tất toán phí sàn (`phieutattoanphisan`)** & **Phiếu trả trợ giá giảm giá Sàn (`phieutrogiagiamgiasan`)**, và khi đơn tổng `HOAN_THANH` thì mở khóa cho KH **Đặt đơn mới**.
  - `DA_HUY` — "Đã hủy": Kích hoạt khi hủy lúc `CHO_THANH_TOAN` hoặc đủ 3 điều kiện hủy lúc `DA_THANH_TOAN` (hoàn tồn vé, vô hiệu hóa vé đã sinh nếu có, tự động tạo phiếu `hoantien_kdl` nếu có tiền thừa hoàn lại khách, mở khóa cho KH **Đặt đơn mới**).
- **`hoantien_kdl.ht_kdl_trangthai`** *(4 mã trạng thái phiếu hoàn tiền khách hàng cố định — đồng bộ `ht_kdl_trangthaihoantien = TRUE` khi và chỉ khi đạt `DA_HOAN_TIEN`; hoàn tiền khách hàng **không** dùng SePay)*:
  - `CHO_CHUYEN_TIEN` — "Chờ chuyển tiền": Phiếu hoàn vừa được tạo (tự động khi hủy đơn `DA_THANH_TOAN` có tiền thừa, hoặc do Admin Sàn lập khi duyệt sự cố), chờ KDL (hoặc Sàn) quét VietQR tài khoản `thongtinnhantien_kh` của khách để chuyển khoản.
  - `CHO_KHACH_XAC_NHAN` — "Chờ khách xác nhận": Người chuyển (`KDL` hoặc `SAN`) đã tải lên ảnh minh chứng chuyển tiền `ht_kdl_hinhanh` (ghi nhận `ht_kdl_thoidiemchuyen`); mở nút **"Xác nhận đã nhận tiền"** và **"Khiếu nại chưa nhận được tiền"** trên giao diện Khách hàng. Nếu sau **72 giờ** kể từ `ht_kdl_thoidiemchuyen` khách không khiếu nại thì hệ thống tự động chuyển sang `DA_HOAN_TIEN`.
  - `KHIEU_NAI_CHUA_NHAN` — "Khiếu nại chưa nhận được tiền": Khách hàng báo chưa nhận được tiền kèm `ht_kdl_lydokhieunai`; đẩy về Admin Sàn đối chiếu minh chứng (yêu cầu KDL cập nhật lại minh chứng về `CHO_KHACH_XAC_NHAN` hoặc Sàn chốt `DA_HOAN_TIEN`).
  - `DA_HOAN_TIEN` — "Đã hoàn tiền": Hoàn tất phiếu hoàn (`ht_kdl_trangthaihoantien = TRUE`, ghi `ht_kdl_thoidiemhoantien`).
- **`phuongthucthanhtoan`** *(1 mã `pttt_ma` dữ liệu tĩnh nạp sẵn, **không có UI CRUD**)*:
  - `THANH_TOAN_QR` — `"Thanh toán bằng mã QR"` (phương thức duy nhất hiện tại: quét VietQR chuyển khoản ngân hàng).
- **`doi_tuong_ve`**: Người lớn, Trẻ em, Sinh viên, Người cao tuổi, ... *(Admin sàn quản lý)*
- **`tinh` / `xa`**: Nạp sẵn dữ liệu hành chính Việt Nam, không có UI CRUD.
- **`santhuongmaidientudulich`**: Nạp sẵn 1 (hoặc nhóm) tài khoản Admin sàn.

## 2. Điều kiện khả dụng mã giảm giá (Runtime)
Áp dụng cho cả `magiamgiasan` và `magiamgiakhudulich` (kiểm tra trên tổng thành tiền gốc các chi tiết):
```sql
trangthai = TRUE
AND NOW() BETWEEN thoidiembatdau AND thoidiemketthuc
AND soluongconlai > 0
AND tong_thanh_tien_goc_toan_don >= COALESCE(mgg_san_giatridontoithieu, 0) -- (với mã sàn)
```

## 3. Công thức tiền chuẩn trên hóa đơn & Quyết toán 2 chiều SePay *(Mô hình Markup đã chốt)*
- **Quy ước giá lưu trữ & hiển thị (`gia_dvkdl.gdvkdl_gia`, `giathamquan.gtq_gia`):**
  - Giá KDL nhập và lưu trong `gia_dvkdl` / `giathamquan` là **Giá KDL thực nhận (`net`)**.
  - Phí chiết khấu Sàn (làm tròn half-up đến `1đ`): `phi_san = round_1đ(gia_kdl_nhan * pcks_phantram / 100)` *(lấy mốc `pcks_thoidiem` gần nhất **`<= NOW()`** của ngành lá `ndv_ma`; mốc hẹn tương lai chưa có hiệu lực, đơn đã tạo giữ nguyên `ctlt_*_tongtienchieckhau` đã lưu)*.
  - **Giá hiển thị cho Khách hàng (`ctlt_*_dongia`):** `gia_khach = gia_kdl_nhan + phi_san`. *(API công khai/KH tuyệt đối không trả `gia_kdl_nhan`, `phi_san`, `pcks_phantram`; chỉ KDL chính chủ và Admin Sàn xem được tách lớp.)*
- Gọi $G_i = \text{hdtkdl\_tongtiendichvu}_i + \text{hdtkdl\_tongtiendiemthamquan}_i$ là **tổng thành tiền gốc khách trả** của các chi tiết thuộc KDL $i$, và $G_{\text{tổng}} = \sum_i G_i$ là **tổng thành tiền gốc khách trả toàn đơn** (tính bằng đơn vị xu nguyên `BigInt`, không dùng `float`):
- `ctlt_*_thanhtien = ctlt_*_soluong * ctlt_*_dongia` *(theo `gia_khach`)*
- `ctlt_*_tongtienchieckhau = ctlt_*_soluong * round_1đ(gia_kdl_nhan * pcks_phantram / 100)` *(cố định theo `gia_kdl_nhan` gốc, không lấy `%` trên `gia_khach` để KDL không bị hụt phí)*
- `hdtkdl_tongtiendichvu = SUM(ctlt_dvkdl_thanhtien)` *(theo `kdl_ma`)* · `hdtkdl_tongtiendiemthamquan = SUM(ctlt_dtq_thanhtien)` *(theo `kdl_ma`)*
- `hdtkdl_tongtienchieckhaudv = SUM(ctlt_dvkdl_tongtienchieckhau)` · `hdtkdl_tongtienchieckhaudtq = SUM(ctlt_dtq_tongtienchieckhau)`
- **Tất cả mã giảm giá đều tính `%` trên tổng thành tiền gốc khách trả ($G_i$ / $G_{\text{tổng}}$):**
  - **Giảm giá KDL (`mgg_kdl_ma`):** `hdtkdl_tongtiengiamkdl = MIN(G_i, G_i * mgg_kdl_phantram / 100, COALESCE(mgg_kdl_sotiengiamtoidamoilan, G_i))` *(KDL chịu phần giảm này)*
  - **Giảm giá Sàn (`mgg_san_ma`) & phân bổ về từng KDL:** Tổng giảm sàn chuẩn = `G_tong * mgg_san_phantramgiam / 100`; phân bổ về từng KDL $i$: `hdtkdl_tongtiengiamsan = MIN(G_i - hdtkdl_tongtiengiamkdl, G_i * mgg_san_phantramgiam / 100)` *(phần lẻ xu làm tròn dồn vào dòng KDL cuối; `hd_kdl_tongtiengiamsan = SUM(hdtkdl_tongtiengiamsan)`)*.
- **Số tiền Khách quét VietQR chuyển thẳng cho KDL $i$:**
  - `hdtkdl_tongtienthanhtoan = MAX(0, G_i - hdtkdl_tongtiengiamkdl - hdtkdl_tongtiengiamsan)`
- **Doanh thu ròng thuộc về KDL $i$ (Sàn tự chịu chi phí Voucher Sàn):**
  - `hdtkdl_tienkdlthucnhan = MAX(0, G_i - hdtkdl_tongtiengiamkdl - (hdtkdl_tongtienchieckhaudv + hdtkdl_tongtienchieckhaudtq))`
  - Ví dụ (`gia_kdl_nhan = 100.000đ`, phí `10%`, `phi_san = 10.000đ`, `G_i = 110.000đ`, Voucher KDL `10%` + Voucher Sàn `10%`): giảm KDL `11.000đ`, giảm Sàn `11.000đ`, khách trả `88.000đ`, KDL thực nhận `89.000đ`, KDL tất toán phí sàn `10.000đ`, Sàn trợ giá `11.000đ`.
  - Khi thống kê doanh thu thực nhận sau hoàn tiền sự cố: lấy `MAX(0, hdtkdl_tienkdlthucnhan - SUM(ht_kdl_sotienhoan đã hoàn của các phiếu sự cố ycxlsc_kdl_ma IS NOT NULL thuộc phần đơn KDL đó))` *(giữ nguyên giá trị `hdtkdl_tienkdlthucnhan` gốc trên dòng hóa đơn để bảo toàn lịch sử đối chiếu)*.
- **Quyết toán 2 chiều qua SePay sau khi phần đơn KDL đạt `HOAN_THANH`:**
  - **Sàn chuyển trả tiền đã giảm (Voucher Sàn) cho KDL (`phieutrogiagiamgiasan`):** `pttg_tongtien = SUM(hdtkdl_tongtiengiamsan)` của các đơn gom trong phiếu.
  - **KDL tất toán phí chiết khấu Sàn cho Sàn (`phieutattoanphisan`):** `pttps_tongtien` = tổng phí sàn của các phần đơn gom trong phiếu: với dòng `HOAN_THANH` là `hdtkdl_tongtienchieckhaudv + hdtkdl_tongtienchieckhaudtq`; với dòng `DA_HUY` (đã hủy có thu phí hủy) là phần chiết khấu Sàn trên phí hủy `hdtkdl_tongtienphuphi - hdtkdl_tienkdlthucnhan` (> 0 mới đủ điều kiện).
- **Phí hủy đơn & Hoàn tiền thừa khi hủy đơn đã thanh toán (`DA_HUY`):**
  - Chọn **1** bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất trước lúc hủy: `pphdkdl_sotien = MIN(hdtkdl_tongtienthanhtoan, G_i * pphd_kdl_phantram / 100)`.
  - Giữ nguyên `hdtkdl_tongtienthanhtoan` ban đầu để lưu vết giao dịch SePay, cập nhật `hdtkdl_tongtienphuphi = pphdkdl_sotien`, cập nhật `hdtkdl_tienkdlthucnhan` của đơn hủy = phí hủy sau trừ `%` chiết khấu Sàn (phần phí sàn trên phí hủy được đưa vào `phieutattoanphisan`; đơn hủy không thanh toán trợ giá Voucher Sàn).
  - Nếu tiền thừa phải hoàn trả khách `hdtkdl_tongtienthanhtoan - hdtkdl_tongtienphuphi > 0`, tự động sinh phiếu `hoantien_kdl` (`ycxlsc_kdl_ma = NULL`, `ht_kdl_sotienhoan = hdtkdl_tongtienthanhtoan - hdtkdl_tongtienphuphi`) gắn với tài khoản `thongtinnhantien_kh` khách chọn để KDL chuyển hoàn kèm lưu ảnh minh chứng và khách bấm xác nhận đã nhận tiền.
- Các cột tổng cấp `hoadonkhudulich` luôn bằng `SUM(...)` tương ứng của các dòng `hoadonkdltheokdl` con.

## 4. Công thức Đánh giá & Toàn bộ Quy ước Dữ liệu đã chốt
1. **Công thức đánh giá trung bình (`NUMERIC(3,2)`, mặc định `0.00` khi chưa có đánh giá):**
   - `khudulich.kdl_danhgia = ROUND(AVG(sao), 2)` tính trung bình cộng đơn giản gộp toàn bộ đánh giá thuộc KDL đó từ **cả 3 bảng** (`danhgiaphucvukdl` + `danhgiakdl` + `danhgiadiemthamquan`).
   - `loaidichvukdl.ldvkql_danhgia = ROUND(AVG(dgdvkdl_sao), 2)` của mọi dịch vụ thuộc loại đó.
   - `loaidiemthamquan.ldtq_danhgia = ROUND(AVG(dgdtq_sao), 2)` của mọi điểm tham quan thuộc loại đó.
2. **Đơn vị `magiamgiakhudulich.mgg_kdl_tongthoigian`:** Lưu tổng số **GIỜ** hiệu lực (số nguyên tự động tính từ `thoigianketthuc - thoigianbatdau`).
3. **Khung giờ phục vụ (`khunggiophucvu`) & Mở bán tồn vé (`*_tonngay`):**
   - **Cấm ca qua đêm:** Bắt buộc `kgpvkdl_ketthuc > kgpvkdl_batdau` trong cùng một ngày.
   - **Điều kiện mở bán ngày:** Chỉ những ngày KDL đã tạo dòng `dvkdl_tonngay` / `dtq_tonngay` và `soluongton > 0` mới mở cho khách chọn; kiểm tra tồn sơ bộ ngay lúc thêm vào lịch trình nháp và khóa dòng `FOR UPDATE` trừ thật lúc Đặt đơn.
4. **Giới tính, Đường dẫn Google Maps (`*_gps`), Validate Tài khoản & Sắp xếp:**
   - `khachhang.kh_gioitinh`: `TRUE` = Nam, `FALSE` = Nữ, `NULL` = Chưa chọn.
   - `*_gps` (`dia_chi.dc_gps`, `tinh.th_gps`, `xa.xa_gps`): Đường dẫn liên kết vị trí chính thức trên **Google Maps** (vd: `"https://maps.app.goo.gl/..."` hoặc `"https://www.google.com/maps/..."`), dùng để mở trực tiếp vị trí & chỉ đường trên Google Maps (không dùng tọa độ trần, không dùng mã nhúng `/maps/embed`).
   - SĐT Việt Nam `10 chữ số` bắt đầu bằng `0` (`/^0\d{9}$/`); mật khẩu `>= 8 ký tự` gồm cả chữ và số; đăng nhập sai `5 lần` liên tiếp bị khóa tạm `15 phút` trên bộ nhớ server (`429 RATE_LIMITED`).
   - Tài khoản KDL đăng ký xong dùng được ngay (kiểm soát hiển thị qua duyệt từng DV/DTQ).
   - Sắp xếp trang Khám phá: Phổ biến (`*_luotmua DESC`), Điểm đánh giá cao, Giá tăng dần, Giá giảm dần, Yêu thích nhiều (`*_luotthich DESC`).
