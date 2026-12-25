# 07 — Chức năng Admin Sàn

> **Lưu ý quan trọng:** Các bảng `tinh`, `xa`, `trangthaiduyet`, `trangthaidon` là **dữ liệu tĩnh nạp sẵn** — **KHÔNG** làm chức năng/giao diện CRUD cho 4 bảng này.
> **Quy tắc mở Tab mới toàn cục:** Ở tất cả các bảng kiểm duyệt, hóa đơn đối soát, sự cố, tra cứu tài khoản và bảng xếp hạng/cảnh báo thống kê của Admin Sàn — mọi vị trí có hiển thị **tên Khu du lịch (`kdl_ten`)**, **tên Dịch vụ (`dvkdl_ten`)** hoặc **tên Điểm tham quan (`dtq_ten`)** khi bấm vào đều phải mở đúng trang chi tiết hiển thị tương ứng (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`) ở **tab mới** (`target="_blank"`, hỗ trợ chế độ Preview quyền Admin Sàn kể cả khi mục chưa `DA_DUYET` hoặc đang `DINH_CHI` để không bao giờ bị lỗi `404`).
> **Cách điền nhanh:** Kiểm tra **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả**. Kiểu dữ liệu cột xem tại `schema_postgresql.sql`.

---

## 0. Bố cục Menu Sidebar Dashboard Admin Sàn (`/admin/*`)

> Trang ngoài Dashboard: `/admin/dang-nhap` (Đăng nhập Admin Sàn).
> Bảng dữ liệu tĩnh `tinh`, `xa`, `trangthaiduyet`, `trangthaidon` **không có mục trên Sidebar**.

| Nhóm trên Sidebar | Mục Menu | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **1. Tổng quan** | Bảng điều khiển | `/admin` | Tóm tắt vận hành nhanh: đơn chờ xác nhận TT, mục chờ duyệt, sự cố chưa xử lý |
| | Thống kê toàn sàn | `/admin/thong-ke` | `[SAN-14]` *(GMV & Hoa hồng chiết khấu Sàn, Xếp hạng Ngành/Tỉnh/KDL/DV/DTQ, Đánh giá & Cảnh báo)* |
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
- **Giao diện / Đầu vào:** Đăng nhập bằng `stmdtdl_email` + mật khẩu; cập nhật `stmdtdl_ten`, `stmdtdl_sdt`, đổi mật khẩu; thêm/sửa/xóa tài khoản ngân hàng nhận tiền của sàn (kèm xem trước mã QR VietQR từ `nhg_bin` + `nhg_logo`).
- **Điều kiện chặn (Validate):** **Cấm sửa** `stmdtdl_ma` và `stmdtdl_email`; đổi mật khẩu phải nhập đúng mật khẩu hiện tại.
- **Xử lý chính:** Cấp JWT (`role: 'SAN'`, `stmdtdl_ma`); cập nhật thông tin sàn và danh sách `thongtinnhantien_stmdtdl`.
- **Hệ quả kéo theo:** Tài khoản nhận tiền của Sàn được dùng để sinh mã QR VietQR khi Khách hàng thanh toán hóa đơn tổng.

---

## 2. Quản lý Danh mục Gốc & Phí chiết khấu

### [SAN-02] Quản lý Đối tượng vé, Ngân hàng & Phương thức thanh toán
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Đối tượng vé (/admin/doi-tuong-ve)` và `Ngân hàng & PTTT (/admin/thanh-toan)` *(2 tab)*
- **Bảng đọc (`READ`):** `doi_tuong_ve`, `nganhang`, `phuongthucthanhtoan`
- **Bảng ghi (`WRITE`):** `doi_tuong_ve` (`INSERT`/`UPDATE`/`DELETE`), `nganhang` (`INSERT`/`UPDATE`/`DELETE`), `phuongthucthanhtoan` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** 3 màn hình danh mục chuẩn (thêm, sửa, xóa, tìm kiếm, phân trang):
  - `doi_tuong_ve`: `dtv_ten`, `dtv_mota` *(dùng cả khi KDL gửi yêu cầu đề xuất thêm đối tượng vé mới)*.
  - `nganhang`: `nhg_ten`, tải/nhập `nhg_logo` và mã BIN Napas/VietQR `nhg_bin` (vd: `970436`).
  - `phuongthucthanhtoan`: `pttt_ten`.
- **Điều kiện chặn (Validate):** Tên không được rỗng/trùng; `nhg_bin` (nếu nhập) đúng định dạng mã BIN ngân hàng; khi xóa nếu đã có dữ liệu tham chiếu (`pg error 23503`) → chặn và báo `409 FK_CONSTRAINT` thân thiện.
- **Xử lý chính:** Tự sinh mã (`dtv_ma`, `nhg_ma`, `pttt_ma`) và thực hiện CRUD tương ứng.
- **Hệ quả kéo theo:** Cung cấp dữ liệu chọn chung cho toàn bộ KDL, Khách hàng và chức năng sinh mã QR VietQR.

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
- **Bảng đọc (`READ`):** `magiamgiasan`, `kho_mggs_kh`
- **Bảng ghi (`WRITE`):** `magiamgiasan` (`INSERT`/`UPDATE`/`DELETE`), `kho_mggs_kh` (`DELETE` khi mã ngừng hiệu lực), `thongbao_kh` (`INSERT`)
- **Giao diện / Đầu vào:** Thêm/sửa/bật-tắt/xóa mã giảm giá toàn sàn (`mgg_san_ten`, `mgg_san_mota`, ảnh, video, `thoidiembatdau`, `thoidiemketthuc`, `giatridontoithieu`, `soluongconlai`, `phantramgiam`, `trangthai`); xem thống kê lượt lưu trong `kho_mggs_kh`.
- **Điều kiện chặn (Validate):** `thoidiemketthuc > thoidiembatdau`; `phantramgiam` trong `0..100`; `soluongconlai >= 0`; `giatridontoithieu >= 0`.
- **Xử lý chính:** CRUD `magiamgiasan` gắn `req.auth.stmdtdl_ma`.
- **Hệ quả kéo theo:** Khi tắt mã (`mgg_san_trangthai = FALSE`) hoặc mã hết hạn → tự động gửi `thongbao_kh` cho các khách hàng đã lưu mã đó rồi xóa khỏi `kho_mggs_kh`; `[TODO: chốt có nút tùy chọn bắn thông báo voucher mới toàn sàn vào thongbao_kh hay không]`.

### [SAN-09] Giám sát Hóa đơn toàn sàn, Xác nhận thanh toán phát hành vé & Đối soát KDL
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Hóa đơn & Đối soát KDL (/admin/hoa-don)`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `phuphi_hdkdl`, `phuongthucthanhtoan`, `khudulich`, `thongtinnhantien_kdl`, `nganhang`, `khachhang`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`
- **Bảng ghi (`WRITE`):** `chitiettrangthai_hdkdl` (`INSERT`), `chitiettrangthai_hdkdl_theokdl` (`INSERT` đồng bộ xuống các KDL con), `ve_dv_kdl` (`INSERT` tự động `ctlt_dvkdl_soluong` vé khi xác nhận `DA_THANH_TOAN`), `ve_dtq_kdl` (`INSERT` tự động `ctlt_dtq_soluong` vé khi xác nhận `DA_THANH_TOAN`), `dvkdl_tonngay` / `dtq_tonngay` / `magiamgiasan` / `magiamgiakhudulich` (`UPDATE` hoàn vé & voucher nếu hủy đơn `CHO_THANH_TOAN` quá 24h), `hoadonkdltheokdl` (`UPDATE` ghi chú đối soát nếu cần), `thongbao_kh` / `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Lọc đơn theo khoảng thời gian, KDL, khách hàng, 4 trạng thái đơn (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `HOAN_THANH`, `DA_HUY`); xem tổng hợp doanh thu & phí chiết khấu tách riêng Dịch vụ (`*_tongtiendichvu`, `*_tongtienchieckhaudv`) và Điểm tham quan (`*_tongtiendiemthamquan`, `*_tongtienchieckhaudtq`), số tiền thực nhận của từng KDL (`hdtkdl_tienkdlthucnhan`), tiến độ check-in từng vé (`ve_dv_kdl`, `ve_dtq_kdl`) và trạng thái từng KDL (`chitiettrangthai_hdkdl_theokdl`); hiển thị mã **QR VietQR đối soát** từ `(nganhang.nhg_bin, thongtinnhantien_kdl, hdtkdl_tienkdlthucnhan)` để quét chuyển tiền cho KDL; bấm **Xác nhận đã nhận tiền thanh toán** (hoặc hủy đơn `CHO_THANH_TOAN` quá hạn 24h).
- **Điều kiện chặn (Validate):** Chỉ xác nhận `DA_THANH_TOAN` cho đơn đang ở `CHO_THANH_TOAN`; chỉ hủy quá hạn thanh toán cho đơn đang `CHO_THANH_TOAN` quá `24 giờ`.
- **Xử lý chính:** Trong 1 DB Transaction khi xác nhận thanh toán: ghi **`DA_THANH_TOAN`** vào `chitiettrangthai_hdkdl`, đồng bộ **`DA_THANH_TOAN`** xuống tất cả `chitiettrangthai_hdkdl_theokdl` của các KDL con, đồng thời **tự động sinh toàn bộ bản ghi vé lẻ** vào `ve_dv_kdl` và `ve_dtq_kdl` (`*_thoidiemcheckin = NULL`). Tổng hợp số liệu đối soát và sinh mã VietQR chuyển tiền đối soát KDL.
- **Hệ quả kéo theo:** Gửi `thongbao_kh` (thông báo thanh toán thành công & phát hành vé điện tử) và `thongbao_kdl` (mở quyền check-in vé cho các KDL trong đơn).

### [SAN-10] Xử lý Yêu cầu sự cố & Lập phiếu Hoàn tiền
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát > Sự cố & Hoàn tiền (/admin/su-co-hoan-tien)`
- **Bảng đọc (`READ`):** `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`, `hoadonkdltheokdl`, `hoadonkhudulich`, `khachhang`, `khudulich`, `nganhang`
- **Bảng ghi (`WRITE`):** `yeucauxulysuco_dtq` (`UPDATE`), `hoantien_kdl` (`INSERT`/`UPDATE`), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Xem chi tiết khiếu nại & ảnh minh chứng của khách; xác nhận xử lý sự cố; lập phiếu hoàn tiền (`ht_kdl_ten`, `ht_kdl_mota`, `ht_kdl_sotienhoan`, hỗ trợ tạo mã **QR VietQR** từ `nganhang.nhg_bin` + tài khoản nhận hoàn để chuyển khoản nhanh, tải ảnh chứng từ `ht_kdl_hinhanh`, đánh dấu đã hoàn tiền).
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
- **Giao diện / Đầu vào:** Xem danh sách thông báo gửi về Sàn (yêu cầu duyệt DV/DTQ mới — bấm vào mở trực tiếp trang kiểm duyệt chi tiết mục đó ở `[SAN-06]`/`[SAN-07]`; yêu cầu thêm danh mục gốc/đối tượng vé; khiếu nại sự cố; cảnh báo đánh giá thấp...), lọc chưa đọc, phân trang.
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

---

## 6. Thống kê & Báo cáo Toàn Sàn

### [SAN-14] Thống kê Doanh thu, Hoa hồng Chiết khấu, Đánh giá & Cảnh báo Chất lượng toàn sàn
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 1. Tổng quan > Thống kê toàn sàn (/admin/thong-ke)`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `khudulich`, `dia_chi`, `xa`, `tinh`, `dichvu_kdl`, `diem_tham_quan`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `nganhdichvu`, `loaidichvukdl`, `loaidiemthamquan`, `magiamgiasan`, `phuphi_hdkdl`, `yeucauxulysuco_dtq`, `hoantien_kdl`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`, `khachhang`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Chọn khoảng thời gian (`tu_ngay`, `den_ngay`), độ mịn biểu đồ (**Ngày / Tháng / Năm**), lọc kết hợp theo Tỉnh/Thành (`tinh`), Ngành dịch vụ (`nganhdichvu`) hoặc Khu du lịch cụ thể; trình bày 3 nhóm thống kê toàn diện:
  1. **Tài chính, Doanh thu GMV & Lợi nhuận ròng của Sàn:** Biểu đồ theo thời gian của tổng giá trị giao dịch GMV tách riêng **Dịch vụ** (`SUM(hd_kdl_tongtiendichvu)`) vs **Điểm tham quan** (`SUM(hd_kdl_tongtiendiemthamquan)`), **Tổng hoa hồng phí chiết khấu Sàn thu được** (`SUM(hd_kdl_tongtienchieckhaudv + hd_kdl_tongtienchieckhaudtq)`), tổng chi phí **Trợ giá mã giảm giá Sàn** (`SUM(hd_kdl_tongtiengiamsan)`), **Doanh thu ròng của Sàn** *(Tổng chiết khấu thu được − Tổng trợ giá mã Sàn)*, tổng tiền đối soát trả các KDL (`SUM(hdtkdl_tienkdlthucnhan)`), tổng phụ phí hủy đơn và tổng tiền hoàn sự cố (`SUM(ht_kdl_sotienhoan)`), cùng cơ cấu đơn 4 trạng thái & tỷ lệ vé check-in toàn sàn.
  2. **Thống kê theo Ngành dịch vụ, Địa phương & Bảng xếp hạng:** Cơ cấu doanh thu & tiền chiết khấu theo **Cây ngành dịch vụ (`nganhdichvu`)**, **Loại DV / Loại DTQ**, **Tỉnh/Thành phố (`tinh`)** và hiệu quả sử dụng **Mã giảm giá Sàn (`magiamgiasan`)**; bảng xếp hạng có phân trang cho **Top Khu du lịch**, **Top Dịch vụ**, **Top Điểm tham quan** theo doanh thu / hoa hồng mang về / số vé bán (`*_luotmua`) / lượt xem (`*_luotxem`) / lượt thích (`*_luotthich`).
  3. **Thống kê Đánh giá toàn sàn & Bảng cảnh báo chất lượng:** Biểu đồ phân bổ điểm sao `1★ → 5★` toàn sàn (tách DV · DTQ · Phục vụ KDL), điểm đánh giá trung bình theo từng Loại dịch vụ (`ldvkql_danhgia`) & Loại điểm tham quan (`ldtq_danhgia`), kèm **Bảng cảnh báo sớm các KDL / Dịch vụ / Điểm tham quan có điểm sao trung bình thấp (`<= 2★`) hoặc phát sinh nhiều phiếu sự cố/khiếu nại (`yeucauxulysuco_dtq`)** để Admin Sàn kịp thời nhắc nhở hoặc đình chỉ.
  - **Tương tác bắt buộc:** Mọi tên Khu du lịch, Dịch vụ và Điểm tham quan xuất hiện trong tất cả bảng xếp hạng và bảng cảnh báo khi bấm vào đều mở đúng trang chi tiết hiển thị tương ứng ở **tab mới** (kèm chế độ Preview quyền Admin Sàn).
- **Điều kiện chặn (Validate):** Chỉ tài khoản `role: 'SAN'` được truy cập; `den_ngay >= tu_ngay`; số liệu doanh thu/chiết khấu chỉ tính trên các hóa đơn đã thanh toán (`DA_THANH_TOAN`, `HOAN_THANH`) và bóc tách riêng phụ phí hủy của đơn `DA_HUY`.
- **Xử lý chính:** Chạy các truy vấn tổng hợp SQL gom nhóm phía server (kết hợp phân trang cho các bảng xếp hạng Top KDL/DV/DTQ và bảng cảnh báo) trên kiểu `NUMERIC(14,2)` chính xác tuyệt đối.
- **Hệ quả kéo theo:** Hỗ trợ Admin Sàn ra quyết định điều chỉnh chính sách chiết khấu ngành, phát hành voucher sàn hoặc chuyển nhanh sang gửi cảnh báo (`[SAN-13]`) / đình chỉ mục vi phạm (`[SAN-06]`, `[SAN-07]`).
