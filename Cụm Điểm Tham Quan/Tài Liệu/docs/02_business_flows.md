# 02 — Luồng nghiệp vụ & thông báo tự động

## Luồng 1: Đăng ký Khu du lịch
1. Nhập thông tin `khudulich` + `dia_chi` (chọn `xa_ma` từ danh sách tĩnh).
2. Hệ thống tự sinh `kdl_ma`, băm `kdl_hashpass`, đặt `kdl_danhgia = 0.0`, `kdl_theodoi = 0`.
3. Bắt buộc thêm **>= 1** bản ghi `hinhanhgioithieukdl` (`videogioithieukdl` không bắt buộc).
4. Cấu hình `thongtinnhantien_kdl`, `khudichvu`, `khunggiophucvu`, `phuphihuydonkdl`.

## Luồng 2: Tạo & duyệt Dịch vụ / Điểm tham quan
1. KDL tạo `dichvu_kdl` (hoặc `diem_tham_quan`) — chọn danh mục, `khudichvu` (cùng `kdl_ma`), loại, ngành dịch vụ (**chỉ nút lá**), `khunggiophucvu` (cùng `kdl_ma`), ảnh/video, giá (`gia_*`) và tồn theo khung giờ (`*_tonngay`).
2. Hệ thống đặt `luotxem = luotthich = luotmua = 0` và tạo log duyệt đầu tiên: **Chưa gửi duyệt**.
3. KDL bấm gửi duyệt → ghi log **Chưa Duyệt** + tạo `thongbao_san`.
4. Admin sàn duyệt → ghi log **Đã Duyệt** (hoặc **Đã Từ Chối**) + tạo `thongbao_kdl`.
5. Nếu vi phạm/khiếu nại/đánh giá thấp nhiều lần → ghi log **Đình Chỉ** + tạo `thongbao_kdl`.

## Luồng 3: Lập lịch trình (Giỏ hàng) → Checkout → Tách hóa đơn theo KDL
1. KH bắt buộc đăng nhập → tạo `lichtrinh` (`lt_dadat = FALSE`).
2. KH thêm vé vào `chitietlichtrinh_dvkdl` và/hoặc `chitietlichtrinh_dtq` (chọn `dtv_ma`, `kgpvkdl_ma`, `thoidiemdukien`, `soluong`):
   - Kiểm tra `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_dvkdl` / `khunggio_dtq`.
   - Kiểm tra `TIME(thoidiemdukien)` nằm trong khung giờ `kgpvkdl_ma`.
   - Lấy đơn giá tạm tính mới nhất từ `gia_dvkdl` / `giathamquan`.
3. Khi KH bấm **Đặt đơn (Checkout)** — chạy trong **1 DB Transaction**:
   - Kiểm tra `lt_dadat = FALSE` và tổng số dòng chi tiết >= 1.
   - `SELECT ... FOR UPDATE` các dòng `dvkdl_tonngay` / `dtq_tonngay` tương ứng `(DATE(thoidiemdukien), kgpvkdl_ma, dtv_ma, dvkdl_ma/dtq_ma)` → đảm bảo `soluongton >= tổng số lượng đặt`.
   - Chốt snapshot `dongia` & `thanhtien = soluong * dongia`.
   - Gom nhóm theo từng `kdl_ma` → tạo `hoadonkhudulich` (`lt_ma UNIQUE`, `kh_ma = lichtrinh.kh_ma`) và tạo **1 dòng `hoadonkdltheokdl` cho mỗi KDL**.
   - Kiểm tra & trừ `magiamgiakhudulich` (theo từng KDL, đúng `kdl_ma`) và `magiamgiasan` (trên hóa đơn tổng) với khóa dòng.
   - Trừ tồn vé `*_tonngay`, tăng `*_luotmua`.
   - Đặt `lichtrinh.lt_dadat = TRUE` (từ đây **khóa chỉ đọc** lịch trình và 2 bảng chi tiết).
   - Ghi dòng đầu tiên vào `chitiettrangthai_hdkdl`.
   - Gửi `thongbao_kh` (xác nhận đặt đơn) và `thongbao_kdl` (đơn hàng mới cho từng KDL).

## Luồng 4: Hủy đơn & Phí hủy
1. Kiểm tra `NOW()` chưa vượt quá `thoidiem_da_thanh_toan + pphd_kdl_thoigiandoi (giờ)`.
2. Tra bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất **trước thời điểm hủy** của từng KDL.
3. Tạo `phuphi_hdkdl` (gắn `hoadonkdltheokdl`), hoàn tồn vé `*_tonngay` (trong transaction), cập nhật `chitiettrangthai_hdkdl`, gửi thông báo.
4. Nếu KH muốn đặt lại đúng lịch trình cũ → **nhân bản (clone) sang `lichtrinh` mới** (`lt_dadat = FALSE`).

## Luồng 5: Sự cố → Minh chứng → Hoàn tiền
1. KH lập `yeucauxulysuco_dtq` gắn `hoadonkdltheokdl` (`hd_kdl_ma, kdl_ma`) + đính kèm `minhchungsuco_ha_kdl`.
2. Hệ thống gửi `thongbao_san` (và `thongbao_kdl`).
3. Admin/KDL xử lý → cập nhật `ycxlsc_kdl_trangthaixuly = TRUE`, `ycxlsc_kdl_thoidiemxuly`.
4. Nếu có hoàn tiền → tạo/cập nhật `hoantien_kdl` → gửi `thongbao_kh`.

## Luồng 6: Đánh giá & Phản hồi
- Chỉ cho tạo khi trạng thái mới nhất của `hoadonkhudulich` là **Đã thanh toán / Hoàn thành** (`[TODO: chốt mã enum cụ thể]`).
- `danhgiakdl`: `dvkdl_ma` phải nằm trong `chitietlichtrinh_dvkdl` của hóa đơn.
- `danhgiadiemthamquan`: `dtq_ma` phải nằm trong `chitietlichtrinh_dtq` của hóa đơn.
- `danhgiaphucvukdl`: FK ghép `(hd_kdl_ma, kdl_ma)` trỏ `hoadonkdltheokdl`.
- Sau khi tạo đánh giá → tính lại `kdl_danhgia`, `ldtq_danhgia`, `ldvkql_danhgia` (`[TODO: chốt công thức]`).

## Bảng tổng hợp thông báo tự động
| Sự kiện | Bảng đích | Người nhận |
|---|---|---|
| KDL đặt/tạo/cập nhật mã giảm giá mới | `thongbao_kh` | KH đang theo dõi KDL (`kh_theodoi_kdl`) |
| KDL gửi thông báo lọc theo nhóm khách | `thongbao_kh` | Nhóm KH thỏa điều kiện (vd: theo dõi + mua trong 30 ngày) |
| KH đặt đơn thành công | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn, từng KDL trong đơn |
| KDL gửi yêu cầu duyệt DV/DTQ | `thongbao_san` | Admin sàn |
| Sàn trả kết quả duyệt / từ chối / đình chỉ | `thongbao_kdl` | KDL sở hữu DV/DTQ |
| KH gửi yêu cầu sự cố / khiếu nại / hoàn tiền | `thongbao_san` | Admin sàn (kèm `thongbao_kdl` nếu cần) |
| Hoàn tất xử lý sự cố / hoàn tiền | `thongbao_kh` | KH lập yêu cầu |
| Cảnh báo vi phạm / đánh giá thấp bất thường | `thongbao_kdl`, `thongbao_san` | KDL & Admin sàn |
