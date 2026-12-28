# 07 — Chức năng Admin Sàn

> **Lưu ý quan trọng:** Năm bảng `tinh`, `xa`, `trangthaiduyet`, `trangthaidon`, `phuongthucthanhtoan` là **dữ liệu tĩnh nạp sẵn** (`phuongthucthanhtoan` hiện chỉ có phương thức duy nhất `THANH_TOAN_QR` — Thanh toán bằng mã QR) — **KHÔNG** làm chức năng/giao diện CRUD cho 5 bảng này.
> **Quy tắc mở Tab mới toàn cục:** Ở tất cả các bảng kiểm duyệt, hóa đơn đối soát, sự cố, tra cứu tài khoản và bảng xếp hạng/cảnh báo thống kê của Admin Sàn — mọi vị trí có hiển thị **tên Khu du lịch (`kdl_ten`)**, **tên Dịch vụ (`dvkdl_ten`)** hoặc **tên Điểm tham quan (`dtq_ten`)** khi bấm vào đều phải mở đúng trang chi tiết hiển thị tương ứng (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`) ở **tab mới** (`target="_blank"`, hỗ trợ chế độ Preview quyền Admin Sàn kể cả khi mục chưa `DA_DUYET` hoặc đang `DINH_CHI` để không bao giờ bị lỗi `404`).
> **Cách điền nhanh:** Kiểm tra **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả**. Kiểu dữ liệu cột xem tại `schema_postgresql.sql`.

---

## 0. Bố cục Menu Sidebar Dashboard Admin Sàn (`/admin/*`)

> Trang ngoài Dashboard: `/admin/dang-nhap` (Đăng nhập Admin Sàn).
> Bảng dữ liệu tĩnh `tinh`, `xa`, `trangthaiduyet`, `trangthaidon`, `phuongthucthanhtoan` **không có mục trên Sidebar**.

| Nhóm trên Sidebar | Mục Menu | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **1. Tổng quan** | Bảng điều khiển | `/admin` | Tóm tắt vận hành nhanh: mục chờ duyệt, sự cố chưa xử lý, công nợ trợ giá & phí sàn |
| | Thống kê toàn sàn | `/admin/thong-ke` | `[SAN-14]` *(GMV & Hoa hồng chiết khấu Sàn, Xếp hạng Ngành/Tỉnh/KDL/DV/DTQ, Đánh giá & Cảnh báo)* |
| **2. Kiểm duyệt** | Duyệt Dịch vụ | `/admin/duyet-dich-vu` | `[SAN-06]` |
| | Duyệt Điểm tham quan | `/admin/duyet-diem-tham-quan` | `[SAN-07]` |
| **3. Danh mục gốc & Phí** | Ngành dịch vụ & Chiết khấu | `/admin/nganh-dich-vu` | `[SAN-04]` + `[SAN-05]` *(chọn nút lá → xem/thêm mốc phí chiết khấu)* |
| | Loại DV & Loại DTQ | `/admin/phan-loai` | `[SAN-03]` *(2 tab: Loại dịch vụ · Loại điểm tham quan)* |
| | Đối tượng vé | `/admin/doi-tuong-ve` | `[SAN-02]` *(bảng `doi_tuong_ve`)* |
| | Danh mục Ngân hàng | `/admin/ngan-hang` | `[SAN-02]` *(bảng `nganhang` kèm logo & mã BIN VietQR)* |
| **4. Vận hành & Đối soát SePay** | Hóa đơn & Nhật ký SePay | `/admin/hoa-don` | `[SAN-09]` *(giám sát hóa đơn, phí sàn KDL nộp & log Webhook SePay)* |
| | Trả trợ giá Giảm giá Sàn | `/admin/tro-gia-kdl` | `[SAN-15]` *(gộp đơn quét VietQR chuyển trả tiền đã giảm cho KDL qua SePay)* |
| | Sự cố & Hoàn tiền | `/admin/su-co-hoan-tien` | `[SAN-10]` |
| | Mã giảm giá Sàn | `/admin/ma-giam-gia` | `[SAN-08]` |
| | Tra cứu KDL & Khách hàng | `/admin/tai-khoan` | `[SAN-11]` *(2 tab: Khu du lịch · Khách hàng)* |
| **5. Thông báo & Cấu hình** | Hộp thư Sàn | `/admin/thong-bao` *(+ chuông Header)* | `[SAN-12]` |
| | Gửi thông báo / Cảnh báo | `/admin/gui-thong-bao` | `[SAN-13]` |
| | Hồ sơ & Ngân hàng Sàn | `/admin/cau-hinh-san` | `[SAN-01]` |

---

## 1. Tài khoản & Ngân hàng của Sàn

### [SAN-01] Đăng nhập, Cập nhật thông tin Sàn & Cấu hình tự động nhận tiền SePay
- **Actor:** PUBLIC (đăng nhập) / SAN (quản trị)
- **Vị trí giao diện:** Trang ngoài Dashboard (`/admin/dang-nhap`) & `Sidebar > 5. Thông báo & Cấu hình > Hồ sơ & Ngân hàng Sàn (/admin/cau-hinh-san)`
- **Bảng đọc (`READ`):** `santhuongmaidientudulich`, `thongtinnhantien_stmdtdl`, `nganhang`
- **Bảng ghi (`WRITE`):** `santhuongmaidientudulich` (`UPDATE`), `thongtinnhantien_stmdtdl` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Đăng nhập bằng `stmdtdl_email` + mật khẩu; cập nhật `stmdtdl_ten`, `stmdtdl_sdt` (`10 chữ số` đầu `0`), đổi mật khẩu (`>= 8 ký tự` gồm chữ & số); thêm/sửa/xóa tài khoản ngân hàng nhận tiền của Sàn (`thongtinnhantien_stmdtdl`, kèm xem trước mã QR VietQR từ `nhg_bin` + `nhg_logo`). Trên mỗi tài khoản nhận tiền của Sàn tích hợp khung **"Cấu hình tự động nhận tiền (SePay)"** đồng bộ chuẩn giao diện với KDL:
  1. **`1. Đường link Webhook của bạn`:** Ô read-only hiển thị `https://<domain>/api/public/webhooks/sepay/<ttnt_stmdtdl_webhook_token>` kèm nút **`Copy Link`** để Admin Sàn dán lên trang SePay của Sàn.
  2. **`2. Mã bảo mật (Webhook Secret)`:** Ô chỉ ghi (`WRITE_ONLY`) nhập Secret Key trong mục Bảo mật của webhook SePay *(tuyệt đối không hiển thị lại hay trả mã đầy đủ ra API)*. Nếu đã lưu secret thì hiện placeholder `"Đã lưu secret — để trống nếu không đổi"` và dòng trạng thái màu xanh `"✔ Đã lưu chuỗi bạn nhập vào lúc HH:mm:ss DD/MM/YYYY. Chỉ nhập khi bạn muốn đổi secret mới."` (từ `ttnt_stmdtdl_thoidiemluusecret`).
  3. Nút **`Lưu toàn bộ thông tin`**.
- **Điều kiện chặn (Validate):** **Cấm sửa** `stmdtdl_ma` và `stmdtdl_email`; đổi mật khẩu phải nhập đúng mật khẩu hiện tại; **chỉ cho phép bật `ttnt_stmdtdl_macdinh = TRUE` khi tài khoản đó đã cấu hình `ttnt_stmdtdl_webhook_secret IS NOT NULL`** (mỗi thời điểm Sàn có tối đa 1 tài khoản mặc định); chặn xóa tài khoản đang gắn phiếu `phieutattoanphisan`; đăng nhập sai `5 lần` liên tiếp khóa tạm `15 phút` trên RAM server (`429 RATE_LIMITED`).
- **Xử lý chính:** Cấp JWT (`role: 'SAN'`, `stmdtdl_ma`); khi tạo tài khoản mới tự sinh `ttnt_stmdtdl_webhook_token` duy nhất; khi cập nhật nếu ô `webhook_secret` để trống thì giữ nguyên secret cũ, nếu nhập mới thì lưu và cập nhật `ttnt_stmdtdl_thoidiemluusecret = NOW()`.
- **Hệ quả kéo theo:** Tài khoản mặc định của Sàn được dùng để sinh mã QR VietQR khi các Khu du lịch tất toán phí chiết khấu sàn tự động qua SePay (`[KDL-19]`).

---

## 2. Quản lý Danh mục Gốc & Phí chiết khấu

### [SAN-02] Quản lý Đối tượng vé & Danh mục Ngân hàng VietQR
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 3. Danh mục gốc & Phí > Đối tượng vé (/admin/doi-tuong-ve)` và `Danh mục Ngân hàng (/admin/ngan-hang)`
- **Bảng đọc (`READ`):** `doi_tuong_ve`, `nganhang`
- **Bảng ghi (`WRITE`):** `doi_tuong_ve` (`INSERT`/`UPDATE`/`DELETE`), `nganhang` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** 2 màn hình danh mục chuẩn (thêm, sửa, xóa, tìm kiếm, phân trang; riêng `phuongthucthanhtoan` là bảng dữ liệu tĩnh nạp sẵn `THANH_TOAN_QR` nên không có UI CRUD):
  - `doi_tuong_ve`: `dtv_ten`, `dtv_mota` *(dùng cả khi KDL gửi yêu cầu đề xuất thêm đối tượng vé mới)*.
  - `nganhang`: `nhg_ten`, tải/nhập `nhg_logo` và mã BIN Napas/VietQR `nhg_bin` (vd: `970436`).
- **Điều kiện chặn (Validate):** Tên không được rỗng/trùng; `nhg_bin` (nếu nhập) đúng định dạng mã BIN ngân hàng; khi xóa nếu đã có dữ liệu tham chiếu (`pg error 23503`) → chặn và báo `409 FK_CONSTRAINT` thân thiện.
- **Xử lý chính:** Tự sinh mã (`dtv_ma`, `nhg_ma`) và thực hiện CRUD tương ứng.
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
- **Bảng ghi (`WRITE`):** `phichieckhausan` (`INSERT`; `UPDATE`/`DELETE` **chỉ** cho mốc chưa hiệu lực), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn một **ngành dịch vụ lá cuối**, nhập phần trăm chiết khấu mới (`0..100`) và chọn **Áp dụng ngay** hoặc **Hẹn ngày** (`pcks_thoidiem`, tối thiểu sau 24 giờ, giờ Việt Nam). Hộp thoại hiển thị trước số KDL/DV/DTQ sẽ nhận thông báo.
- **Điều kiện chặn (Validate):** `ndv_ma` bắt buộc là **nút lá** (không có ngành con trong `nganhdichvu`); `pcks_phantram` nằm trong `0..100`; `pcks_thoidiem` có giá trị phải `>= NOW() + 24h`, không nhận mốc quá khứ (`422`).
- **Xem biểu phí theo thời điểm (`NC-02`):** Header trang có **bộ chọn ngày–giờ (giờ Việt Nam)**, mặc định rỗng = xem **mức đang áp dụng** tại `NOW()` của server. Chọn mốc khác sẽ gọi `GET /api/san/nganh-dich-vu?tai_thoi_diem=…` và `GET .../chiec-khau?tai_thoi_diem=…`: mỗi ngành hiển thị mốc mới nhất `<= mốc xem` (màu xanh = đang áp dụng, cam = chỉ có hiệu lực tại mốc tương lai, “Chưa có phí tại mốc này” nếu trước mốc đầu). Ở chế độ này **chỉ tra cứu**: khóa thêm/sửa/hủy mốc phí và hiện banner “Chuyển về hiện tại để chỉnh sửa”; `trang_thai` của mốc vẫn tính theo `NOW()` thật để không cấp sai quyền sửa.
- **Xử lý chính:** `INSERT` mốc mới gắn `(ndv_ma, stmdtdl_ma, pcks_thoidiem)`; cho **sửa/hủy mốc chưa hiệu lực** (`pcks_thoidiem > NOW()`), còn **mốc đã áp dụng là bất biến** để không làm sai lệch đối soát. Trong **cùng transaction**, gửi một `thongbao_kdl` cho mỗi KDL đang có DV/DTQ thuộc ngành (kèm danh sách sản phẩm bị ảnh hưởng).
- **Hệ quả kéo theo:** Mọi nơi tra cứu phí (công khai, KDL, checkout, đơn hàng) chỉ dùng mốc `pcks_thoidiem <= NOW()`; mốc hẹn không rò vào trước hạn. Đơn hàng tạo trước thời điểm áp dụng giữ nguyên số liệu chiết khấu đã lưu.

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
- **Giao diện / Đầu vào:** Thêm/sửa/bật-tắt/xóa mã giảm giá toàn sàn (`mgg_san_ten`, `mgg_san_mota`, ảnh, video, `thoidiembatdau`, `thoidiemketthuc`, `giatridontoithieu`, `soluongconlai`, `phantramgiam`, `trangthai`), kèm **hộp kiểm tùy chọn *"Gửi thông báo voucher mới tới toàn bộ khách hàng"***; xem thống kê lượt lưu trong `kho_mggs_kh`.
- **Điều kiện chặn (Validate):** `thoidiemketthuc > thoidiembatdau`; `phantramgiam` trong `0..100`; `soluongconlai >= 0`; `giatridontoithieu >= 0`.
- **Xử lý chính:** CRUD `magiamgiasan` gắn `req.auth.stmdtdl_ma`.
- **Hệ quả kéo theo:** Nếu Admin Sàn tích chọn gửi thông báo khi tạo/mở mã → batch `INSERT INTO thongbao_kh ... SELECT ... FROM khachhang`; khi tắt mã (`mgg_san_trangthai = FALSE`) hoặc mã hết hạn → tự động gửi `thongbao_kh` cho các khách hàng đã lưu mã đó rồi xóa khỏi `kho_mggs_kh`.

### [SAN-09] Giám sát Hóa đơn toàn sàn, Phí sàn KDL tất toán & Nhật ký Webhook SePay
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát SePay > Hóa đơn & Nhật ký SePay (/admin/hoa-don)` *(3 tab: Hóa đơn toàn sàn · Phiếu KDL tất toán phí sàn · Nhật ký giao dịch SePay)*
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `phieutattoanphisan`, `phieutrogiagiamgiasan`, `giaodich_sepay`, `phuphi_hdkdl`, `phuongthucthanhtoan`, `khudulich`, `nganhang`, `khachhang`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`
- **Bảng ghi (`WRITE`):** Không ghi tay trạng thái thanh toán _(toàn bộ đối soát tiền vào của đơn hàng, phí sàn & trợ giá do SePay Webhook thực hiện tự động; tiến trình tự hủy đơn `CHO_THANH_TOAN` quá 24h chạy tự động; hoàn tiền cho Khách hàng xử lý tại `[SAN-10]`)_
- **Giao diện / Đầu vào:** Lọc đơn theo khoảng thời gian, KDL, khách hàng, 4 trạng thái đơn (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `HOAN_THANH`, `DA_HUY`), trạng thái tất toán phí sàn (`pttps_ma`) và trạng thái trả trợ giá (`pttg_ma`); xem chi tiết doanh thu & phí chiết khấu tách riêng Dịch vụ / Điểm tham quan, tiến độ check-in từng vé (`ve_dv_kdl`, `ve_dtq_kdl`); tra cứu bảng `giaodich_sepay` (lọc khớp thành công / lệch số tiền) để giám sát minh bạch mọi dòng tiền tự động.
- **Điều kiện chặn (Validate):** Chỉ tài khoản `role: 'SAN'` được truy cập.
- **Xử lý chính:** Truy vấn phân trang hóa đơn toàn sàn, danh sách `phieutattoanphisan` các KDL đã/đang nộp về Sàn và nhật ký `giaodich_sepay` theo thời gian thực.
- **Hệ quả kéo theo:** Không có.

### [SAN-15] Thanh toán tiền Trợ giá Mã giảm giá Sàn cho Khu du lịch (SePay tự động)
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát SePay > Trả trợ giá Giảm giá Sàn (/admin/tro-gia-kdl)`
- **Bảng đọc (`READ`):** `hoadonkdltheokdl`, `chitiettrangthai_hdkdl_theokdl`, `phieutrogiagiamgiasan`, `khudulich`, `thongtinnhantien_kdl`, `nganhang`, `giaodich_sepay`
- **Bảng ghi (`WRITE`):** `phieutrogiagiamgiasan` (`INSERT`, `DELETE` nếu chưa chuyển khoản), `hoadonkdltheokdl` (`UPDATE pttg_ma`)
- **Giao diện / Đầu vào:** Chọn một Khu du lịch đang có các phần đơn `hoadonkdltheokdl` đã đạt `HOAN_THANH`, phát sinh `hdtkdl_tongtiengiamsan > 0` và chưa lập phiếu trả trợ giá (`pttg_ma IS NULL`). Admin Sàn tích chọn **1 đơn hoặc gộp nhiều đơn của KDL đó** → bấm *"Tạo phiếu trả trợ giá & Sinh mã VietQR"* → hiển thị mã **QR VietQR** từ tài khoản nhận tiền mặc định có Webhook SePay của KDL (`thongtinnhantien_kdl`) với tổng số tiền `pttg_tongtien = SUM(hdtkdl_tongtiengiamsan)` và nội dung chứa `pttg_ma` (vd `PTTG000001`). **Quy tắc tài khoản thụ hưởng (chốt Gói 5C):** phiếu PTTG luôn lấy tài khoản nhận tiền SePay mặc định của KDL tại thời điểm lập phiếu và lưu cố định `(nhg_ma, kdl_ma, ttnt_kdl_sotaikhoan)` trên phiếu để đối soát webhook; không có bảng ánh xạ tài khoản thụ hưởng theo từng đơn/khách.
- **Điều kiện chặn (Validate):** Các dòng đơn được gom phải thuộc cùng 1 `kdl_ma`, đã đạt `HOAN_THANH`, `hdtkdl_tongtiengiamsan > 0` và `pttg_ma IS NULL`; KDL phải có tài khoản nhận tiền mặc định đã lưu Webhook Secret; chỉ cho hủy phiếu khi `pttg_trangthai = FALSE`; chọn rỗng hoặc dòng không đủ điều kiện trả `422`, trạng thái không cho phép trả `409`.
- **Xử lý chính:** Tạo bản ghi `phieutrogiagiamgiasan` (`pttg_trangthai = FALSE`) gắn `req.auth.stmdtdl_ma` và cập nhật `pttg_ma` trên các dòng `hoadonkdltheokdl` trong 1 transaction. Ngay khi Admin Sàn quét VietQR chuyển tiền vào tài khoản KDL, **SePay bắn Webhook tự động** → ghi `giaodich_sepay`, khớp `pttg_ma`, đúng tài khoản nhận tiền đã lưu trên phiếu & số tiền → **tự động bật `pttg_trangthai = TRUE`, `pttg_thoidiemthanhtoan = NOW()`**.
- **Hệ quả kéo theo:** Tự động gửi `thongbao_kdl` báo cho KDL đã nhận tiền trợ giá Voucher Sàn và `thongbao_san` lưu xác nhận hoàn tất.

### [SAN-10] Xử lý Yêu cầu sự cố, Quản lý Phiếu hoàn tiền Khách hàng & Phân xử khiếu nại nhận tiền
- **Actor:** SAN
- **Vị trí giao diện:** `Sidebar > 4. Vận hành & Đối soát SePay > Sự cố & Hoàn tiền (/admin/su-co-hoan-tien)` *(2 tab: Yêu cầu xử lý sự cố · Danh sách Phiếu hoàn tiền & Khiếu nại chưa nhận tiền)*
- **Bảng đọc (`READ`):** `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`, `thongtinnhantien_kh`, `hoadonkdltheokdl`, `hoadonkhudulich`, `khachhang`, `khudulich`, `nganhang`
- **Bảng ghi (`WRITE`):** `yeucauxulysuco_dtq` (`UPDATE`), `hoantien_kdl` (`INSERT`, `UPDATE` lưu minh chứng hoặc chốt phân xử), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:**
  1. **Thẩm định sự cố & Lập phiếu hoàn (`CHO_CHUYEN_TIEN`):** Xem chi tiết khiếu nại, ảnh minh chứng sự cố `minhchungsuco_ha_kdl` và tài khoản nhận tiền hoàn `thongtinnhantien_kh` khách đã chọn; duyệt hoặc từ chối xử lý sự cố; nếu chấp thuận hoàn tiền thì tạo phiếu `hoantien_kdl` (`ht_kdl_ten`, `ht_kdl_mota`, `ht_kdl_sotienhoan`).
  2. **Giám sát hoàn tiền Khách hàng (cả sự cố & tiền thừa hủy đơn — không qua SePay) & Lưu minh chứng khi can thiệp:** Xem toàn bộ phiếu `hoantien_kdl` theo 4 trạng thái (`CHO_CHUYEN_TIEN`, `CHO_KHACH_XAC_NHAN`, `KHIEU_NAI_CHUA_NHAN`, `DA_HOAN_TIEN`). Mặc định KDL quét VietQR của `thongtinnhantien_kh` và tải ảnh minh chứng tại `[KDL-14]`; trường hợp Admin Sàn trực tiếp chuyển hoàn thay thì Sàn cũng mở được VietQR của khách và tải lên ảnh biên lai (`ht_kdl_hinhanh`, `ht_kdl_ghichuchuyen`, `ht_kdl_nguoichuyen = 'SAN'`) → chuyển sang `'CHO_KHACH_XAC_NHAN'`.
  3. **Phân xử khi Khách bấm "Khiếu nại chưa nhận được tiền" (`KHIEU_NAI_CHUA_NHAN`):** Đối chiếu ảnh biên lai `ht_kdl_hinhanh` người chuyển đã tải lên với `ht_kdl_lydokhieunai` của khách → chọn **"Xác nhận biên lai hợp lệ (Chốt Đã hoàn tiền)"** hoặc **"Yêu cầu KDL chuyển lại & cập nhật minh chứng mới"**.
- **Điều kiện chặn (Validate):** `ht_kdl_sotienhoan > 0` và tổng tiền hoàn không vượt quá `hdtkdl_tongtienthanhtoan` của phần KDL liên quan; lưu minh chứng bắt buộc có ảnh `ht_kdl_hinhanh`; thao tác phân xử chỉ áp dụng trên phiếu đang ở `'KHIEU_NAI_CHUA_NHAN'`.
- **Xử lý chính:** Trong transaction: (1) khi duyệt sự cố cập nhật `ycxlsc_kdl_trangthaixuly = TRUE`, `ycxlsc_kdl_thoidiemxuly = NOW()` và tạo `hoantien_kdl` (`ht_kdl_trangthai = 'CHO_CHUYEN_TIEN'`, `ht_kdl_trangthaihoantien = FALSE`); (2) khi Sàn lưu minh chứng chuyển tiền thì đặt `ht_kdl_nguoichuyen = 'SAN'`, `ht_kdl_thoidiemchuyen = NOW()`, `ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN'`; (3) khi phân xử chốt hoàn tất thì đặt `ht_kdl_trangthai = 'DA_HOAN_TIEN'`, `ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()`.
- **Hệ quả kéo theo:** Tự động gửi `thongbao_kdl` và `thongbao_kh` tương ứng ở từng bước (yêu cầu KDL chuyển hoàn, báo khách kiểm tra biên lai & bấm **"Xác nhận đã nhận tiền"**, hoặc thông báo kết quả phân xử khiếu nại).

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
- **Tải dần (cuộn):** Hộp thư cuộn tới đâu tải tới đó qua `GET /san/thong-bao?page=…&pageSize=…`; footer cho chọn số dòng (12/24/48) và nhảy tới trang bất kỳ. Đánh dấu đã đọc cập nhật tại chỗ, không nạp lại cả trang.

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
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `phieutattoanphisan`, `phieutrogiagiamgiasan`, `giaodich_sepay`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `khudulich`, `dia_chi`, `xa`, `tinh`, `dichvu_kdl`, `diem_tham_quan`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `nganhdichvu`, `loaidichvukdl`, `loaidiemthamquan`, `magiamgiasan`, `phuphi_hdkdl`, `yeucauxulysuco_dtq`, `hoantien_kdl`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`, `khachhang`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Chọn khoảng thời gian (`tu_ngay`, `den_ngay`), độ mịn biểu đồ (**Ngày / Tháng / Năm**), lọc kết hợp theo Tỉnh/Thành (`tinh`), Ngành dịch vụ (`nganhdichvu`) hoặc Khu du lịch cụ thể; trình bày 3 nhóm thống kê toàn diện:
  1. **Tài chính, Doanh thu GMV & Lợi nhuận ròng của Sàn:** Biểu đồ theo thời gian của tổng giá trị giao dịch GMV tách riêng **Dịch vụ** (`SUM(hd_kdl_tongtiendichvu)`) vs **Điểm tham quan** (`SUM(hd_kdl_tongtiendiemthamquan)`), **Tổng hoa hồng phí chiết khấu Sàn thu được** (`SUM(hd_kdl_tongtienchieckhaudv + hd_kdl_tongtienchieckhaudtq)`), tổng chi phí **Trợ giá mã giảm giá Sàn** (`SUM(hd_kdl_tongtiengiamsan)`), **Doanh thu ròng của Sàn** *(Tổng chiết khấu thu được − Tổng trợ giá mã Sàn)*, tổng tiền đối soát trả các KDL (`SUM(hdtkdl_tienkdlthucnhan)`), tổng phụ phí hủy đơn và tổng tiền hoàn sự cố (`SUM(ht_kdl_sotienhoan)`), cùng cơ cấu đơn 4 trạng thái & tỷ lệ vé check-in toàn sàn.
  2. **Thống kê theo Ngành dịch vụ, Địa phương & Bảng xếp hạng:** Cơ cấu doanh thu & tiền chiết khấu theo **Cây ngành dịch vụ (`nganhdichvu`)**, **Loại DV / Loại DTQ**, **Tỉnh/Thành phố (`tinh`)** và hiệu quả sử dụng **Mã giảm giá Sàn (`magiamgiasan`)**; bảng xếp hạng có phân trang cho **Top Khu du lịch**, **Top Dịch vụ**, **Top Điểm tham quan** theo doanh thu / hoa hồng mang về / số vé bán (`*_luotmua`) / lượt xem (`*_luotxem`) / lượt thích (`*_luotthich`).
  3. **Thống kê Đánh giá toàn sàn & Bảng cảnh báo chất lượng:** Biểu đồ phân bổ điểm sao `1★ → 5★` toàn sàn (tách DV · DTQ · Phục vụ KDL), điểm đánh giá trung bình theo từng Loại dịch vụ (`ldvkql_danhgia`) & Loại điểm tham quan (`ldtq_danhgia`), kèm **Bảng cảnh báo sớm các KDL / Dịch vụ / Điểm tham quan có điểm sao trung bình thấp (`<= 2★`) hoặc phát sinh nhiều phiếu sự cố/khiếu nại (`yeucauxulysuco_dtq`)** để Admin Sàn kịp thời nhắc nhở hoặc đình chỉ.
  - **Tương tác bắt buộc:** Mọi tên Khu du lịch, Dịch vụ và Điểm tham quan xuất hiện trong tất cả bảng xếp hạng và bảng cảnh báo khi bấm vào đều mở đúng trang chi tiết hiển thị tương ứng ở **tab mới** (kèm chế độ Preview quyền Admin Sàn).
- **Điều kiện chặn (Validate):** Chỉ tài khoản `role: 'SAN'` được truy cập; `den_ngay >= tu_ngay`; số liệu doanh thu/chiết khấu chỉ tính trên các hóa đơn đã thanh toán (`DA_THANH_TOAN`, `HOAN_THANH`) và bóc tách riêng phụ phí hủy của đơn `DA_HUY`.
- **Xử lý chính:** Chạy các truy vấn tổng hợp SQL gom nhóm phía server (kết hợp phân trang cho các bảng xếp hạng Top KDL/DV/DTQ và bảng cảnh báo) trên kiểu `NUMERIC(14,2)` chính xác tuyệt đối.
- **Hệ quả kéo theo:** Hỗ trợ Admin Sàn ra quyết định điều chỉnh chính sách chiết khấu ngành, phát hành voucher sàn hoặc chuyển nhanh sang gửi cảnh báo (`[SAN-13]`) / đình chỉ mục vi phạm (`[SAN-06]`, `[SAN-07]`).
