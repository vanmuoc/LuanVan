# 01 — Ma trận vai trò & phân quyền (Actors & Permissions)

Hệ thống có 3 vai trò đăng nhập (**KH**: Khách hàng, **KDL**: Khu du lịch, **SAN**: Admin sàn) và khách vãng lai (**PUBLIC**).

> Quy tắc chung: Mọi thao tác của **KDL** chỉ áp dụng trên dữ liệu thuộc chính `kdl_ma` mình; mọi thao tác của **KH** chỉ áp dụng trên dữ liệu thuộc chính `kh_ma` mình.

## 1. Dữ liệu tĩnh & danh mục sàn quản lý

| Bảng                                               | PUBLIC | KH  | KDL | SAN        | Ghi chú                                          |
| -------------------------------------------------- | ------ | --- | --- | ---------- | ------------------------------------------------ |
| `tinh`, `xa`                                       | R      | R   | R   | R          | Dữ liệu tĩnh nạp sẵn, **không có UI CRUD**       |
| `trangthaiduyet`, `trangthaidon`, `phuongthucthanhtoan` | R | R   | R   | R          | Dữ liệu tĩnh nạp sẵn (PTTT duy nhất = QR), **không có UI CRUD** |
| `doi_tuong_ve`, `nganhang`                         | R      | R   | R   | CRUD       | Admin sàn quản lý (Ngân hàng kèm mã BIN VietQR)  |
| `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu` | R      | R   | R   | CRUD       | KDL muốn thêm mới phải gửi yêu cầu cho Admin sàn |
| `phichieckhausan`                                  | —      | —   | R   | C, R       | Lưu lịch sử theo thời điểm (`pcks_thoidiem`)     |
| `magiamgiasan`                                     | R\*    | R\* | —   | CRUD       | `*` Chỉ hiện mã khả dụng                         |
| `santhuongmaidientudulich`                         | —      | —   | —   | R, U(self) | Không sửa `stmdtdl_ma`, `stmdtdl_email`          |
| `thongtinnhantien_stmdtdl`                         | —      | —   | R\* | CRUD       | `*` Kèm cấu hình SePay Webhook; KDL chỉ đọc TK mặc định để quét trả phí sàn |

## 2. Dữ liệu của Khu du lịch (Tenant KDL)

| Bảng                                                   | PUBLIC | KH  | KDL (self)      | SAN  | Ghi chú                                                |
| ------------------------------------------------------ | ------ | --- | --------------- | ---- | ------------------------------------------------------ |
| `khudulich`, `dia_chi`                                 | R      | R   | R, U            | R    | Không sửa `kdl_ma`, `kdl_email`; tạo kèm >=1 ảnh       |
| `hinhanhgioithieukdl`                                  | R      | R   | CRUD            | R    | Bắt buộc >=1 ảnh khi đăng ký                           |
| `videogioithieukdl`                                    | R      | R   | CRUD            | R    | Không bắt buộc                                         |
| `thongtinnhantien_kdl`                                 | —      | R\* | CRUD            | R\*  | `*` Kèm cấu hình SePay Webhook (secret write-only); KH đọc TK mặc định khi thanh toán |
| `danhmucdv_kdl`, `danhmucdiemthamquan`, `khudichvu`    | R      | R   | CRUD            | R    | Cô lập theo `kdl_ma`                                   |
| `khunggiophucvu`                                       | R\*    | R\* | CRUD            | R    | `*` Tắt bằng `kgpvkdl_trangthai=FALSE`, không xóa cứng |
| `magiamgiakhudulich`                                   | R\*    | R\* | CRUD            | R    | Tạo/sửa -> gửi `thongbao_kh` cho người theo dõi        |
| `phuphihuydonkdl`                                      | R      | R   | C, R            | R    | Lịch sử chính sách phí hủy                             |
| `dichvu_kdl`, `diem_tham_quan`                         | R\*    | R\* | CRUD            | R    | `*` Chỉ hiện mục đã duyệt                              |
| `khunggio_dvkdl`, `khunggio_dtq`, `kdv_dichvu`         | R      | R   | CRUD            | R    | Cùng `kdl_ma`                                          |
| `hinhanhdvkdl`, `videodvkdl`, `hinhanhdtq`, `videodtq` | R      | R   | CRUD            | R    | Media giới thiệu                                       |
| `gia_dvkdl`, `giathamquan`                             | R      | R   | C, R            | R    | Lịch sử giá theo đối tượng vé & khung giờ              |
| `dvkdl_tonngay`, `dtq_tonngay`                         | R      | R   | R, U            | R    | Hệ thống tự trừ/hoàn trong transaction                 |
| `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`            | —      | —   | R, C(gửi duyệt) | C, R | SAN duyệt / từ chối / đình chỉ                         |

## 3. Tương tác Khách hàng, Lịch trình, Hóa đơn, Sự cố & Đánh giá

| Bảng                                                          | PUBLIC | KH (self)      | KDL (liên quan)  | SAN            | Ghi chú                                      |
| ------------------------------------------------------------- | ------ | -------------- | ---------------- | -------------- | -------------------------------------------- |
| `khachhang`                                                   | —      | R, U           | —                | R              | Đăng nhập bằng `kh_sdt`                      |
| `thongtinnhantien_kh`                                         | —      | CRUD           | R (trên phiếu hoàn)| R            | Chỉ lưu TK nhận hoàn của KH (**không có SePay**) |
| `kho_mggs_kh`, `kho_mggkdl_kh`                                | —      | CRUD           | R (thống kê KDL) | R              | Kho mã đã lưu; tự xóa + báo khi hết hạn      |
| `kh_theodoi_kdl`                                              | —      | C, D, R        | R                | R              | Theo dõi KDL nhận thông báo                  |
| `thich_dvkdl`, `thich_dtq`                                    | —      | C, D, R        | R                | R              | Cập nhật `*_luotthich`                       |
| `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq` | —      | CRUD\*         | R (sau đặt)              | R              | `*` Tối đa 10 LT mở; khóa 100% khi `lt_dadat=TRUE` |
| `ve_dv_kdl`, `ve_dtq_kdl`                                     | —      | R (vé đơn mình)| R, U(check-in vé mình)   | R              | Sinh tự động khi `DA_THANH_TOAN`; hiện mã vé + QR  |
| `hoadonkhudulich`                                             | —      | C(đặt đơn), R  | R (gián tiếp)            | R              | Hóa đơn tổng 1-1 `lichtrinh` (tự đồng bộ từ KDL con)|
| `hoadonkdltheokdl`                                            | —      | R              | R                        | R              | Phần đơn từng KDL (KH quét VietQR trả thẳng KDL)   |
| `chitiettrangthai_hdkdl`                                      | —      | R, C(hủy đơn)  | R                        | R              | Lịch sử 4 trạng thái hóa đơn tổng                  |
| `chitiettrangthai_hdkdl_theokdl`                              | —      | R              | R, C(chốt quá giờ)       | R              | SePay tự lên `DA_THANH_TOAN`; đủ vé tự `HOAN_THANH`|
| `phieutattoanphisan`                                          | —      | —              | C, R, D\*(chưa TT)       | R              | KDL gộp đơn quét VietQR trả phí sàn (SePay tự chốt)|
| `phieutrogiagiamgiasan`                                       | —      | —              | R (phiếu KDL mình)       | C, R, D\*(chưa TT) | Sàn gộp đơn quét VietQR trả bù tiền giảm Sàn cho KDL|
| `giaodich_sepay`                                              | —      | —              | R (STK của mình)         | R              | Nhật ký Webhook SePay tự động (`gdsp_sepay_id` UNIQUE)|
| `phuphi_hdkdl`                                                | —      | R              | R                        | R              | Phụ phí hủy theo KDL (sinh tự động khi hủy đơn)    |
| `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`                  | —      | C, R           | R                        | R, U(duyệt)    | Mở khi phần đơn KDL ở `DA_THANH_TOAN`/`HOAN_THANH` |
| `hoantien_kdl`                                                | —      | R, U(xác nhận/khiếu nại)| R, U(lưu minh chứng)| C, R, U(lưu minh chứng/phân xử)| Hoàn sự cố & tiền thừa hủy đơn; KDL/SAN lưu minh chứng -> KH xác nhận (tự chốt 72h) |
| `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`       | R      | C              | U(phản hồi)              | R              | Mở khi KDL `HOAN_THANH` & DV/DTQ có >=1 vé check-in|

## 4. Cụm thông báo

| Bảng                                    | KH (self)     | KDL (self)             | SAN           | Ghi chú                                             |
| --------------------------------------- | ------------- | ---------------------- | ------------- | --------------------------------------------------- |
| `thongbao_kdl` (+ `_file`, `_hinh_anh`) | —             | R, U(`daxem`)          | C, R          | Tự động khi đặt đơn / trả kết quả duyệt / sàn gửi   |
| `thongbao_kh` (+ `_file`, `_hinh_anh`)  | R, U(`daxem`) | C (cho người theo dõi) | C             | Tự động về đơn hàng / hoàn tiền / sự cố / KDL / sàn |
| `thongbao_san` (+ `_file`, `_hinh_anh`) | C (tự động)   | C (tự động)            | R, U(`daxem`) | Tự động khi gửi duyệt / sự cố / cảnh báo hệ thống   |
