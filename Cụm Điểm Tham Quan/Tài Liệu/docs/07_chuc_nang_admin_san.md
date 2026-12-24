# 07 — Chức năng Admin Sàn

> **Lưu ý quan trọng:** Các bảng `tinh`, `xa`, `trangthaiduyet`, `trangthaidon` là **dữ liệu tĩnh nạp sẵn** — **KHÔNG** làm chức năng/giao diện CRUD cho 4 bảng này.
> **Cách điền nhanh:** Kiểm tra **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả**. Kiểu dữ liệu cột xem tại `schema_postgresql.sql`.

---

## 0. Bố cục Menu Sidebar Dashboard Admin Sàn (`/admin/*`)

> Trang ngoài Dashboard: `/admin/dang-nhap` (Đăng nhập Admin Sàn).
> Bảng dữ liệu tĩnh `tinh`, `xa`, `trangthaiduyet`, `trangthaidon` **không có mục trên Sidebar**.

| Nhóm trên Sidebar | Mục Menu | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **1. Tổng quan** | Bảng điều khiển | `/admin` | Thống kê toàn sàn, số mục chờ duyệt, số sự cố chưa xử lý |
| **2. Kiểm duyệt** | Duyệt Dịch vụ | `/admin/duyet-dich-vu` | `[SAN-06]` |
| | Duyệt Điểm tham quan | `/admin/duyet-diem-tham-quan` | `[SAN-07]` |
| **3. Danh mục gốc & Phí** | Ngành dịch vụ & Chiết khấu | `/admin/nganh-dich-vu` | `[SAN-04]` + `[SAN-05]` *(chọn nút lá → xem/thêm mốc phí chiết khấu)* |
| | Loại DV & Loại DTQ | `/admin/phan-loai` | `[SAN-03]` *(2 tab: Loại dịch vụ · Loại điểm tham quan)* |
| | Đối tượng vé | `/admin/doi-tuong-ve` | `[SAN-02]` *(bảng `doi_tuong_ve`)* |
| | Ngân hàng & PTTT | `/admin/thanh-toan` | `[SAN-02]` *(2 tab: Ngân hàng · Phương thức thanh toán)* |
| **4. Vận hành & Đối soát** | Hóa đơn & Đối soát KDL | `/admin/hoa-don` | `[SAN-09]` |
| | Sự cố & Hoàn tiền | `/admin/su-co-hoan-tien` | `[SAN-10]` |
| | Mã giảm giá Sàn | `/admin/ma-giam-gia` | `[SAN-08]` |
| | Tra cứu KDL & Khách hàng | `/admin/tai-khoan` | `[SAN-11]` *(2 tab: Khu du lịch · Khách hàng)* |
| **5. Thông báo & Cấu hình** | Hộp thư Sàn | `/admin/thong-bao` *(+ chuông Header)* | `[SAN-12]` |
| | Gửi thông báo / Cảnh báo | `/admin/gui-thong-bao` | `[SAN-13]` |
| | Hồ sơ & Ngân hàng Sàn | `/admin/cau-hinh-san` | `[SAN-01]` |

---

## 1. Tài khoản & Ngân hàng của Sàn

### [SAN-01] Đăng nhập, Cập nhật thông tin Sàn & Tài khoản nhận tiền
- **Actor:** PUBLIC (đăng nhập) / SAN (quản trị)
- **Vị trí giao diện:** Trang ngoài Dashboard (`/admin/dang-nhap`) & `Sidebar > 5. Thông báo & Cấu hình > Hồ sơ & Ngân hàng Sàn (/admin/cau-hinh-san)`
- **Bảng đọc (`READ`):** `santhuongmaidientudulich`, `thongtinnhantien_stmdtdl`, `nganhang`
- **Bảng ghi (`WRITE`):** `santhuongmaidientudulich` (`UPDATE`), `thongtinnhantien_stmdtdl` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Đăng nhập bằng `stmdtdl_email` + mật khẩu; cập nhật `stmdtdl_ten`, `stmdtdl_sdt`, đổi mật khẩu; thêm/sửa/xóa tài khoản ngân hàng nhận tiền của sàn.
- **Điều kiện chặn (Validate):** **Cấm sửa** `stmdtdl_ma` và `stmdtdl_email`; đổi mật khẩu phải nhập đúng mật khẩu hiện tại.
- **Xử lý chính:** Cấp JWT (`role: 'SAN'`, `stmdtdl_ma`); cập nhật thông tin sàn và danh sách `thongtinnhantien_stmdtdl`.
- **Hệ quả kéo theo:** Không có.

---

## 2. Quản lý Danh mục Gốc & Phí chiết khấu

### [SAN-02] Quản lý Đối tượng vé, Ngân hàng & Phương thức thanh toán
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Đối tượng vé (/admin/doi-tuong-ve)` và `Ngân hàng & PTTT (/admin/thanh-toan)` *(2 tab)*
- **Bảng đọc (`READ`):** `doi_tuong_ve`, `nganhang`, `phuongthucthanhtoan`
- **Bảng ghi (`WRITE`):** `doi_tuong_ve` (`INSERT`/`UPDATE`/`DELETE`), `nganhang` (`INSERT`/`UPDATE`/`DELETE`), `phuongthucthanhtoan` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** 3 màn hình danh mục chuẩn (thêm, sửa, xóa, tìm kiếm, phân trang): tên và mô tả (với `doi_tuong_ve`).
- **Điều kiện chặn (Validate):** Tên không được rỗng/trùng; khi xóa nếu đã có dữ liệu tham chiếu (`pg error 23503`) → chặn và báo `409 FK_CONSTRAINT` thân thiện.
- **Xử lý chính:** Tự sinh mã (`dtv_ma`, `nhg_ma`, `pttt_ma`) và thực hiện CRUD tương ứng.
- **Hệ quả kéo theo:** Cung cấp dữ liệu chọn chung cho toàn bộ KDL và Khách hàng.

### [SAN-03] Quản lý Loại dịch vụ (`loaidichvukdl`) & Loại điểm tham quan (`loaidiemthamquan`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Loại DV & Loại DTQ (/admin/phan-loai)` *(2 tab: Loại dịch vụ · Loại điểm tham quan)*
- **Bảng đọc (`READ`):** `loaidichvukdl`, `loaidiemthamquan`, `dichvu_kdl`, `diem_tham_quan`
- **Bảng ghi (`WRITE`):** `loaidichvukdl` (`INSERT`/`UPDATE`/`DELETE`), `loaidiemthamquan` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Thêm/sửa/xóa loại DV và loại DTQ (`ten`, `mota`, tải `icon`); dùng cả khi KDL gửi yêu cầu xin thêm loại mới.
- **Điều kiện chặn (Validate):** Không cho nhập tay cột `*_danhgia` (hệ thống tự khởi tạo `0.0`); chặn xóa `loaidiemthamquan` nếu đang có `diem_tham_quan` tham chiếu (`RESTRICT`).
- **Xử lý chính:** CRUD `loaidichvukdl` (lưu ý khi xóa `loaidichvukdl`, `dichvu_kdl.ldvkql_ma` về `NULL` theo `ON DELETE SET NULL`) và `loaidiemthamquan`.
- **Hệ quả kéo theo:** Không có.

### [SAN-04] Quản lý Cây Ngành dịch vụ (`nganhdichvu`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Ngành dịch vụ & Chiết khấu (/admin/nganh-dich-vu)`
- **Bảng đọc (`READ`):** `nganhdichvu`, `dichvu_kdl`, `diem_tham_quan`, `phichieckhausan`
- **Bảng ghi (`WRITE`):** `nganhdichvu` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Xem dạng cây phân cấp cha–con; thêm ngành gốc (`ndv_ma_cha = NULL`) hoặc ngành con, sửa `ndv_ten`, `ndv_mota`, `ndv_icon`, xóa ngành.
- **Điều kiện chặn (Validate):**
  - Cấm chọn `ndv_ma_cha` tạo chu trình vòng lặp (cha trỏ vào chính mình hoặc hậu duệ của mình)
  - Cấm thêm ngành con vào một ngành lá đang gắn trực tiếp với `dichvu_kdl` / `diem_tham_quan` *(hoặc phải cảnh báo rõ vì ngành đó sẽ hết là nút lá)*
  - Chặn xóa khi đang được `dichvu_kdl`, `diem_tham_quan` hoặc `phichieckhausan` tham chiếu.
- **Xử lý chính:** CRUD cây `nganhdichvu` và đánh dấu rõ những ngành nào đang là **nút lá cuối**.
- **Hệ quả kéo theo:** Quyết định danh sách ngành lá mà KDL được phép chọn khi tạo DV/DTQ.

### [SAN-05] Cấu hình Lịch sử Phí chiết khấu sàn (`phichieckhausan`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Ngành dịch vụ & Chiết khấu (/admin/nganh-dich-vu)` → Chọn **ngành nút lá** → Panel/Hộp thoại **Lịch sử phí chiết khấu**
- **Bảng đọc (`READ`):** `nganhdichvu`, `phichieckhausan`
- **Bảng ghi (`WRITE`):** `phichieckhausan` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn một **ngành dịch vụ lá cuối**, nhập phần trăm chiết khấu mới (`0..100`) và thời điểm bắt đầu áp dụng (`pcks_thoidiem`).
- **Điều kiện chặn (Validate):** `ndv_ma` bắt buộc là **nút lá** (không có ngành con trong `nganhdichvu`); `pcks_phantram` nằm trong `0..100`.
- **Xử lý chính:** Chỉ `INSERT` thêm mốc lịch sử phí mới gắn `(ndv_ma, stmdtdl_ma, pcks_thoidiem)` — cấm sửa/xóa mốc cũ để không làm sai lệch đối soát lịch sử.
- **Hệ quả kéo theo:** Các đơn hàng đặt từ sau `pcks_thoidiem` sẽ tính chiết khấu theo tỷ lệ mới.

---

## 3. Kiểm duyệt Dịch vụ & Điểm tham quan

### [SAN-06] Duyệt / Từ chối / Đình chỉ Dịch vụ (`dichvu_kdl`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 2. Kiểm duyệt > Duyệt Dịch vụ (/admin/duyet-dich-vu)`
- **Bảng đọc (`READ`):** `dichvu_kdl`, `danhmucdv_kdl`, `khudulich`, `hinhanhdvkdl`, `videodvkdl`, `khunggio_dvkdl`, `gia_dvkdl`, `chitiet_tt_duyet_dvkdl`, `trangthaiduyet`
- **Bảng ghi (`WRITE`):** `chitiet_tt_duyet_dvkdl` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Danh sách dịch vụ lọc theo trạng thái (`CHUA_DUYET`, `DA_DUYET`, `DINH_CHI`...), xem chi tiết dịch vụ + giá + ảnh, chọn hành động **Duyệt** (`DA_DUYET`), **Từ chối** (`DA_TU_CHOI`) hoặc **Đình chỉ** (`DINH_CHI`) kèm nội dung lý do.
- **Điều kiện chặn (Validate):** Từ chối hoặc Đình chỉ bắt buộc nhập lý do vào `ct_tt_duyet_dvkdl_noidung`; chỉ duyệt mục đang `CHUA_DUYET`, chỉ đình chỉ mục đang `DA_DUYET`.
- **Xử lý chính:** Trong transaction: `INSERT` dòng trạng thái mới vào `chitiet_tt_duyet_dvkdl`.
- **Hệ quả kéo theo:** Tự động gửi **`thongbao_kdl`** kèm kết quả và lý do cho KDL sở hữu; nếu `DA_DUYET` thì dịch vụ lập tức hiển thị trên trang khách, nếu `DINH_CHI` thì ẩn khỏi trang khách.

### [SAN-07] Duyệt / Từ chối / Đình chỉ Điểm tham quan (`diem_tham_quan`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 2. Kiểm duyệt > Duyệt Điểm tham quan (/admin/duyet-diem-tham-quan)`
- **Bảng đọc (`READ`):** `diem_tham_quan`, `danhmucdiemthamquan`, `khudulich`, `hinhanhdtq`, `videodtq`, `khunggio_dtq`, `giathamquan`, `chitiet_ttd_dtq`, `trangthaiduyet`
- **Bảng ghi (`WRITE`):** `chitiet_ttd_dtq` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Tương tự `[SAN-06]` cho điểm tham quan.
- **Điều kiện chặn (Validate):** Tương tự `[SAN-06]` (Từ chối / Đình chỉ bắt buộc có lý do `ctd_dtq_noidung`).
- **Xử lý chính:** Trong transaction: `INSERT` dòng trạng thái mới vào `chitiet_ttd_dtq`.
- **Hệ quả kéo theo:** Tự động gửi **`thongbao_kdl`** cho KDL sở hữu; cập nhật trạng thái hiển thị công khai trên trang khách.

---

## 4. Voucher Sàn, Giám sát Hóa đơn, Sự cố & Hoàn tiền

### [SAN-08] Quản lý Mã giảm giá của Sàn (`magiamgiasan`)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Mã giảm giá Sàn (/admin/ma-giam-gia)`
- **Bảng đọc (`READ`):** `magiamgiasan`
- **Bảng ghi (`WRITE`):** `magiamgiasan` (`INSERT`/`UPDATE`/`DELETE`), `thongbao_kh` (`INSERT` tùy chọn)
- **Giao diện / Đầu vào:** Thêm/sửa/bật-tắt/xóa mã giảm giá toàn sàn (`mgg_san_ten`, `mgg_san_mota`, ảnh, video, `thoidiembatdau`, `thoidiemketthuc`, `giatridontoithieu`, `soluongconlai`, `phantramgiam`, `trangthai`).
- **Điều kiện chặn (Validate):** `thoidiemketthuc > thoidiembatdau`; `phantramgiam` trong `0..100`; `soluongconlai >= 0`; `giatridontoithieu >= 0`.
- **Xử lý chính:** CRUD `magiamgiasan` gắn `req.auth.stmdtdl_ma`.
- **Hệ quả kéo theo:** `[TODO: chốt có nút tùy chọn bắn thông báo voucher mới vào thongbao_kh hay không]`.

### [SAN-09] Giám sát Hóa đơn toàn sàn & Đối soát KDL
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Hóa đơn & Đối soát KDL (/admin/hoa-don)`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `trangthaidon`, `phuphi_hdkdl`, `phuongthucthanhtoan`, `khudulich`, `khachhang`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`
- **Bảng ghi (`WRITE`):** `chitiettrangthai_hdkdl` (`INSERT` khi cập nhật trạng thái đơn), `hoadonkdltheokdl` (`UPDATE` ghi chú đối soát nếu cần), `thongbao_kh` / `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Lọc đơn theo khoảng thời gian, KDL, khách hàng, trạng thái đơn; xem tổng hợp phí chiết khấu sàn thu được và số tiền thực nhận của từng KDL; cập nhật trạng thái đơn.
- **Điều kiện chặn (Validate):** Chuyển trạng thái đơn phải theo thứ tự hợp lệ của `trangthaidon`.
- **Xử lý chính:** Tổng hợp số liệu đối soát và ghi lịch sử trạng thái mới vào `chitiettrangthai_hdkdl` khi có thao tác cập nhật.
- **Hệ quả kéo theo:** Gửi thông báo cho KH và KDL khi trạng thái hóa đơn thay đổi.

### [SAN-10] Xử lý Yêu cầu sự cố & Lập phiếu Hoàn tiền
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Sự cố & Hoàn tiền (/admin/su-co-hoan-tien)`
- **Bảng đọc (`READ`):** `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`, `hoadonkdltheokdl`, `hoadonkhudulich`, `khachhang`, `khudulich`
- **Bảng ghi (`WRITE`):** `yeucauxulysuco_dtq` (`UPDATE`), `hoantien_kdl` (`INSERT`/`UPDATE`), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Xem chi tiết khiếu nại & ảnh minh chứng của khách; xác nhận xử lý sự cố; lập phiếu hoàn tiền (`ht_kdl_ten`, `ht_kdl_mota`, `ht_kdl_sotienhoan`, tải ảnh chứng từ `ht_kdl_hinhanh`, đánh dấu đã hoàn tiền).
- **Điều kiện chặn (Validate):** `ht_kdl_sotienhoan >= 0` và không vượt quá `hdtkdl_tongtienthanhtoan` của phần KDL bị khiếu nại.
- **Xử lý chính:** Trong transaction: cập nhật `ycxlsc_kdl_trangthaixuly = TRUE`, `ycxlsc_kdl_thoidiemxuly = NOW()`; tạo hoặc cập nhật `hoantien_kdl` (khi hoàn xong đặt `ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()`).
- **Hệ quả kéo theo:** Tự động gửi `thongbao_kh` báo kết quả xử lý / hoàn tiền cho khách hàng và `thongbao_kdl` báo cho KDL liên quan.

---

## 5. Tra cứu Tài khoản & Thông báo Sàn

### [SAN-11] Tra cứu danh sách Khách hàng & Khu du lịch
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Tra cứu KDL & Khách hàng (/admin/tai-khoan)` *(2 tab: Khu du lịch · Khách hàng)*
- **Bảng đọc (`READ`):** `khachhang`, `khudulich`, `dia_chi`, `xa`, `tinh`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Tìm kiếm theo tên, email, SĐT, lọc theo tỉnh/xã, điểm đánh giá, phân trang.
- **Điều kiện chặn (Validate):** Tuyệt đối không trả `kh_matkhau` và `kdl_hashpass`.
- **Xử lý chính:** Truy vấn danh sách kèm thống kê số đơn / số sự cố / điểm đánh giá để phục vụ giám sát & cảnh báo vi phạm.
- **Hệ quả kéo theo:** Không có.

### [SAN-12] Xem hộp thư & đánh dấu đã xem thông báo Sàn (`thongbao_san`)
- **Actor:** SAN
- **Vị trí giao diện:** `Header > Chuông thông báo` & `Sidebar > 5. Thông báo & Cấu hình > Hộp thư Sàn (/admin/thong-bao)`
- **Bảng đọc (`READ`):** `thongbao_san`, `thongbao_san_file`, `thongbao_san_hinh_anh`
- **Bảng ghi (`WRITE`):** `thongbao_san` (`UPDATE tbs_daxem, tbs_thoidiemxem`)
- **Giao diện / Đầu vào:** Xem danh sách thông báo gửi về Sàn (yêu cầu duyệt DV/DTQ mới, yêu cầu thêm danh mục, khiếu nại sự cố, cảnh báo đánh giá thấp...), lọc chưa đọc, phân trang.
- **Điều kiện chặn (Validate):** Chỉ thuộc `req.auth.stmdtdl_ma`.
- **Xử lý chính:** Khi mở đọc chi tiết đặt `tbs_daxem = TRUE`, `tbs_thoidiemxem = NOW()`.
- **Hệ quả kéo theo:** Giảm số đếm thông báo chưa đọc trên thanh Header Admin.

### [SAN-13] Gửi thông báo / cảnh báo chủ động tới KDL hoặc Khách hàng
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 5. Thông báo & Cấu hình > Gửi thông báo / Cảnh báo (/admin/gui-thong-bao)`
- **Bảng đọc (`READ`):** `khudulich`, `khachhang`
- **Bảng ghi (`WRITE`):** `thongbao_kdl` (+ `_file`, `_hinh_anh`) hoặc `thongbao_kh` (+ `_file`, `_hinh_anh`) (`INSERT`)
- **Giao diện / Đầu vào:** Chọn người nhận (1 KDL, nhiều/tất cả KDL, 1 KH hoặc nhiều KH), nhập tiêu đề, nội dung thông báo/cảnh báo vi phạm, tải file và hình ảnh đính kèm.
- **Điều kiện chặn (Validate):** Tiêu đề, nội dung không rỗng; danh sách người nhận hợp lệ; file/ảnh đúng định dạng & dung lượng.
- **Xử lý chính:** Gọi `notificationService` tạo thông báo kèm file & hình ảnh đính kèm trong transaction.
- **Hệ quả kéo theo:** KDL / Khách hàng nhận được thông báo ngay trong hộp thư của họ.
