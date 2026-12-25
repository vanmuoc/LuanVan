# 02 — Luồng nghiệp vụ & thông báo tự động

## Luồng 1: Đăng ký Khu du lịch
1. Nhập thông tin `khudulich` + `dia_chi` (chọn `xa_ma` từ danh sách tĩnh).
2. Hệ thống tự sinh `kdl_ma`, băm `kdl_hashpass`, đặt `kdl_danhgia = 0.0`, `kdl_theodoi = 0`.
3. Bắt buộc thêm **>= 1** bản ghi `hinhanhgioithieukdl` (`videogioithieukdl` không bắt buộc).
4. Cấu hình `thongtinnhantien_kdl`, `khudichvu`, `khunggiophucvu`, `phuphihuydonkdl`.

## Luồng 2: Tạo & duyệt Dịch vụ / Điểm tham quan
1. KDL tạo `dichvu_kdl` (bắt buộc chọn `>= 1` `khudichvu`) hoặc `diem_tham_quan` — chọn danh mục, `khudichvu` (cùng `kdl_ma`), loại, ngành dịch vụ (**chỉ nút lá**), `khunggiophucvu` (cùng `kdl_ma`), ảnh/video (ảnh chính `thutu = 0`), giá (`gia_*`) và tồn theo khung giờ (`*_tonngay`).
2. Hệ thống đặt `luotxem = luotthich = luotmua = 0` và tạo log duyệt đầu tiên: **Chưa gửi duyệt**. Mỗi khi KDL cập nhật (sửa) DV/DTQ, hệ thống tự tạo bản ghi trạng thái mới quay về **Chưa gửi duyệt**.
3. KDL bấm gửi duyệt → ghi log **Chưa Duyệt** + tạo `thongbao_san` (kèm link dẫn thẳng tới trang kiểm duyệt chi tiết mục đó).
4. Admin sàn duyệt → ghi log **Đã Duyệt** (hoặc **Đã Từ Chối**) + tạo `thongbao_kdl`.
5. Nếu vi phạm/khiếu nại/đánh giá thấp nhiều lần → ghi log **Đình Chỉ** + tạo `thongbao_kdl`.

## Luồng 3: Lập lịch trình (Giỏ hàng) → Đặt đơn → Thanh toán sinh vé → Check-in vé & Hoàn thành
1. KH bắt buộc đăng nhập → tạo `lichtrinh` (`lt_dadat = FALSE`, tối đa `10` lịch trình mở mỗi khách hàng).
2. KH thêm mục vào `chitietlichtrinh_dvkdl` và/hoặc `chitietlichtrinh_dtq` (chọn `dtv_ma`, `kgpvkdl_ma`, `thoidiemdukien`, `soluong` — lúc này **chưa sinh vé** trong `ve_dv_kdl` / `ve_dtq_kdl`):
   - Kiểm tra `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_dvkdl` / `khunggio_dtq` và `TIME(thoidiemdukien)` nằm trong khung giờ `kgpvkdl_ma`.
   - Lấy đơn giá tạm tính mới nhất từ `gia_dvkdl` / `giathamquan` và chiết khấu tạm tính từ `phichieckhausan`; tự động cập nhật `lt_ngaybatdau = MIN(DATE(thoidiemdukien))`, `lt_ngayketthuc = MAX(DATE(thoidiemdukien))`.
3. Khi KH bấm **Đặt đơn** — chạy trong **1 DB Transaction**:
   - Kiểm tra `lt_dadat = FALSE`, tổng số dòng chi tiết `>= 1`, và KH không có đơn tổng nào khác đang ở `CHO_THANH_TOAN` hoặc `DA_THANH_TOAN`.
   - `SELECT ... FOR UPDATE` các dòng `dvkdl_tonngay` / `dtq_tonngay` tương ứng → đảm bảo `soluongton >= tổng số lượng đặt`.
   - Chốt snapshot `dongia`, `thanhtien = soluong * dongia` và `ctlt_*_tongtienchieckhau`.
   - Gom nhóm theo từng `kdl_ma` → tạo `hoadonkhudulich` (`lt_ma UNIQUE`, tách riêng tổng tiền & chiết khấu `DV`/`DTQ`) và tạo **1 dòng `hoadonkdltheokdl` cho mỗi KDL**.
   - Kiểm tra & trừ `magiamgiakhudulich` (theo từng KDL, đúng `kdl_ma`) và `magiamgiasan` (trên hóa đơn tổng) với khóa dòng.
   - Trừ tồn vé `*_tonngay`, tăng `*_luotmua`; đặt `lichtrinh.lt_dadat = TRUE` (từ đây **khóa chỉ đọc vĩnh viễn 100%** lịch trình và 2 bảng chi tiết).
   - Ghi trạng thái khởi tạo **`CHO_THANH_TOAN`** vào cả **`chitiettrangthai_hdkdl`** (đơn tổng) và **`chitiettrangthai_hdkdl_theokdl`** (từng KDL con) — **chưa sinh bản ghi vé**; sinh mã **QR VietQR** thanh toán từ `nganhang.nhg_bin` + `thongtinnhantien_stmdtdl`.
   - Gửi `thongbao_kh` (xác nhận đặt đơn chờ thanh toán) và `thongbao_kdl` (đơn hàng mới cho từng KDL).
4. Khi **Admin sàn xác nhận đã nhận tiền thanh toán VietQR** — chạy trong **1 DB Transaction**:
   - Ghi trạng thái **`DA_THANH_TOAN`** lên `chitiettrangthai_hdkdl` (đơn tổng) và đồng bộ **`DA_THANH_TOAN`** xuống tất cả `chitiettrangthai_hdkdl_theokdl` của các KDL con.
   - **Tự động sinh đúng `ctlt_dvkdl_soluong` bản ghi vé vào `ve_dv_kdl` và `ctlt_dtq_soluong` bản ghi vé vào `ve_dtq_kdl`** (`*_thoidiemcheckin = NULL`) cho từng dòng chi tiết; hiển thị công khai mã vé (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma`) kèm mã QR vé điện tử cho KH & KDL; gửi `thongbao_kh` và `thongbao_kdl`.
5. Trong quá trình phục vụ (**chỉ có Check-in, không có Check-out**):
   - Khi `hoadonkdltheokdl` đang ở **`DA_THANH_TOAN`** và đúng ngày dự kiến `CURRENT_DATE = DATE(ctlt_*_thoidiemdukien)`, KDL thực hiện **check-in lẻ từng vé** (quét QR / tra mã `ve_*_ma` / bấm dòng) hoặc **tích chọn nhiều vé check-in 1 lượt** (cập nhật `ve_*_thoidiemcheckin = NOW()` và `ve_*_ghichucheckin`). Trong khi chưa đủ 100% vé của KDL, trạng thái đơn vẫn giữ `DA_THANH_TOAN` và KDL được phép hoàn tác vé bấm nhầm về `NULL`.
   - Ngay khi **100% số vé** (`ve_dv_kdl` + `ve_dtq_kdl`) thuộc 1 KDL trong đơn đều có `*_thoidiemcheckin IS NOT NULL` — **hoặc** khi đoàn đi thiếu người / không đến và đã **qua giờ kết thúc của ca phục vụ cuối cùng** thuộc KDL đó trong đơn (`MAX(DATE(thoidiemdukien) + kgpvkdl_ketthuc)`, hệ thống tự động hoặc KDL bấm chốt quá giờ, giữ `NULL` cho các vé bỏ dở) → hệ thống tự động ghi trạng thái **`HOAN_THANH`** vào `chitiettrangthai_hdkdl_theokdl` của KDL đó (khóa hoàn tác check-in).
   - Khi **tất cả** KDL con trong cùng hóa đơn đều đạt **`HOAN_THANH`**, hệ thống tự động ghi **`HOAN_THANH`** lên `chitiettrangthai_hdkdl` của đơn tổng và gửi `thongbao_kh`.

## Luồng 4: Hủy đơn (`DA_HUY`) & Phí hủy
1. **Hủy khi đang `CHO_THANH_TOAN`** (do KH chủ động bấm hủy hoặc quá `24 giờ` chưa thanh toán):
   - Hủy toàn bộ đơn tổng (**miễn phí hủy `0đ`**, không sinh `phuphi_hdkdl`; lúc này chưa sinh vé nên bảng `ve_*` không có dữ liệu thừa).
   - Hoàn lại tồn vé `*_tonngay` và lượt mã giảm giá trong transaction, ghi **`DA_HUY`** ở cả `chitiettrangthai_hdkdl` và mọi `chitiettrangthai_hdkdl_theokdl`, gửi thông báo.
2. **Hủy khi đang `DA_THANH_TOAN`** (do KH bấm hủy):
   - Bắt buộc thỏa **đồng thời 3 điều kiện**: (a) **0 vé nào** trong toàn bộ hóa đơn đã check-in (`ve_*_thoidiemcheckin IS NULL` 100%), (b) `NOW() <= thoidiem_da_thanh_toan + pphd_kdl_thoigiandoi (giờ)` của mọi KDL trong đơn, (c) `NOW() < MIN(ctlt_*_thoidiemdukien)`.
   - Tra bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất **trước thời điểm hủy** của từng KDL → tạo `phuphi_hdkdl`, hoàn tồn vé `*_tonngay` trong transaction, ghi **`DA_HUY`** ở cả `chitiettrangthai_hdkdl` và mọi `chitiettrangthai_hdkdl_theokdl` (vô hiệu hóa toàn bộ vé đã sinh của đơn hủy), gửi thông báo.
3. Trong cả hai trường hợp KH hủy chủ động: giữ nguyên khóa chỉ đọc `lt_dadat = TRUE` trên lịch trình gốc (bảo toàn `UNIQUE(lt_ma)` và đối soát phí hủy), đồng thời **hệ thống tự động nhân bản (clone) sẵn 1 `lichtrinh` mở mới (`lt_dadat = FALSE`)** (nếu KH đang có `< 10` lịch trình mở) để KH sửa/đặt lại ngay.

## Luồng 5: Sự cố → Minh chứng → Hoàn tiền
1. KH lập `yeucauxulysuco_dtq` gắn `hoadonkdltheokdl` (`hd_kdl_ma, kdl_ma`) đang ở trạng thái **`DA_THANH_TOAN` hoặc `HOAN_THANH`** + đính kèm `minhchungsuco_ha_kdl`.
2. Hệ thống gửi `thongbao_san` (và `thongbao_kdl`).
3. Admin/KDL xử lý → cập nhật `ycxlsc_kdl_trangthaixuly = TRUE`, `ycxlsc_kdl_thoidiemxuly`.
4. Nếu có hoàn tiền → tạo/cập nhật `hoantien_kdl` → gửi `thongbao_kh` *(trạng thái đơn vẫn giữ theo luồng đơn, không sinh trạng thái đơn mới)*.

## Luồng 6: Đánh giá & Phản hồi
- Mở riêng theo từng KDL ngay khi trạng thái mới nhất của `hoadonkdltheokdl` tương ứng đạt **`HOAN_THANH`**.
- `danhgiakdl`: `dvkdl_ma` thuộc KDL đó trong đơn **và phải có ít nhất 1 vé đã check-in** (`ve_dv_kdl_thoidiemcheckin IS NOT NULL`).
- `danhgiadiemthamquan`: `dtq_ma` thuộc KDL đó trong đơn **và phải có ít nhất 1 vé đã check-in** (`ve_dtq_kdl_thoidiemcheckin IS NOT NULL`).
- `danhgiaphucvukdl`: FK ghép `(hd_kdl_ma, kdl_ma)` trỏ `hoadonkdltheokdl` đã đạt `HOAN_THANH`.
- Sau khi tạo đánh giá → tính lại `kdl_danhgia`, `ldtq_danhgia`, `ldvkql_danhgia` (`[TODO: chốt công thức]`).

## Bảng tổng hợp thông báo tự động
| Sự kiện | Bảng đích | Người nhận |
|---|---|---|
| KDL đặt/tạo/cập nhật mã giảm giá mới | `thongbao_kh` | KH đang theo dõi KDL (`kh_theodoi_kdl`) |
| KDL gửi thông báo lọc theo nhóm khách | `thongbao_kh` | Nhóm KH thỏa điều kiện (vd: theo dõi + mua trong 30 ngày) |
| KH đặt đơn thành công (`CHO_THANH_TOAN`) | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn, từng KDL trong đơn |
| Admin sàn xác nhận thanh toán (`DA_THANH_TOAN`) & phát hành vé | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn (kèm vé điện tử), từng KDL trong đơn |
| Đơn bị hủy (`DA_HUY` — KH hủy hoặc quá 24h chưa thanh toán) | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn, từng KDL trong đơn |
| KDL gửi yêu cầu duyệt DV/DTQ | `thongbao_san` | Admin sàn |
| Sàn trả kết quả duyệt / từ chối / đình chỉ | `thongbao_kdl` | KDL sở hữu DV/DTQ |
| KH gửi yêu cầu sự cố / khiếu nại / hoàn tiền | `thongbao_san` | Admin sàn (kèm `thongbao_kdl` nếu cần) |
| Hoàn tất xử lý sự cố / hoàn tiền | `thongbao_kh` | KH lập yêu cầu |
| Tất cả KDL con hoàn thành phục vụ (`HOAN_THANH`) | `thongbao_kh` | KH đặt đơn (kèm đồng bộ `HOAN_THANH` đơn tổng) |
| Mã giảm giá Sàn / KDL hết hạn hoặc bị tắt trong kho khách | `thongbao_kh` | KH đang lưu mã trong `kho_mggs_kh` / `kho_mggkdl_kh` |
| Cảnh báo vi phạm / đánh giá thấp bất thường | `thongbao_kdl`, `thongbao_san` | KDL & Admin sàn |
