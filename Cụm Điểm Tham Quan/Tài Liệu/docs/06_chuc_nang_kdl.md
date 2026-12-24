# 06 — Chức năng Khu du lịch (KDL)

> **Nguyên tắc bắt buộc:** Mọi chức năng của KDL chỉ lấy `kdl_ma` từ JWT (`req.auth.kdl_ma`), không bao giờ tin `kdl_ma` từ client.
> **Cách điền nhanh:** Kiểm tra **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả**. Kiểu dữ liệu cột xem tại `schema_postgresql.sql`.

---

## 0. Bố cục Menu Sidebar Dashboard Khu du lịch (`/kdl/*`)

> Các trang ngoài Dashboard: `/kdl/dang-nhap` (Đăng nhập KDL) · `/kdl/dang-ky` (Đăng ký đối tác KDL `[KDL-01]`).

| Nhóm trên Sidebar | Mục Menu | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **1. Tổng quan** | Bảng điều khiển | `/kdl` | Thống kê nhanh đơn mới, doanh thu, đánh giá, thông báo chưa đọc |
| **2. Cấu hình KDL** | Khu dịch vụ | `/kdl/khu-dich-vu` | `[KDL-03]` |
| | Danh mục DV & DTQ | `/kdl/danh-muc` | `[KDL-04]` *(2 tab: Danh mục Dịch vụ · Danh mục Điểm tham quan)* |
| | Khung giờ phục vụ | `/kdl/khung-gio` | `[KDL-05]` |
| | Chính sách phí hủy | `/kdl/phi-huy` | `[KDL-13]` |
| **3. Sản phẩm & Tồn vé** | Dịch vụ | `/kdl/dich-vu` | `[KDL-06]` + `[KDL-08]` *(nút Gửi duyệt)* + `[KDL-09]`, `[KDL-10]` *(hộp thoại Giá & Tồn vé)* |
| | Điểm tham quan | `/kdl/diem-tham-quan` | `[KDL-07]` + `[KDL-08]` *(nút Gửi duyệt)* + `[KDL-09]`, `[KDL-10]` *(hộp thoại Giá & Tồn vé)* |
| | Đề xuất danh mục lên Sàn | `/kdl/de-xuat-danh-muc` | `[KDL-11]` *(kèm nút mở nhanh ngay trong form tạo DV/DTQ)* |
| **4. Kinh doanh & CSKH** | Đơn hàng & Đối soát | `/kdl/don-hang` | `[KDL-14]` |
| | Mã giảm giá KDL | `/kdl/ma-giam-gia` | `[KDL-12]` |
| | Đánh giá & Phản hồi | `/kdl/danh-gia` | `[KDL-15]` *(3 tab: Dịch vụ · Điểm tham quan · Phục vụ)* |
| | Gửi thông báo khách theo dõi | `/kdl/thong-bao-khach` | `[KDL-17]` |
| **5. Hộp thư & Hồ sơ** | Hộp thư thông báo | `/kdl/thong-bao` *(+ chuông Header)* | `[KDL-16]` |
| | Hồ sơ & Ngân hàng KDL | `/kdl/ho-so` | `[KDL-02]` *(3 tab: Hồ sơ & Địa chỉ · Ảnh & Video · Tài khoản nhận tiền)* |

---

## 1. Tài khoản & Hồ sơ Khu du lịch

### [KDL-01] Đăng ký tài khoản Khu du lịch
- **Actor:** PUBLIC
- **Vị trí giao diện:** Trang ngoài Dashboard (`/kdl/dang-ky`)
- **Bảng đọc (`READ`):** `khudulich` *(kiểm tra trùng email)*, `xa`, `tinh`
- **Bảng ghi (`WRITE`):** `dia_chi` (`INSERT`), `khudulich` (`INSERT`), `hinhanhgioithieukdl` (`INSERT`), `videogioithieukdl` (`INSERT` nếu có)
- **Giao diện / Đầu vào:** Nhập `kdl_ten`, `kdl_mota`, ảnh đại diện, `kdl_email`, mật khẩu, chọn tỉnh/xã + nhập `dc_mota`, `dc_gps`, tải lên **ít nhất 1** ảnh giới thiệu *(video không bắt buộc)*.
- **Điều kiện chặn (Validate):** Trùng `kdl_email`; thiếu ảnh giới thiệu (< 1 ảnh); `xa_ma` không tồn tại.
- **Xử lý chính:** Trong 1 transaction: sinh `dc_ma` tạo `dia_chi` → sinh `kdl_ma`, băm `kdl_hashpass`, đặt `kdl_danhgia = 0.0`, `kdl_theodoi = 0` tạo `khudulich` → lưu các dòng `hinhanhgioithieukdl` (và `videogioithieukdl`).
- **Hệ quả kéo theo:** `[TODO: tài khoản KDL mới đăng ký dùng được ngay hay cần Admin sàn duyệt?]`.

### [KDL-02] Đăng nhập, Cập nhật hồ sơ, Media giới thiệu & Tài khoản nhận tiền
- **Actor:** PUBLIC (đăng nhập) / KDL (quản lý hồ sơ)
- **Vị trí giao diện:** Trang ngoài Dashboard (`/kdl/dang-nhap`) & `Sidebar > 5. Hộp thư & Hồ sơ > Hồ sơ & Ngân hàng KDL (/kdl/ho-so)` *(3 tab)*
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `hinhanhgioithieukdl`, `videogioithieukdl`, `thongtinnhantien_kdl`, `nganhang`
- **Bảng ghi (`WRITE`):** `khudulich` (`UPDATE`), `dia_chi` (`UPDATE`), `hinhanhgioithieukdl` (`INSERT`/`UPDATE`/`DELETE`), `videogioithieukdl` (`INSERT`/`UPDATE`/`DELETE`), `thongtinnhantien_kdl` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Đăng nhập bằng `kdl_email` + mật khẩu; sửa thông tin giới thiệu, địa chỉ, album ảnh/video, danh sách số tài khoản ngân hàng nhận tiền đối soát.
- **Điều kiện chặn (Validate):** **Cấm sửa** `kdl_ma` và `kdl_email`; không cho xóa hết ảnh giới thiệu (phải luôn còn `>= 1` ảnh trong `hinhanhgioithieukdl`).
- **Xử lý chính:** Cấp JWT (`role: 'KDL'`, `kdl_ma`) khi đăng nhập; cập nhật hồ sơ, media và tài khoản nhận tiền thuộc `req.auth.kdl_ma`.
- **Hệ quả kéo theo:** Xóa file ảnh/video cũ trên ổ đĩa khi KDL thay hoặc xóa media.

---

## 2. Cấu hình nội bộ của KDL

### [KDL-03] Quản lý Khu dịch vụ (`khudichvu`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Khu dịch vụ (/kdl/khu-dich-vu)`
- **Bảng đọc (`READ`):** `khudichvu`, `diem_tham_quan`, `kdv_dichvu`
- **Bảng ghi (`WRITE`):** `khudichvu` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Thêm/sửa/xóa khu vực nội bộ (vd: Khu ẩm thực, Khu vui chơi cảm giác mạnh, Khu nghỉ dưỡng): `kdv_ten`, `kdv_mota`.
- **Điều kiện chặn (Validate):** Chỉ thao tác trên `khudichvu` có `kdl_ma = req.auth.kdl_ma`; chặn xóa (`409 FK_CONSTRAINT`) nếu đang có `diem_tham_quan` gắn vào.
- **Xử lý chính:** CRUD `khudichvu` gắn `kdl_ma` từ token.
- **Hệ quả kéo theo:** Không có.

### [KDL-04] Quản lý Danh mục Dịch vụ & Danh mục Điểm tham quan
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Danh mục DV & DTQ (/kdl/danh-muc)` *(2 tab: Danh mục DV · Danh mục DTQ)*
- **Bảng đọc (`READ`):** `danhmucdv_kdl`, `danhmucdiemthamquan`, `dichvu_kdl`, `diem_tham_quan`
- **Bảng ghi (`WRITE`):** `danhmucdv_kdl` (`INSERT`/`UPDATE`/`DELETE`), `danhmucdiemthamquan` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Thêm/sửa/xóa danh mục phân loại riêng của KDL (`ten`, `mota`, tải `icon`).
- **Điều kiện chặn (Validate):** Cô lập theo `req.auth.kdl_ma`; chặn xóa khi danh mục đang chứa dịch vụ hoặc điểm tham quan (`409 FK_CONSTRAINT`).
- **Xử lý chính:** CRUD `danhmucdv_kdl` và `danhmucdiemthamquan`.
- **Hệ quả kéo theo:** Không có.

### [KDL-05] Quản lý Khung giờ phục vụ (`khunggiophucvu`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Khung giờ phục vụ (/kdl/khung-gio)`
- **Bảng đọc (`READ`):** `khunggiophucvu`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`
- **Bảng ghi (`WRITE`):** `khunggiophucvu` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Tạo/sửa/bật-tắt ca phục vụ (`kgpvkdl_ten`, `kgpvkdl_batdau`, `kgpvkdl_ketthuc`, `kgpvkdl_mota`, `kgpvkdl_trangthai`).
- **Điều kiện chặn (Validate):** Cô lập theo `req.auth.kdl_ma`; `[TODO: cấm hay cho phép ca qua đêm ketthuc < batdau]`; **cấm xóa cứng** khi khung giờ đã phát sinh trong giá/tồn/lịch trình (hướng dẫn KDL gạt `kgpvkdl_trangthai = FALSE`).
- **Xử lý chính:** Tạo mới (mặc định `kgpvkdl_trangthai = TRUE`), cập nhật thông tin hoặc bật/tắt trạng thái hoạt động của ca.
- **Hệ quả kéo theo:** Ca bị tắt (`FALSE`) sẽ ẩn khỏi màn chọn khung giờ đặt mới của khách hàng nhưng vẫn giữ nguyên dữ liệu lịch sử.

---

## 3. Dịch vụ, Điểm tham quan, Giá & Tồn vé

### [KDL-06] Quản lý Dịch vụ (`dichvu_kdl`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ (/kdl/dich-vu)`
- **Bảng đọc (`READ`):** `dichvu_kdl`, `danhmucdv_kdl`, `loaidichvukdl`, `nganhdichvu`, `khudichvu`, `khunggiophucvu`, `chitiet_tt_duyet_dvkdl`
- **Bảng ghi (`WRITE`):** `dichvu_kdl` (`INSERT`/`UPDATE`/`DELETE`), `kdv_dichvu` (`INSERT`/`DELETE`), `khunggio_dvkdl` (`INSERT`/`DELETE`), `hinhanhdvkdl` (`INSERT`/`UPDATE`/`DELETE`), `videodvkdl` (`INSERT`/`UPDATE`/`DELETE`), `chitiet_tt_duyet_dvkdl` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `dvkdl_ten`, `dvkdl_mota`, `dvkdl_sovetoidatrongngay`, chọn `dmdvkdl_ma`, `ldvkql_ma` *(tùy chọn)*, `ndv_ma`, tích chọn nhiều `khudichvu`, tích chọn nhiều `khunggiophucvu`, tải album ảnh/video.
- **Điều kiện chặn (Validate):**
  - `dmdvkdl_ma`, mọi `kdv_ma` và mọi `kgpvkdl_ma` phải thuộc `req.auth.kdl_ma`
  - `ndv_ma` bắt buộc là **ngành lá cuối** (không có ngành con)
  - Không xóa cứng nếu đã có trong lịch trình/đánh giá.
- **Xử lý chính:** Trong transaction: khi tạo mới tự sinh `dvkdl_ma`, đặt `luotxem = luotthich = luotmua = 0`, gắn `kdv_dichvu` + `khunggio_dvkdl` + media, và ghi dòng đầu tiên vào `chitiet_tt_duyet_dvkdl` với mã `CHUA_GUI_DUYET`.
- **Hệ quả kéo theo:** `[TODO: nếu sửa dịch vụ đang DA_DUYET thì tự chuyển về CHUA_DUYET để sàn duyệt lại hay giữ nguyên?]`.

### [KDL-07] Quản lý Điểm tham quan (`diem_tham_quan`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Điểm tham quan (/kdl/diem-tham-quan)`
- **Bảng đọc (`READ`):** `diem_tham_quan`, `danhmucdiemthamquan`, `loaidiemthamquan`, `nganhdichvu`, `khudichvu`, `khunggiophucvu`, `chitiet_ttd_dtq`
- **Bảng ghi (`WRITE`):** `diem_tham_quan` (`INSERT`/`UPDATE`/`DELETE`), `khunggio_dtq` (`INSERT`/`DELETE`), `hinhanhdtq` (`INSERT`/`UPDATE`/`DELETE`), `videodtq` (`INSERT`/`UPDATE`/`DELETE`), `chitiet_ttd_dtq` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `dtq_ten`, `dtq_mota`, `dtq_sovetoidatrongngay`, chọn `dmdtq_ma`, `kdv_ma`, `ldtq_ma`, `ndv_ma`, tích chọn các `khunggiophucvu`, tải album ảnh/video.
- **Điều kiện chặn (Validate):** `dmdtq_ma`, `kdv_ma`, mọi `kgpvkdl_ma` phải thuộc `req.auth.kdl_ma`; `ndv_ma` bắt buộc là **ngành lá cuối**.
- **Xử lý chính:** Trong transaction: tạo/cập nhật `diem_tham_quan` (khi tạo đặt các bộ đếm = 0), gắn `khunggio_dtq` + media, ghi trạng thái đầu tiên `CHUA_GUI_DUYET` vào `chitiet_ttd_dtq`.
- **Hệ quả kéo theo:** Tương tự `[KDL-06]`.

### [KDL-08] Gửi yêu cầu duyệt Dịch vụ / Điểm tham quan
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ (/kdl/dich-vu)` và `Điểm tham quan (/kdl/diem-tham-quan)` → Nút thao tác **Gửi duyệt** trên từng dòng
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `danhmucdv_kdl` / `danhmucdiemthamquan`, `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq`, `khunggio_dvkdl` / `khunggio_dtq`, `gia_dvkdl` / `giathamquan`, `hinhanhdvkdl` / `hinhanhdtq`, `santhuongmaidientudulich`
- **Bảng ghi (`WRITE`):** `chitiet_tt_duyet_dvkdl` hoặc `chitiet_ttd_dtq` (`INSERT`), `thongbao_san` (`INSERT`)
- **Giao diện / Đầu vào:** Bấm nút "Gửi duyệt" trên dịch vụ hoặc điểm tham quan, kèm ghi chú (nếu có).
- **Điều kiện chặn (Validate):** Mục thuộc `req.auth.kdl_ma`; trạng thái hiện tại là `CHUA_GUI_DUYET` hoặc `DA_TU_CHOI` (hoặc `DINH_CHI` xin mở lại); đã cấu hình ít nhất 1 khung giờ, 1 mức giá và 1 hình ảnh.
- **Xử lý chính:** Ghi dòng lịch sử mới với trạng thái `CHUA_DUYET` và thời điểm hiện tại.
- **Hệ quả kéo theo:** Tự động gửi `thongbao_san` cho Admin sàn biết có mục mới chờ duyệt.

### [KDL-09] Cấu hình Bảng giá theo Đối tượng vé & Khung giờ (`gia_dvkdl`, `giathamquan`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ` và `Điểm tham quan` → Nút/Hộp thoại **Bảng giá theo ca & đối tượng vé**
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl` / `khunggio_dtq`, `gia_dvkdl` / `giathamquan`
- **Bảng ghi (`WRITE`):** `gia_dvkdl` hoặc `giathamquan` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn DV/DTQ, chọn đối tượng vé (`dtv_ma`), chọn khung giờ (`kgpvkdl_ma`), nhập mức giá mới và thời điểm bắt đầu áp dụng.
- **Điều kiện chặn (Validate):** DV/DTQ và khung giờ thuộc `req.auth.kdl_ma`; cặp `(DV/DTQ, khung giờ)` đã được bật ở bảng nối `khunggio_*`; `gia >= 0`.
- **Xử lý chính:** Chỉ `INSERT` thêm mốc giá mới theo thời điểm (không `UPDATE` đè lịch sử giá cũ để bảo toàn đối chiếu).
- **Hệ quả kéo theo:** Các lượt thêm vào lịch trình từ mốc áp dụng trở đi lấy mức giá mới; các hóa đơn đã chốt trước đó không bị đổi giá.

### [KDL-10] Quản lý Tồn vé theo Ngày & Khung giờ (`dvkdl_tonngay`, `dtq_tonngay`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ` và `Điểm tham quan` → Nút/Hộp thoại **Tồn vé theo ngày & khung giờ**
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl` / `khunggio_dtq`, `dvkdl_tonngay` / `dtq_tonngay`
- **Bảng ghi (`WRITE`):** `dvkdl_tonngay` hoặc `dtq_tonngay` (`INSERT`/`UPDATE`)
- **Giao diện / Đầu vào:** Khởi tạo nhanh tồn vé cho khoảng ngày sắp tới (theo đối tượng vé × khung giờ) hoặc điều chỉnh số vé tồn thực tế của từng ngày.
- **Điều kiện chặn (Validate):** Thuộc `req.auth.kdl_ma`; `soluongton >= 0`; không sửa cột snapshot `sovetoidatrongngay` của những ngày đã tạo trước đó.
- **Xử lý chính:** Khi tạo dòng ngày mới, copy `sovetoidatrongngay` từ `dichvu_kdl` / `diem_tham_quan` xuống và đặt `soluongton`.
- **Hệ quả kéo theo:** Quyết định số lượng vé tối đa khách hàng có thể checkout ở từng ca trong ngày.

### [KDL-11] Gửi yêu cầu đề xuất thêm Loại DV / Loại DTQ / Ngành dịch vụ mới
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Đề xuất danh mục lên Sàn (/kdl/de-xuat-danh-muc)` *(kèm nút mở nhanh trong form tạo DV/DTQ)*
- **Bảng đọc (`READ`):** `santhuongmaidientudulich`, `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu`
- **Bảng ghi (`WRITE`):** `thongbao_san` (`INSERT`), `thongbao_san_file` / `thongbao_san_hinh_anh` (`INSERT` nếu có đính kèm)
- **Giao diện / Đầu vào:** Chọn nhóm danh mục muốn xin thêm (Loại DV / Loại DTQ / Ngành dịch vụ), nhập tên đề xuất, mô tả và tài liệu/ảnh minh họa.
- **Điều kiện chặn (Validate):** Tiêu đề và nội dung đề xuất không được rỗng.
- **Xử lý chính:** Tạo thông báo trong `thongbao_san` gửi tới Admin sàn.
- **Hệ quả kéo theo:** Admin sàn nhận thông báo để xem xét thêm vào danh mục gốc.

---

## 4. Khuyến mãi, Chính sách Phí hủy, Đơn hàng & Đánh giá

### [KDL-12] Quản lý Mã giảm giá của KDL (`magiamgiakhudulich`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Mã giảm giá KDL (/kdl/ma-giam-gia)`
- **Bảng đọc (`READ`):** `magiamgiakhudulich`, `kh_theodoi_kdl`
- **Bảng ghi (`WRITE`):** `magiamgiakhudulich` (`INSERT`/`UPDATE`/`DELETE`), `thongbao_kh` (`INSERT` hàng loạt), `thongbao_kh_hinh_anh` (`INSERT` nếu có ảnh voucher)
- **Giao diện / Đầu vào:** Tạo/sửa/bật-tắt voucher của KDL (`mgg_kdl_ten`, `mgg_kdl_mota`, ảnh, `thoigianbatdau`, `thoigianketthuc`, `soluongconlai`, `phantram`, `sotiengiamtoidamoilan`, `trangthai`).
- **Điều kiện chặn (Validate):** Cô lập theo `req.auth.kdl_ma`; `thoigianketthuc > thoigianbatdau`; `phantram` trong `0..100`; `soluongconlai >= 0`.
- **Xử lý chính:** Lưu hoặc cập nhật bản ghi `magiamgiakhudulich`.
- **Hệ quả kéo theo:** Khi tạo mới hoặc cập nhật mở lại mã giảm giá → **tự động gửi batch `thongbao_kh`** tới toàn bộ khách hàng đang theo dõi KDL trong `kh_theodoi_kdl`.

### [KDL-13] Cấu hình Chính sách Phí hủy đơn (`phuphihuydonkdl`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Chính sách phí hủy (/kdl/phi-huy)`
- **Bảng đọc (`READ`):** `phuphihuydonkdl`
- **Bảng ghi (`WRITE`):** `phuphihuydonkdl` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập tên chính sách, mô tả, mốc hiệu lực (`pphd_kdl_thoigian`), phần trăm phí hủy (`0..100`) và số giờ còn được phép hủy sau khi thanh toán (`pphd_kdl_thoigiandoi`).
- **Điều kiện chặn (Validate):** `phantram` trong `0..100`, `thoigiandoi >= 0`.
- **Xử lý chính:** Chỉ `INSERT` thêm bản ghi mốc chính sách mới (không xóa/ghi đè mốc cũ vì hệ thống tra theo mốc gần nhất trước thời điểm hủy).
- **Hệ quả kéo theo:** Áp dụng cho các lượt hủy đơn phát sinh từ sau `pphd_kdl_thoigian`.

### [KDL-14] Xem Đơn hàng thuộc KDL, Doanh thu đối soát & Sự cố liên quan
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Đơn hàng & Đối soát (/kdl/don-hang)`
- **Bảng đọc (`READ`):** `hoadonkdltheokdl`, `hoadonkhudulich`, `khachhang`, `chitiettrangthai_hdkdl`, `trangthaidon`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `dichvu_kdl`, `diem_tham_quan`, `phuphi_hdkdl`, `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`
- **Bảng ghi (`WRITE`):** Không ghi *(hoặc cập nhật xử lý sự cố nếu chốt KDL được quyền xử lý)*
- **Giao diện / Đầu vào:** Lọc đơn theo khoảng ngày, trạng thái đơn, phân trang; mở xem chi tiết phần vé thuộc KDL mình và các phiếu sự cố/hoàn tiền.
- **Điều kiện chặn (Validate):** Chỉ truy vấn `hoadonkdltheokdl` có `kdl_ma = req.auth.kdl_ma` (không lộ phần vé/doanh thu của KDL khác trong cùng hóa đơn tổng!).
- **Xử lý chính:** Trả danh sách & chi tiết doanh thu dịch vụ, tiền chiết khấu sàn, giảm giá KDL, phụ phí, `hdtkdl_tienkdlthucnhan` và chi tiết vé khách đặt tại KDL.
- **Hệ quả kéo theo:** Không có.

### [KDL-15] Xem & Phản hồi Đánh giá của Khách hàng
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Đánh giá & Phản hồi (/kdl/danh-gia)` *(3 tab: Dịch vụ · Điểm tham quan · Phục vụ)*
- **Bảng đọc (`READ`):** `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`, `dichvu_kdl`, `diem_tham_quan`, `hoadonkdltheokdl`
- **Bảng ghi (`WRITE`):** `danhgiakdl` hoặc `danhgiadiemthamquan` hoặc `danhgiaphucvukdl` (`UPDATE *_noidungphanhoi, *_thoidiemphanhoi`)
- **Giao diện / Đầu vào:** Lọc đánh giá theo loại (DV / DTQ / Phục vụ), số sao, trạng thái đã/chưa phản hồi; nhập nội dung phản hồi.
- **Điều kiện chặn (Validate):** Đánh giá phải thuộc đúng DV/DTQ/KDL của `req.auth.kdl_ma`; không cho sửa sao/nội dung gốc của khách.
- **Xử lý chính:** Ghi `*_noidungphanhoi` và đặt `*_thoidiemphanhoi = NOW()`.
- **Hệ quả kéo theo:** Hiển thị công khai phản hồi của KDL ngay dưới đánh giá của khách.

---

## 5. Thông báo KDL & Chăm sóc Khách theo dõi

### [KDL-16] Xem hộp thư & đánh dấu đã xem thông báo (`thongbao_kdl`)
- **Actor:** KDL
- **Vị trí giao diện:** `Header > Chuông thông báo` & `Sidebar > 5. Hộp thư & Hồ sơ > Hộp thư thông báo (/kdl/thong-bao)`
- **Bảng đọc (`READ`):** `thongbao_kdl`, `thongbao_kdl_file`, `thongbao_kdl_hinh_anh`
- **Bảng ghi (`WRITE`):** `thongbao_kdl` (`UPDATE tbkdl_daxem, tbkdl_thoidiemxem`)
- **Giao diện / Đầu vào:** Xem danh sách thông báo từ Sàn & hệ thống (phân trang, lọc chưa đọc), mở xem chi tiết kèm file/ảnh đính kèm.
- **Điều kiện chặn (Validate):** Chỉ đọc/cập nhật thông báo có `kdl_ma = req.auth.kdl_ma`.
- **Xử lý chính:** Khi mở xem đặt `tbkdl_daxem = TRUE`, `tbkdl_thoidiemxem = NOW()`.
- **Hệ quả kéo theo:** Giảm số đếm thông báo chưa đọc trên giao diện KDL.

### [KDL-17] Gửi thông báo chủ động cho nhóm Khách hàng đang theo dõi
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Gửi thông báo khách theo dõi (/kdl/thong-bao-khach)`
- **Bảng đọc (`READ`):** `kh_theodoi_kdl`, `hoadonkdltheokdl`, `hoadonkhudulich`
- **Bảng ghi (`WRITE`):** `thongbao_kh` (`INSERT` batch), `thongbao_kh_file` (`INSERT`), `thongbao_kh_hinh_anh` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn tập khách nhận (tất cả người đang theo dõi KDL, hoặc người đang theo dõi **và** đã mua dịch vụ của KDL trong N ngày qua), nhập tiêu đề, nội dung, tải file/ảnh đính kèm.
- **Điều kiện chặn (Validate):** Tập khách nhận bắt buộc phải nằm trong `kh_theodoi_kdl` của chính `req.auth.kdl_ma` (cấm spam khách không theo dõi).
- **Xử lý chính:** Lọc danh sách `kh_ma` thỏa điều kiện rồi batch `INSERT` vào `thongbao_kh` (+ file/ảnh đính kèm) qua `notificationService`.
- **Hệ quả kéo theo:** Các khách hàng trong nhóm nhận được thông báo mới trong hộp thư cá nhân.
