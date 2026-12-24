# 05 — Chức năng Khách hàng & Khách vãng lai

> **Cách điền nhanh:** Với mỗi chức năng, kiểm tra lại **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả** (Giao diện/Đầu vào · Điều kiện chặn · Xử lý chính · Hệ quả kéo theo). Kiểu dữ liệu cột đã có tại `schema_postgresql.sql`.

---

## 0. Bố cục Thanh điều hướng (Header) & Sidebar Tài khoản Khách hàng

> Giao diện Khách hàng dùng `CustomerLayout` (thanh **Header** toàn trang + **Sidebar khu vực Cá nhân `/tai-khoan/*`**).

| Khu vực giao diện | Mục điều hướng | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **Xác thực** | Đăng ký / Đăng nhập | `/dang-ky`, `/dang-nhap` | `[KH-01]`, `[KH-02]` |
| **Header công khai** | Khám phá (KDL · Dịch vụ · Điểm tham quan) | `/`, `/khu-du-lich`, `/dich-vu`, `/diem-tham-quan` | `[KH-04]`, `[KH-05]`, `[KH-06]`, `[KH-07]` |
| | Săn Voucher | `/ma-giam-gia` | `[KH-08]` *(xem & bấm lưu mã)* |
| | Lịch trình của tôi *(icon giỏ lịch trình)* | `/lich-trinh`, `/dat-don/:ltMa` | `[KH-09]`, `[KH-10]`, `[KH-11]`, `[KH-12]` |
| | Chuông thông báo | `/tai-khoan/thong-bao` | `[KH-17]` |
| **Sidebar Cá nhân (`/tai-khoan/*`)** | Hồ sơ & Đổi mật khẩu | `/tai-khoan/ho-so` | `[KH-03]` |
| | Đơn hàng của tôi | `/tai-khoan/don-hang` | `[KH-13]`, `[KH-14]` *(Hủy đơn)*, `[KH-15]` *(Báo sự cố)*, `[KH-16]` *(Đánh giá)*, `[KH-12]` *(Đặt lại)* |
| | Kho Voucher đã lưu | `/tai-khoan/kho-ma` | `[KH-08]` |
| | Yêu thích & KDL đang theo dõi | `/tai-khoan/yeu-thich` | `[KH-06]`, `[KH-07]` |
| | Hộp thư thông báo | `/tai-khoan/thong-bao` | `[KH-17]` |

---

## 1. Tài khoản & Xác thực

### [KH-01] Đăng ký tài khoản khách hàng
- **Actor:** PUBLIC
- **Vị trí giao diện:** Trang xác thực (`/dang-ky`)
- **Bảng đọc (`READ`):** `khachhang` *(kiểm tra trùng SĐT / email)*
- **Bảng ghi (`WRITE`):** `khachhang` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `kh_ten`, `kh_sdt`, mật khẩu *(tùy chọn: `kh_gioitinh`, `kh_ngaysinh`, `kh_email`)*.
- **Điều kiện chặn (Validate):** Trùng `kh_sdt` (hoặc `kh_email` nếu nhập); sai định dạng SĐT / độ dài mật khẩu `[TODO: chốt quy tắc SĐT & mật khẩu]`.
- **Xử lý chính:** Tự sinh `kh_ma`, băm mật khẩu (`bcryptjs`) lưu vào `kh_matkhau`, tạo bản ghi `khachhang`.
- **Hệ quả kéo theo:** Không có.

### [KH-02] Đăng nhập khách hàng
- **Actor:** PUBLIC
- **Vị trí giao diện:** Trang xác thực (`/dang-nhap`)
- **Bảng đọc (`READ`):** `khachhang`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Nhập `kh_sdt` và mật khẩu.
- **Điều kiện chặn (Validate):** Sai SĐT hoặc mật khẩu (trả chung 1 thông báo lỗi); `[TODO: khóa tạm khi đăng nhập sai nhiều lần]`.
- **Xử lý chính:** Đối chiếu `bcrypt.compare` với `kh_matkhau`, ký JWT với `role: 'KH'` và `kh_ma` (ẩn `kh_ma` trên UI, không trả `kh_matkhau`).
- **Hệ quả kéo theo:** Không có.

### [KH-03] Xem & cập nhật hồ sơ cá nhân / Đổi mật khẩu
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Avatar > Sidebar Cá nhân > Hồ sơ & Đổi mật khẩu (/tai-khoan/ho-so)`
- **Bảng đọc (`READ`):** `khachhang`
- **Bảng ghi (`WRITE`):** `khachhang` (`UPDATE`)
- **Giao diện / Đầu vào:** Sửa `kh_ten`, `kh_gioitinh`, `kh_ngaysinh`, `kh_email`; hoặc nhập mật khẩu cũ + mật khẩu mới.
- **Điều kiện chặn (Validate):** Chỉ sửa đúng hồ sơ của `req.auth.kh_ma`; đổi mật khẩu phải khớp mật khẩu cũ; cấm sửa `kh_ma`.
- **Xử lý chính:** Cập nhật thông tin hồ sơ hoặc cập nhật hash mật khẩu mới vào `khachhang`.
- **Hệ quả kéo theo:** Không có.

---

## 2. Khám phá, Tìm kiếm & Tương tác

### [KH-04] Xem danh sách / Tìm kiếm / Lọc KDL, Dịch vụ, Điểm tham quan
- **Actor:** PUBLIC / KH
- **Vị trí giao diện:** `Header > Khám phá (/, /khu-du-lich, /dich-vu, /diem-tham-quan)`
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `dichvu_kdl`, `diem_tham_quan`, `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `gia_dvkdl`, `giathamquan`, `hinhanhgioithieukdl`, `hinhanhdvkdl`, `hinhanhdtq`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Từ khóa tìm kiếm, lọc theo tỉnh/xã, loại DV/DTQ, ngành dịch vụ, khoảng giá, phân trang (`page`, `pageSize`) `[TODO: chốt tiêu chí sắp xếp]`.
- **Điều kiện chặn (Validate):** Chỉ lấy DV/DTQ có trạng thái duyệt mới nhất là **`DA_DUYET`**.
- **Xử lý chính:** Truy vấn phân trang phía server kèm ảnh đại diện, giá hiệu lực thấp nhất và điểm đánh giá.
- **Hệ quả kéo theo:** Không có.

### [KH-05] Xem chi tiết KDL / Dịch vụ / Điểm tham quan
- **Actor:** PUBLIC / KH
- **Vị trí giao diện:** Trang chi tiết (`/khu-du-lich/:id`, `/dich-vu/:id`, `/diem-tham-quan/:id`)
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `hinhanhgioithieukdl`, `videogioithieukdl`, `dichvu_kdl`, `hinhanhdvkdl`, `videodvkdl`, `diem_tham_quan`, `hinhanhdtq`, `videodtq`, `khudichvu`, `kdv_dichvu`, `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`, `doi_tuong_ve`, `gia_dvkdl`, `giathamquan`, `dvkdl_tonngay`, `dtq_tonngay`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`
- **Bảng ghi (`WRITE`):** `dichvu_kdl` (`UPDATE dvkdl_luotxem`) hoặc `diem_tham_quan` (`UPDATE dtq_luotxem`)
- **Giao diện / Đầu vào:** Mở trang chi tiết của 1 KDL, 1 dịch vụ hoặc 1 điểm tham quan.
- **Điều kiện chặn (Validate):** DV/DTQ chưa `DA_DUYET` hoặc bị `DINH_CHI` → trả `404 NOT_FOUND`.
- **Xử lý chính:** Trả thông tin mô tả, album ảnh/video, các khung giờ đang bật (`kgpvkdl_trangthai = TRUE`), bảng giá hiệu lực theo đối tượng vé × khung giờ, tồn vé các ngày tới và danh sách đánh giá (có phân trang).
- **Hệ quả kéo theo:** Tăng `dvkdl_luotxem` hoặc `dtq_luotxem` thêm 1.

### [KH-06] Thích / Bỏ thích Dịch vụ & Điểm tham quan
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Thích** trên thẻ/chi tiết DV & DTQ + `Sidebar Cá nhân > Yêu thích & KDL đang theo dõi (/tai-khoan/yeu-thich)`
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq`, `thich_dvkdl` / `thich_dtq`
- **Bảng ghi (`WRITE`):** `thich_dvkdl` hoặc `thich_dtq` (`INSERT`/`DELETE`), `dichvu_kdl` hoặc `diem_tham_quan` (`UPDATE *_luotthich`)
- **Giao diện / Đầu vào:** Bấm nút Thích / Bỏ thích trên thẻ hoặc trang chi tiết DV/DTQ.
- **Điều kiện chặn (Validate):** Mục phải đang ở trạng thái `DA_DUYET`.
- **Xử lý chính:** Thêm hoặc xóa dòng `(dvkdl_ma/dtq_ma, kh_ma)` trong bảng thích tương ứng.
- **Hệ quả kéo theo:** Đồng bộ lại cột đếm `dvkdl_luotthich` / `dtq_luotthich`.

### [KH-07] Theo dõi / Bỏ theo dõi Khu du lịch
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Theo dõi** trên trang chi tiết KDL + `Sidebar Cá nhân > Yêu thích & KDL đang theo dõi (/tai-khoan/yeu-thich)`
- **Bảng đọc (`READ`):** `khudulich`, `kh_theodoi_kdl`
- **Bảng ghi (`WRITE`):** `kh_theodoi_kdl` (`INSERT`/`DELETE`), `khudulich` (`UPDATE kdl_theodoi`)
- **Giao diện / Đầu vào:** Bấm nút Theo dõi / Bỏ theo dõi trên trang KDL.
- **Điều kiện chặn (Validate):** `kdl_ma` phải tồn tại.
- **Xử lý chính:** Thêm hoặc xóa dòng `(kdl_ma, kh_ma)` trong `kh_theodoi_kdl`.
- **Hệ quả kéo theo:** Cập nhật bộ đếm `khudulich.kdl_theodoi`; khách bắt đầu (hoặc ngừng) nhận `thongbao_kh` tự động từ KDL đó.

### [KH-08] Xem & Lưu mã giảm giá vào kho cá nhân (Sàn & KDL)
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Săn Voucher (/ma-giam-gia)` & `Sidebar Cá nhân > Kho Voucher đã lưu (/tai-khoan/kho-ma)`
- **Bảng đọc (`READ`):** `magiamgiasan`, `magiamgiakhudulich`, `kho_mggs_kh`, `kh_luu_mgg_kdl`
- **Bảng ghi (`WRITE`):** `kho_mggs_kh` hoặc `kh_luu_mgg_kdl` (`INSERT`/`DELETE`)
- **Giao diện / Đầu vào:** Bấm "Lưu mã" trên danh sách voucher của Sàn hoặc của KDL; xem trang "Kho voucher của tôi".
- **Điều kiện chặn (Validate):** Mã phải đang khả dụng (`trangthai = TRUE`, chưa hết hạn, `soluongconlai > 0`); không lưu trùng mã đã có trong kho.
- **Xử lý chính:** Ghi bản ghi vào `kho_mggs_kh` (mã sàn) hoặc `kh_luu_mgg_kdl` (mã KDL).
- **Hệ quả kéo theo:** Không trừ `soluongconlai` lúc lưu vào kho (chỉ trừ thật khi checkout đặt đơn).

---

## 3. Lịch trình (Giỏ hàng) & Đặt đơn (Checkout)

### [KH-09] Tạo, xem, sửa, xóa Lịch trình
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Lịch trình của tôi (/lich-trinh)`
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`
- **Bảng ghi (`WRITE`):** `lichtrinh` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Nhập `lt_ten`, `lt_mota`, `lt_ngaybatdau`, `lt_ngayketthuc`; xem danh sách lịch trình nháp & đã đặt.
- **Điều kiện chặn (Validate):** Phải thuộc đúng `req.auth.kh_ma`; `lt_ngayketthuc >= lt_ngaybatdau` (nếu có); **chặn sửa/xóa** nếu `lt_dadat = TRUE` (`409 CONFLICT`).
- **Xử lý chính:** Tạo mới (`lt_dadat = FALSE`, `lt_thoidiemtao = NOW()`), sửa thông tin chung hoặc xóa lịch trình chưa đặt.
- **Hệ quả kéo theo:** Khi xóa lịch trình chưa đặt, các dòng `chitietlichtrinh_*` tự xóa theo (`ON DELETE CASCADE`).

### [KH-10] Thêm / Sửa / Xóa Dịch vụ & Điểm tham quan trong Lịch trình
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Thêm vào lịch trình** ở trang chi tiết DV/DTQ & màn chi tiết `/lich-trinh/:id`
- **Bảng đọc (`READ`):** `lichtrinh`, `dichvu_kdl`, `diem_tham_quan`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`, `gia_dvkdl`, `giathamquan`, `dvkdl_tonngay`, `dtq_tonngay`
- **Bảng ghi (`WRITE`):** `chitietlichtrinh_dvkdl` hoặc `chitietlichtrinh_dtq` (`INSERT`/`UPDATE`/`DELETE`), `lichtrinh` (`UPDATE lt_thoidiemcapnhat`)
- **Giao diện / Đầu vào:** Chọn lịch trình chưa đặt, chọn đối tượng vé, khung giờ phục vụ, ngày giờ dự kiến đến (`thoidiemdukien`), số lượng vé, ghi chú.
- **Điều kiện chặn (Validate):**
  - Lịch trình thuộc `req.auth.kh_ma` và `lt_dadat = FALSE`
  - DV/DTQ đang `DA_DUYET`, khung giờ đang bật (`kgpvkdl_trangthai = TRUE`) và cặp `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_dvkdl` / `khunggio_dtq`
  - `TIME(thoidiemdukien)` nằm trong khoảng `[kgpvkdl_batdau, kgpvkdl_ketthuc]`
  - `[TODO: có kiểm tra tồn vé sơ bộ ngay lúc thêm vào lịch trình không]`
- **Xử lý chính:** Lấy đơn giá hiệu lực mới nhất từ `gia_dvkdl` / `giathamquan`, tính `thanhtien = soluong * dongia`, ghi vào bảng chi tiết.
- **Hệ quả kéo theo:** Cập nhật `lichtrinh.lt_thoidiemcapnhat = NOW()`.

### [KH-11] Đặt đơn (Checkout) từ Lịch trình
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Lịch trình của tôi (/lich-trinh/:id)` → Nút **Đặt đơn** → Trang thanh toán (`/dat-don/:ltMa`)
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `dichvu_kdl`, `diem_tham_quan`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `nganhdichvu`, `phichieckhausan`, `gia_dvkdl`, `giathamquan`, `phuongthucthanhtoan`, `trangthaidon`
- **Bảng ghi (`WRITE`):** `dvkdl_tonngay` (`UPDATE` khóa dòng), `dtq_tonngay` (`UPDATE` khóa dòng), `magiamgiasan` (`UPDATE` khóa dòng), `magiamgiakhudulich` (`UPDATE` khóa dòng), `chitietlichtrinh_dvkdl` (`UPDATE` chốt giá), `chitietlichtrinh_dtq` (`UPDATE` chốt giá), `hoadonkhudulich` (`INSERT`), `hoadonkdltheokdl` (`INSERT`), `chitiettrangthai_hdkdl` (`INSERT`), `lichtrinh` (`UPDATE lt_dadat = TRUE`), `dichvu_kdl` / `diem_tham_quan` (`UPDATE *_luotmua`), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn lịch trình cần đặt, phương thức thanh toán, mã giảm giá sàn *(tùy chọn)*, mã giảm giá riêng cho từng KDL có trong lịch trình *(tùy chọn)*, ghi chú hóa đơn.
- **Điều kiện chặn (Validate):** Lịch trình rỗng (0 dòng chi tiết), `lt_dadat = TRUE`, tồn vé `(DATE(thoidiemdukien), kgpvkdl_ma, dtv_ma)` không đủ, mã giảm giá hết hạn/hết lượt/chưa đủ giá trị đơn tối thiểu/sai `kdl_ma`.
- **Xử lý chính:** Chạy trong **1 DB Transaction**, sắp xếp khóa tăng dần trước khi `SELECT ... FOR UPDATE`:
  1. Khóa & trừ tồn vé ở `dtq_tonngay` và `dvkdl_tonngay`.
  2. Chốt snapshot `dongia` & `thanhtien` trên 2 bảng chi tiết.
  3. Gom nhóm các dòng chi tiết theo `kdl_ma`, tính chiết khấu theo `phichieckhausan` mới nhất của ngành lá.
  4. Khóa & trừ `magiamgiakhudulich` (theo từng KDL) và `magiamgiasan` (trên đơn tổng).
  5. Tạo `hoadonkhudulich` (`lt_ma UNIQUE`) + các dòng `hoadonkdltheokdl` + dòng trạng thái đầu tiên ở `chitiettrangthai_hdkdl`.
  6. Đặt `lichtrinh.lt_dadat = TRUE` (khóa vĩnh viễn lịch trình & chi tiết).
- **Hệ quả kéo theo:** Tăng `dvkdl_luotmua` / `dtq_luotmua`; tự động gửi `thongbao_kh` cho khách và `thongbao_kdl` cho từng KDL có mặt trong đơn.

### [KH-12] Nhân bản (Clone) Lịch trình cũ để đặt lại
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Nhân bản / Đặt lại** trong `/lich-trinh` và `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang)`
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `gia_dvkdl`, `giathamquan`
- **Bảng ghi (`WRITE`):** `lichtrinh` (`INSERT`), `chitietlichtrinh_dvkdl` (`INSERT`), `chitietlichtrinh_dtq` (`INSERT`)
- **Giao diện / Đầu vào:** Bấm "Đặt lại / Nhân bản lịch trình" từ một lịch trình hoặc hóa đơn cũ (kể cả đơn đã hủy), chọn ngày dự kiến mới.
- **Điều kiện chặn (Validate):** Lịch trình gốc phải thuộc `req.auth.kh_ma`.
- **Xử lý chính:** Tạo bản ghi `lichtrinh` mới (`lt_dadat = FALSE`) và sao chép các dòng DV/DTQ còn đang hoạt động kèm giá hiệu lực hiện hành.
- **Hệ quả kéo theo:** Lịch trình cũ và hóa đơn cũ giữ nguyên tuyệt đối không bị ảnh hưởng.

---

## 4. Hóa đơn, Hủy đơn, Sự cố & Đánh giá

### [KH-13] Xem lịch sử & chi tiết Hóa đơn
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang)`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `khudulich`, `chitiettrangthai_hdkdl`, `trangthaidon`, `phuphi_hdkdl`, `phuongthucthanhtoan`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `dichvu_kdl`, `diem_tham_quan`, `khunggiophucvu`, `doi_tuong_ve`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Lọc theo trạng thái đơn, khoảng ngày, phân trang; mở xem chi tiết 1 hóa đơn.
- **Điều kiện chặn (Validate):** Chỉ được xem hóa đơn có `kh_ma = req.auth.kh_ma`.
- **Xử lý chính:** Hiển thị tổng tiền hóa đơn, phần tách theo từng KDL, danh sách vé/khung giờ, phụ phí và lịch sử trạng thái đơn.
- **Hệ quả kéo theo:** Không có.

### [KH-14] Hủy đơn hàng
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Hủy đơn**
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `phuphihuydonkdl`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`
- **Bảng ghi (`WRITE`):** `phuphi_hdkdl` (`INSERT`), `hoadonkdltheokdl` (`UPDATE`), `hoadonkhudulich` (`UPDATE`), `dvkdl_tonngay` (`UPDATE` hoàn vé), `dtq_tonngay` (`UPDATE` hoàn vé), `chitiettrangthai_hdkdl` (`INSERT`), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn hóa đơn muốn hủy, nhập lý do hủy.
- **Điều kiện chặn (Validate):** Hóa đơn thuộc `req.auth.kh_ma`; trạng thái hiện tại cho phép hủy; thời điểm hiện tại chưa vượt quá `thoidiem_thanh_toan + pphd_kdl_thoigiandoi (giờ)` `[TODO: chốt hủy toàn đơn hay hủy lẻ từng KDL]`.
- **Xử lý chính:** Trong transaction: tra bản ghi `phuphihuydonkdl` có `pphd_kdl_thoigian` gần nhất trước lúc hủy của từng KDL, ghi `phuphi_hdkdl`, hoàn lại số lượng vé vào `*_tonngay`, ghi trạng thái Đã hủy vào `chitiettrangthai_hdkdl`.
- **Hệ quả kéo theo:** Gửi `thongbao_kh` xác nhận hủy và `thongbao_kdl` báo cho các KDL liên quan.

### [KH-15] Gửi yêu cầu xử lý sự cố & Theo dõi hoàn tiền
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Báo sự cố / Khiếu nại** (theo từng KDL)
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`
- **Bảng ghi (`WRITE`):** `yeucauxulysuco_dtq` (`INSERT`), `minhchungsuco_ha_kdl` (`INSERT`), `thongbao_san` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn KDL cần khiếu nại trong hóa đơn của mình, nhập tiêu đề (`ycxlsc_kdl_ten`), mô tả sự cố, tải lên các hình ảnh minh chứng.
- **Điều kiện chặn (Validate):** Cặp `(hd_kdl_ma, kdl_ma)` tồn tại trong `hoadonkdltheokdl` và hóa đơn thuộc `req.auth.kh_ma`; file ảnh hợp lệ.
- **Xử lý chính:** Trong transaction: tạo `yeucauxulysuco_dtq` (`ycxlsc_kdl_trangthaixuly = FALSE`, `ycxlsc_kdl_thoidiemlap = NOW()`) và lưu danh sách ảnh vào `minhchungsuco_ha_kdl`.
- **Hệ quả kéo theo:** Tự động gửi `thongbao_san` cho Admin sàn và `thongbao_kdl` cho KDL bị phản ánh.

### [KH-16] Đánh giá Dịch vụ / Điểm tham quan / Phục vụ KDL
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Đánh giá** (khi đơn đã hoàn thành)
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `dichvu_kdl`, `diem_tham_quan`
- **Bảng ghi (`WRITE`):** `danhgiakdl` / `danhgiadiemthamquan` / `danhgiaphucvukdl` (`INSERT`), `khudulich` (`UPDATE kdl_danhgia`), `loaidichvukdl` (`UPDATE ldvkql_danhgia`), `loaidiemthamquan` (`UPDATE ldtq_danhgia`)
- **Giao diện / Đầu vào:** Từ hóa đơn đã hoàn thành, chọn số sao (`1..5`), viết nhận xét, tải ảnh/video đính kèm cho từng DV, DTQ hoặc chất lượng phục vụ KDL.
- **Điều kiện chặn (Validate):**
  - Hóa đơn thuộc `req.auth.kh_ma` và đã ở trạng thái Đã thanh toán / Hoàn thành `[TODO: chốt mã trạng thái]`
  - `dvkdl_ma` phải có trong `chitietlichtrinh_dvkdl` của đơn; `dtq_ma` phải có trong `chitietlichtrinh_dtq` của đơn; `(hd_kdl_ma, kdl_ma)` phải có trong `hoadonkdltheokdl`
  - Không đánh giá trùng 2 lần cho cùng 1 mục trong cùng 1 hóa đơn.
- **Xử lý chính:** Lưu nhận xét vào bảng đánh giá tương ứng trong transaction.
- **Hệ quả kéo theo:** Tính lại điểm trung bình `kdl_danhgia`, `ldvkql_danhgia`, `ldtq_danhgia` `[TODO: chốt công thức tính trung bình]`.

---

## 5. Thông báo Khách hàng

### [KH-17] Xem hộp thư & đánh dấu đã xem thông báo
- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Chuông thông báo` & `Sidebar Cá nhân > Hộp thư thông báo (/tai-khoan/thong-bao)`
- **Bảng đọc (`READ`):** `thongbao_kh`, `thongbao_kh_file`, `thongbao_kh_hinh_anh`
- **Bảng ghi (`WRITE`):** `thongbao_kh` (`UPDATE tbkh_daxem, tbkh_thoidiemxem`)
- **Giao diện / Đầu vào:** Xem danh sách thông báo (lọc tất cả / chưa đọc, phân trang), mở đọc chi tiết hoặc bấm "Đánh dấu tất cả đã đọc".
- **Điều kiện chặn (Validate):** Chỉ đọc/cập nhật thông báo có `kh_ma = req.auth.kh_ma`.
- **Xử lý chính:** Trả nội dung thông báo kèm danh sách file (`thongbao_kh_file`) và ảnh sắp theo `tbkhh_thutu` (`thongbao_kh_hinh_anh`); đặt `tbkh_daxem = TRUE`, `tbkh_thoidiemxem = NOW()` khi mở xem.
- **Hệ quả kéo theo:** Cập nhật số lượng thông báo chưa đọc trên thanh Header.
