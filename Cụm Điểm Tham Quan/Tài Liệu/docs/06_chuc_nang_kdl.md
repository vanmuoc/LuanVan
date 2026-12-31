# 06 — Chức năng Khu du lịch (KDL)

> **Nguyên tắc bắt buộc:** Mọi chức năng của KDL chỉ lấy `kdl_ma` từ JWT (`req.auth.kdl_ma`), không bao giờ tin `kdl_ma` từ client.
> **Quy tắc mở Tab mới toàn cục:** Ở tất cả các bảng, danh sách, chi tiết đơn hàng, vé check-in, đánh giá và bảng xếp hạng thống kê của KDL — mọi vị trí có hiển thị **tên Khu du lịch (`kdl_ten`)**, **tên Dịch vụ (`dvkdl_ten`)** hoặc **tên Điểm tham quan (`dtq_ten`)** khi bấm vào đều phải mở đúng trang chi tiết hiển thị tương ứng (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`) ở **tab mới** (`target="_blank"`, hỗ trợ chế độ Preview chính chủ kể cả khi mục đang chờ duyệt/tạm ẩn để không bị lỗi `404`).
> **Cách điền nhanh:** Kiểm tra **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả**. Kiểu dữ liệu cột xem tại `schema_postgresql.sql`.

---

## 0. Bố cục Menu Sidebar Dashboard Khu du lịch (`/kdl/*`)

> Các trang ngoài Dashboard: `/kdl/dang-nhap` (Đăng nhập KDL) · `/kdl/dang-ky` (Đăng ký đối tác KDL `[KDL-01]`).

| Nhóm trên Sidebar | Mục Menu | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **1. Tổng quan** | Bảng điều khiển | `/kdl` | Tóm tắt nhanh trong ngày: đơn mới, vé chờ check-in hôm nay, thông báo chưa đọc |
| | Thống kê & Báo cáo | `/kdl/thong-ke` | `[KDL-18]` *(Doanh thu & Thực nhận, Đơn & Tỷ lệ Check-in vé, Đánh giá 1–5 sao, Top DV & DTQ)* |
| **2. Cấu hình KDL** | Khu dịch vụ | `/kdl/khu-dich-vu` | `[KDL-03]` |
| | Danh mục DV & DTQ | `/kdl/danh-muc` | `[KDL-04]` *(2 tab: Danh mục Dịch vụ · Danh mục Điểm tham quan)* |
| | Khung giờ phục vụ | `/kdl/khung-gio` | `[KDL-05]` |
| | Chính sách phí hủy | `/kdl/phi-huy` | `[KDL-13]` |
| **3. Sản phẩm & Tồn vé** | Dịch vụ | `/kdl/dich-vu` | `[KDL-06]` + `[KDL-08]` *(nút Gửi duyệt)* + `[KDL-09]`, `[KDL-10]` *(hộp thoại Giá & Tồn vé)* |
| | Điểm tham quan | `/kdl/diem-tham-quan` | `[KDL-07]` + `[KDL-08]` *(nút Gửi duyệt)* + `[KDL-09]`, `[KDL-10]` *(hộp thoại Giá & Tồn vé)* |
| | Đề xuất danh mục lên Sàn | `/kdl/de-xuat-danh-muc` | `[KDL-11]` *(kèm nút mở nhanh ngay trong form tạo DV/DTQ)* |
| **4. Kinh doanh & CSKH** | Đơn hàng & Check-in vé | `/kdl/don-hang` | `[KDL-14]` |
| | Tất toán phí sàn (SePay) | `/kdl/tat-toan-phi-san` | `[KDL-19]` *(gộp đơn quét VietQR trả phí sàn & theo dõi trợ giá từ Sàn)* |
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
- **Giao diện / Đầu vào:** Nhập `kdl_ten`, `kdl_mota`, ảnh đại diện, `kdl_email`, mật khẩu (`>= 8 ký tự` gồm chữ & số), chọn tỉnh/xã + nhập `dc_mota`, dán đường dẫn vị trí `dc_gps` trên **Google Maps** (có nút hỗ trợ mở nhanh Google Maps theo địa chỉ đang nhập để lấy link chia sẻ), tải lên **ít nhất 1** ảnh giới thiệu *(ảnh đặt làm ảnh chính có `hsgtkdl_thutu = 0`; video không bắt buộc)*.
- **Điều kiện chặn (Validate):** Trùng `kdl_email`; thiếu ảnh giới thiệu (< 1 ảnh); `xa_ma` không tồn tại; sai định dạng `dc_gps` / mật khẩu.
- **Xử lý chính:** Trong 1 transaction: sinh `dc_ma` tạo `dia_chi` → sinh `kdl_ma`, băm `kdl_hashpass`, đặt `kdl_danhgia = 0.00`, `kdl_theodoi = 0` tạo `khudulich` → lưu các dòng `hinhanhgioithieukdl` (ảnh chính `hsgtkdl_thutu = 0`) và `videogioithieukdl`.
- **Hệ quả kéo theo:** Tài khoản KDL đăng ký xong **đăng nhập và cấu hình được ngay** (việc hiển thị bán công khai trên sàn được kiểm soát chặt qua bước Admin Sàn duyệt từng Dịch vụ và Điểm tham quan).

### [KDL-02] Đăng nhập, Cập nhật hồ sơ, Media giới thiệu & Cấu hình tự động nhận tiền SePay
- **Actor:** PUBLIC (đăng nhập) / KDL (quản lý hồ sơ)
- **Vị trí giao diện:** Trang ngoài Dashboard (`/kdl/dang-nhap`) & `Sidebar > 5. Hộp thư & Hồ sơ > Hồ sơ & Ngân hàng KDL (/kdl/ho-so)` *(3 tab: Hồ sơ & Địa chỉ · Ảnh & Video · Tài khoản nhận tiền & SePay)*
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `hinhanhgioithieukdl`, `videogioithieukdl`, `thongtinnhantien_kdl`, `nganhang`
- **Bảng ghi (`WRITE`):** `khudulich` (`UPDATE`), `dia_chi` (`UPDATE`), `hinhanhgioithieukdl` (`INSERT`/`UPDATE`/`DELETE`), `videogioithieukdl` (`INSERT`/`UPDATE`/`DELETE`), `thongtinnhantien_kdl` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Đăng nhập bằng `kdl_email` + mật khẩu; sửa thông tin giới thiệu, địa chỉ & đường dẫn **Google Maps** `dc_gps`, album ảnh/video (ảnh chính `hsgtkdl_thutu = 0`). Tại tab **Tài khoản nhận tiền (`thongtinnhantien_kdl`)**, KDL khai báo Ngân hàng (`nhg_logo`, `nhg_bin`), Số tài khoản (`ttnt_kdl_sotaikhoan`), Tên chủ tài khoản (`ttnt_kdl_tenchutaikhoan`), cờ tài khoản mặc định (`ttnt_kdl_macdinh`), kèm khung **"Cấu hình tự động nhận tiền (SePay)"** riêng cho từng tài khoản:
  1. **`1. Đường link Webhook của bạn`:** Ô read-only hiển thị `https://<domain>/api/public/webhooks/sepay/<ttnt_kdl_webhook_token>` kèm nút **`Copy Link`** để KDL dán lên trang quản trị SePay.
  2. **`2. Mã bảo mật (Webhook Secret)`:** Ô chỉ ghi (`WRITE_ONLY`) nhập Secret Key trong mục Bảo mật của webhook SePay *(không phải mật khẩu đăng nhập — hệ thống tuyệt đối không bao giờ hiển thị lại hay trả mã đầy đủ ra API)*. Khi tài khoản đã lưu secret, ô hiển thị placeholder `"Đã lưu secret — để trống nếu không đổi"` và dòng trạng thái màu xanh `"✔ Đã lưu chuỗi bạn nhập vào lúc HH:mm:ss DD/MM/YYYY. Chỉ nhập khi bạn muốn đổi secret mới."` (từ `ttnt_kdl_thoidiemluusecret`).
  3. Nút **`Lưu toàn bộ thông tin`**.
- **Điều kiện chặn (Validate):** **Cấm sửa** `kdl_ma` và `kdl_email`; không cho xóa hết ảnh giới thiệu (`>= 1` ảnh); **chỉ cho phép bật `ttnt_kdl_macdinh = TRUE` khi tài khoản đó đã cấu hình `ttnt_kdl_webhook_secret IS NOT NULL`** (mỗi KDL có tối đa 1 tài khoản mặc định tại một thời điểm); chặn xóa tài khoản đang gắn phiếu trợ giá `phieutrogiagiamgiasan`; đăng nhập sai `5 lần` liên tiếp khóa tạm `15 phút` trên RAM server (`429 RATE_LIMITED`).
- **Xử lý chính:** Cấp JWT (`role: 'KDL'`, `kdl_ma`) khi đăng nhập; khi thêm tài khoản mới tự sinh `ttnt_kdl_webhook_token` ngẫu nhiên an toàn (`crypto.randomBytes(24).toString('hex')`); khi cập nhật nếu ô `webhook_secret` để trống thì giữ nguyên secret cũ, nếu nhập mới thì ghi đè và cập nhật `ttnt_kdl_thoidiemluusecret = NOW()`.
- **Hệ quả kéo theo:** Xóa file ảnh/video cũ trên ổ đĩa khi KDL thay hoặc xóa media; tài khoản mặc định của KDL sẵn sàng nhận tiền đơn từ Khách (`DHKDL*`) và tiền trợ giá từ Sàn (`PTTG*`) tự động qua SePay.

---

## 2. Cấu hình nội bộ của KDL

### [KDL-03] Quản lý Khu dịch vụ (`khudichvu`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Khu dịch vụ (/kdl/khu-dich-vu)`
- **Bảng đọc (`READ`):** `khudichvu`, `diem_tham_quan`, `kdv_dichvu`
- **Bảng ghi (`WRITE`):** `khudichvu` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Thêm/sửa/xóa khu vực nội bộ (vd: Khu ẩm thực, Khu vui chơi cảm giác mạnh, Khu nghỉ dưỡng): `kdv_ten`, `kdv_mota`.
- **Điều kiện chặn (Validate):** Chỉ thao tác trên `khudichvu` có `kdl_ma = req.auth.kdl_ma`; chặn xóa (`409 FK_CONSTRAINT` / `409 CONFLICT`) nếu đang có `diem_tham_quan` gắn vào **hoặc** nếu đây là khu dịch vụ duy nhất của một `dichvu_kdl` (vì mỗi `dichvu_kdl` bắt buộc có `>= 1` khu dịch vụ).
- **Xử lý chính:** CRUD `khudichvu` gắn `kdl_ma` từ token (nếu dịch vụ gắn kèm vẫn còn khu dịch vụ khác thì `ON DELETE CASCADE` tự gỡ dòng nối `kdv_dichvu`).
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
- **Điều kiện chặn (Validate):** Cô lập theo `req.auth.kdl_ma`; **cấm ca phục vụ qua đêm** (`kgpvkdl_ketthuc > kgpvkdl_batdau` trong cùng một ngày); **cấm xóa cứng** khi khung giờ đã phát sinh trong giá/tồn/lịch trình (hướng dẫn KDL gạt `kgpvkdl_trangthai = FALSE`).
- **Xử lý chính:** Tạo mới (mặc định `kgpvkdl_trangthai = TRUE`), cập nhật thông tin hoặc bật/tắt trạng thái hoạt động của ca.
- **Hệ quả kéo theo:** Ca bị tắt (`FALSE`) sẽ ẩn khỏi màn chọn khung giờ đặt mới của khách hàng nhưng vẫn giữ nguyên dữ liệu lịch sử.

---

## 3. Dịch vụ, Điểm tham quan, Giá & Tồn vé

### [KDL-06] Quản lý Dịch vụ (`dichvu_kdl`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ (/kdl/dich-vu)` → trang tạo/sửa chia 2 cột (`/kdl/dich-vu/tao-moi`, `/kdl/dich-vu/:id/chinh-sua`) kèm **Xem trước trực quan như khách hàng** (`Trang chi tiết` / `Thẻ danh sách`), xem thumbnail ảnh & chọn ảnh bìa, mục nhập **Bảng giá nhanh** (tùy chọn khi Lưu nháp, bắt buộc ≥ 1 giá khi Gửi duyệt) và 2 nút `Lưu nháp` / `Lưu & Gửi duyệt`.
- **Bảng đọc (`READ`):** `dichvu_kdl`, `danhmucdv_kdl`, `loaidichvukdl`, `nganhdichvu`, `khudichvu`, `khunggiophucvu`, `chitiet_tt_duyet_dvkdl`
- **Bảng ghi (`WRITE`):** `dichvu_kdl` (`INSERT`/`UPDATE`/`DELETE`), `kdv_dichvu` (`INSERT`/`DELETE`), `khunggio_dvkdl` (`INSERT`/`DELETE`), `hinhanhdvkdl` (`INSERT`/`UPDATE`/`DELETE`), `videodvkdl` (`INSERT`/`UPDATE`/`DELETE`), `chitiet_tt_duyet_dvkdl` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `dvkdl_ten`, `dvkdl_mota`, `dvkdl_sovetoidatrongngay`, chọn `dmdvkdl_ma`, `ldvkql_ma` *(tùy chọn)*, `ndv_ma`, tích chọn **ít nhất 1** `khudichvu`, tích chọn nhiều `khunggiophucvu`, tải album ảnh/video (ảnh chính đặt `hadvkdl_thutu = 0`).
- **Điều kiện chặn (Validate):**
  - **Kiểm tra trước (Preflight):** bấm `Thêm dịch vụ` ở danh sách gọi `GET /api/kdl/dieu-kien-san-pham?loai=dv`; hộp thoại liệt kê ngay các điều kiện đã đạt/chưa đạt (**Khu dịch vụ**, **Danh mục dịch vụ**, **Ngành dịch vụ lá** chặn tạo nháp; **Tài khoản nhận tiền SePay mặc định + Webhook Secret**, **Chính sách phí hủy**, **biểu phí chiết khấu ngành** chặn gửi duyệt) kèm nút mở đúng trang cấu hình, thay vì chỉ báo lỗi sau khi đã tạo xong. Chỉ 3 điều kiện nhóm đầu chặn tạo nháp; còn thiếu webhook/phí hủy vẫn lưu nháp được.
  - **Bắt buộc chọn ít nhất 1 `khudichvu`** (không chọn khu dịch vụ không cho tạo/lưu)
  - `dmdvkdl_ma`, mọi `kdv_ma` và mọi `kgpvkdl_ma` phải thuộc `req.auth.kdl_ma`
  - `ndv_ma` bắt buộc là **ngành lá cuối** (không có ngành con)
  - Không xóa cứng nếu đã có trong lịch trình/đánh giá.
- **Xử lý chính:** Trong transaction: khi tạo mới tự sinh `dvkdl_ma`, đặt `luotxem = luotthich = luotmua = 0`, đồng bộ `kdv_dichvu` + `khunggio_dvkdl` + media, và ghi dòng đầu tiên vào `chitiet_tt_duyet_dvkdl` với trạng thái `CHUA_GUI_DUYET` ('Chưa gửi duyệt').
- **Hệ quả kéo theo:** Mỗi khi KDL **cập nhật (sửa)** dịch vụ (dù trước đó đang `DA_DUYET`, `DINH_CHI`, `DA_TU_CHOI` hay `CHUA_GUI_DUYET`), hệ thống tự động ghi bản ghi mới vào `chitiet_tt_duyet_dvkdl` chuyển về trạng thái **`CHUA_GUI_DUYET`** (ẩn tạm khỏi trang khách cho tới khi KDL bấm Gửi duyệt và được Admin sàn duyệt lại); khi xóa `dichvu_kdl`, các dòng `kdv_dichvu` và `khunggio_dvkdl` tự xóa theo (`ON DELETE CASCADE`).

### [KDL-07] Quản lý Điểm tham quan (`diem_tham_quan`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Điểm tham quan (/kdl/diem-tham-quan)` → trang tạo/sửa chia 2 cột (`/kdl/diem-tham-quan/tao-moi`, `/kdl/diem-tham-quan/:id/chinh-sua`) kèm **Xem trước trực quan như khách hàng** (`Trang chi tiết` / `Thẻ danh sách`), xem thumbnail ảnh & chọn ảnh bìa, mục nhập **Bảng giá nhanh** (tùy chọn khi Lưu nháp, bắt buộc ≥ 1 giá khi Gửi duyệt) và 2 nút `Lưu nháp` / `Lưu & Gửi duyệt`.
- **Bảng đọc (`READ`):** `diem_tham_quan`, `danhmucdiemthamquan`, `loaidiemthamquan`, `nganhdichvu`, `khudichvu`, `khunggiophucvu`, `chitiet_ttd_dtq`
- **Bảng ghi (`WRITE`):** `diem_tham_quan` (`INSERT`/`UPDATE`/`DELETE`), `khunggio_dtq` (`INSERT`/`DELETE`), `hinhanhdtq` (`INSERT`/`UPDATE`/`DELETE`), `videodtq` (`INSERT`/`UPDATE`/`DELETE`), `chitiet_ttd_dtq` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `dtq_ten`, `dtq_mota`, `dtq_sovetoidatrongngay`, chọn `dmdtq_ma`, `kdv_ma`, `ldtq_ma`, `ndv_ma`, tích chọn các `khunggiophucvu`, tải album ảnh/video (ảnh chính đặt `hadtq_sothutu = 0`).
- **Điều kiện chặn (Validate):** `dmdtq_ma`, `kdv_ma`, mọi `kgpvkdl_ma` phải thuộc `req.auth.kdl_ma`; `ndv_ma` bắt buộc là **ngành lá cuối**; không xóa cứng nếu đã có trong lịch trình/đánh giá.
- **Kiểm tra trước (Preflight):** dùng chung một endpoint `GET /api/kdl/dieu-kien-san-pham?loai=dtq` (xem `[KDL-08]`), danh mục chặn tạo nháp đổi thành **Danh mục điểm tham quan**; phần còn lại giống `[KDL-06]`.
- **Xử lý chính:** Trong transaction: tạo/cập nhật `diem_tham_quan` (khi tạo đặt các bộ đếm = 0), đồng bộ `khunggio_dtq` + media, ghi trạng thái đầu tiên `CHUA_GUI_DUYET` ('Chưa gửi duyệt') vào `chitiet_ttd_dtq`.
- **Hệ quả kéo theo:** Tương tự `[KDL-06]`: mỗi khi KDL cập nhật (sửa) điểm tham quan, hệ thống tự ghi dòng trạng thái mới chuyển về **`CHUA_GUI_DUYET`** vào `chitiet_ttd_dtq`.

### [KDL-08] Gửi yêu cầu duyệt Dịch vụ / Điểm tham quan
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ (/kdl/dich-vu)` và `Điểm tham quan (/kdl/diem-tham-quan)` → Nút thao tác **Gửi duyệt** trên từng dòng (hoặc nút `Lưu & Gửi duyệt` ở trang tạo/sửa)
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `danhmucdv_kdl` / `danhmucdiemthamquan`, `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq`, `khunggio_dvkdl` / `khunggio_dtq`, `gia_dvkdl` / `giathamquan`, `hinhanhdvkdl` / `hinhanhdtq`, `thongtinnhantien_kdl`, `phuphihuydonkdl`, `santhuongmaidientudulich`
- **Bảng ghi (`WRITE`):** `chitiet_tt_duyet_dvkdl` hoặc `chitiet_ttd_dtq` (`INSERT`), `thongbao_san` (`INSERT`)
- **Giao diện / Đầu vào:** Bấm nút "Gửi duyệt" trên dịch vụ hoặc điểm tham quan, kèm ghi chú (nếu có).
- **Điều kiện chặn (Validate):** Mục thuộc `req.auth.kdl_ma`; trạng thái hiện tại là `CHUA_GUI_DUYET` hoặc `DA_TU_CHOI` (hoặc `DINH_CHI` xin mở lại); mục đã cấu hình ít nhất 1 khung giờ, 1 mức giá và 1 hình ảnh; **đồng thời KDL bắt buộc đã cấu hình xong Tài khoản nhận tiền SePay mặc định (`thongtinnhantien_kdl` với `ttnt_kdl_macdinh = TRUE` và `ttnt_kdl_webhook_secret IS NOT NULL`) VÀ có ít nhất 1 bản ghi Chính sách phí hủy (`phuphihuydonkdl`)**. Ngành dịch vụ đã chọn phải có mốc `phichieckhausan` hiện hành (`pcks_thoidiem <= NOW()`, mức **0% vẫn hợp lệ**).
- **Kiểm tra trước (Preflight, `GET /api/kdl/dieu-kien-san-pham`):** endpoint bảo vệ, `kdl_ma` lấy từ JWT (`req.auth`), tham số `loai=dv|dtq` và `ma` (tùy chọn, khi kiểm tra một sản phẩm đã lưu). Trả `{ co_the_tao_nhap, co_the_gui_duyet, so_dieu_kien, so_dat, danh_sach[] }`; mỗi điều kiện có `ma`, `muc_do` (`chan_tao` | `chan_gui_duyet`), `dat`, `tieu_de`, `mo_ta`, `hanh_dong` (mã khắc phục để FE mở đúng trang). **Dùng chung một nguồn sự thật** với bước Gửi duyệt (`services/kdl/kdlReadinessConditions.js`), nên câu thông báo preflight và lỗi `422` khi gửi duyệt không bao giờ lệch. Chỉ đếm (`COUNT`), không trả `*_ma` hay `webhook_secret`; trạng thái webhook tách 3 mức: **chưa có tài khoản** / **có tài khoản nhưng chưa lưu Secret** / **có Secret nhưng chưa bật mặc định**.
- **Xử lý chính:** Ghi dòng lịch sử mới với trạng thái `CHUA_DUYET` ('Chưa Duyệt') và thời điểm hiện tại.
- **Hệ quả kéo theo:** Mỗi lần chuyển qua `CHUA_DUYET`, tự động gửi `thongbao_san` cho Admin sàn **kèm đường dẫn (link) trỏ thẳng tới trang kiểm duyệt chi tiết mục đó**.

### [KDL-09] Cấu hình Bảng giá theo Đối tượng vé & Khung giờ (`gia_dvkdl`, `giathamquan`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ` và `Điểm tham quan` → Nút/Hộp thoại **Bảng giá theo ca & đối tượng vé**
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl` / `khunggio_dtq`, `gia_dvkdl` / `giathamquan`
- **Bảng ghi (`WRITE`):** `gia_dvkdl` hoặc `giathamquan` (`INSERT`), `dvkdl_tonngay` hoặc `dtq_tonngay` (`INSERT ... ON CONFLICT DO NOTHING`)
- **Giao diện / Đầu vào:** Chọn DV/DTQ, chọn đối tượng vé (`dtv_ma`), chọn khung giờ (`kgpvkdl_ma`), nhập **Giá KDL thực nhận (`net`)** và thời điểm bắt đầu áp dụng; hệ thống tự cộng `%` phí chiết khấu Sàn (làm tròn half-up đến `1đ`) để hiển thị **giá khách hàng thấy**.
- **Điều kiện chặn (Validate):** DV/DTQ và khung giờ thuộc `req.auth.kdl_ma`; cặp `(DV/DTQ, khung giờ)` đã được bật ở bảng nối `khunggio_*`; `gia >= 0`.
- **Xử lý chính:** Chỉ `INSERT` thêm mốc giá mới theo thời điểm (không `UPDATE` đè lịch sử giá cũ để bảo toàn đối chiếu), đồng thời nếu cặp `(đối tượng vé, khung giờ)` chưa có tồn vé từ thời điểm hiện tại về sau thì **tự động khởi tạo mặc định `soluongton = sovetoida = *_sovetoidatrongngay`** (`ON CONFLICT DO NOTHING`, không reset tồn của cặp đã đang mở bán khi chỉ đổi giá).
- **Hệ quả kéo theo:** Các lượt thêm vào lịch trình từ mốc áp dụng trở đi lấy mức giá mới; các hóa đơn đã chốt trước đó không bị đổi giá; **việc thêm mức giá mới ở `[KDL-09]`, đổi khung giờ phục vụ, đổi số vé tối đa/ngày (`PUT .../:ma/so-ve-toi-da`) và chỉnh tồn vé ngày ở `[KDL-10]` đều là cấu hình vận hành nên giữ nguyên trạng thái `DA_DUYET`** (chỉ sửa nội dung/phân loại/ảnh/video ở `[KDL-06]`/`[KDL-07]` mới quay về `CHUA_GUI_DUYET`).

### [KDL-10] Quản lý Tồn vé Tự động & Điều chỉnh Ngoại lệ theo Ngày (`dvkdl_tonngay`, `dtq_tonngay`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Dịch vụ` và `Điểm tham quan` → Hộp thoại **Lịch giá & Tồn vé theo khung giờ** (ô **Tối đa/ca** & nút **Chỉnh tồn ngày lẻ**)
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl` / `khunggio_dtq`, `dvkdl_tonngay` / `dtq_tonngay`
- **Bảng ghi (`WRITE`):** `dichvu_kdl` / `diem_tham_quan` (`UPDATE *_sovetoidatrongngay`), `dvkdl_tonngay` hoặc `dtq_tonngay` (`INSERT`/`UPDATE`)
- **Giao diện / Đầu vào:** Mặc định hệ thống tự động mở tồn bằng Số vé tối đa cho mọi khung giờ mới & đối tượng vé mới đã có giá (kèm `Lazy Auto-Init` cho các ngày tương lai xa > 90 ngày). KDL có thể cập nhật nhanh **Số vé tối đa** hoặc điều chỉnh tồn ngoại lệ (giảm/khóa `0 vé`) cho từng ngày lẻ.
- **Điều kiện chặn (Validate):** Thuộc `req.auth.kdl_ma`; `sovetoida >= 1`; `0 <= soluongton <= sovetoida`.
- **Xử lý chính:** Khi thêm khung giờ mới hoặc thêm giá đối tượng vé mới, tự đặt `soluongton = sovetoida` từ các ca chưa kết thúc của hôm nay trở đi. Khi KDL **sửa Số vé tối đa** sang giá trị mới `M`, hệ thống cập nhật cả cột snapshot tối đa lẫn `soluongton = M` cho mọi bản ghi từ thời điểm sửa về sau (`ngay > hôm nay` hoặc `ngay = hôm nay` và `kgpvkdl_ketthuc > giờ hiện tại VN`), còn toàn bộ tồn cũ trước thời điểm sửa giữ nguyên 100%.
- **Hệ quả kéo theo:** Quyết định số lượng vé tối đa khách hàng có thể đặt mua ở từng ca trong ngày mà không cần KDL mở bán thủ công từng đợt.

### [KDL-11] Gửi yêu cầu đề xuất thêm Loại DV / Loại DTQ / Ngành dịch vụ / Đối tượng vé mới
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 3. Sản phẩm & Tồn vé > Đề xuất danh mục lên Sàn (/kdl/de-xuat-danh-muc)` *(kèm nút mở nhanh trong form tạo DV/DTQ/Bảng giá)*
- **Bảng đọc (`READ`):** `santhuongmaidientudulich`, `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu`, `doi_tuong_ve`
- **Bảng ghi (`WRITE`):** `thongbao_san` (`INSERT`), `thongbao_san_file` / `thongbao_san_hinh_anh` (`INSERT` nếu có đính kèm)
- **Giao diện / Đầu vào:** Chọn nhóm danh mục muốn xin thêm (Loại DV / Loại DTQ / Ngành dịch vụ / Đối tượng vé), nhập tên đề xuất, mô tả và tài liệu/ảnh minh họa.
- **Điều kiện chặn (Validate):** Tiêu đề và nội dung đề xuất không được rỗng.
- **Xử lý chính:** Tạo thông báo trong `thongbao_san` gửi tới Admin sàn.
- **Hệ quả kéo theo:** Admin sàn nhận thông báo để xem xét thêm vào danh mục gốc.

---

## 4. Khuyến mãi, Chính sách Phí hủy, Đơn hàng & Đánh giá

### [KDL-12] Quản lý Mã giảm giá của KDL (`magiamgiakhudulich`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Mã giảm giá KDL (/kdl/ma-giam-gia)`
- **Bảng đọc (`READ`):** `magiamgiakhudulich`, `kh_theodoi_kdl`, `kho_mggkdl_kh`
- **Bảng ghi (`WRITE`):** `magiamgiakhudulich` (`INSERT`/`UPDATE`/`DELETE`), `kho_mggkdl_kh` (`DELETE` khi mã ngừng hiệu lực), `thongbao_kh` (`INSERT` hàng loạt), `thongbao_kh_hinh_anh` (`INSERT` nếu có ảnh voucher)
- **Giao diện / Đầu vào:** Tạo/sửa/bật-tắt voucher của KDL (`mgg_kdl_ten`, `mgg_kdl_mota`, ảnh, `thoigianbatdau`, `thoigianketthuc`, `soluongconlai`, `phantram`, `sotiengiamtoidamoilan`, `trangthai`); xem thống kê số lượt khách đã lưu vào `kho_mggkdl_kh`.
- **Điều kiện chặn (Validate):** Cô lập theo `req.auth.kdl_ma`; `thoigianketthuc > thoigianbatdau`; `phantram` trong `0..100`; `soluongconlai >= 0`.
- **Xử lý chính:** Tự động tính `mgg_kdl_tongthoigian` bằng tổng số **giờ** hiệu lực (`thoigianketthuc - thoigianbatdau`), lưu hoặc cập nhật bản ghi `magiamgiakhudulich`.
- **Hệ quả kéo theo:**
  - Khi tạo mới hoặc cập nhật mở lại mã giảm giá → **tự động gửi batch `thongbao_kh`** tới toàn bộ khách hàng đang theo dõi KDL trong `kh_theodoi_kdl`.
  - Khi tắt mã (`mgg_kdl_trangthai = FALSE`) hoặc mã hết hạn → tự động gửi `thongbao_kh` báo cho các khách hàng đã lưu mã đó rồi xóa khỏi `kho_mggkdl_kh`.

### [KDL-13] Cấu hình Chính sách Phí hủy đơn (`phuphihuydonkdl`)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 2. Cấu hình KDL > Chính sách phí hủy (/kdl/phi-huy)`
- **Bảng đọc (`READ`):** `phuphihuydonkdl`
- **Bảng ghi (`WRITE`):** `phuphihuydonkdl` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập tên chính sách, mô tả, mốc hiệu lực (`pphd_kdl_thoigian`), phần trăm phí hủy (`0..100`) và số giờ ngừng cho phép hủy trước giờ nhận vé (`pphd_kdl_thoigiandoi`; để trống = không giới hạn miễn trước giờ nhận vé, `0` = hủy được đến sát giờ nhận vé).
- **Điều kiện chặn (Validate):** `phantram` trong `0..100`, `thoigiandoi >= 0`.
- **Xử lý chính:** Chỉ `INSERT` thêm bản ghi mốc chính sách mới (không xóa/ghi đè mốc cũ vì hệ thống tra theo mốc gần nhất trước thời điểm hủy).
- **Hệ quả kéo theo:** Áp dụng cho các lượt hủy đơn phát sinh từ sau `pphd_kdl_thoigian`.

### [KDL-14] Xem Đơn hàng thuộc KDL, Nhận thanh toán SePay, Quét/Check-in từng vé & Lưu minh chứng hoàn tiền Khách hàng
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Đơn hàng & Check-in vé (/kdl/don-hang)`
- **Bảng đọc (`READ`):** `hoadonkdltheokdl`, `hoadonkhudulich`, `khachhang`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `dichvu_kdl`, `diem_tham_quan`, `khunggiophucvu`, `phuphi_hdkdl`, `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`, `thongtinnhantien_kh`, `giaodich_sepay`, `nganhang`
- **Bảng ghi (`WRITE`):** `ve_dv_kdl` (`UPDATE ve_dv_kdl_thoidiemcheckin, ve_dv_kdl_ghichucheckin`), `ve_dtq_kdl` (`UPDATE ve_dtq_kdl_thoidiemcheckin, ve_dtq_kdl_ghichucheckin`), `chitiettrangthai_hdkdl_theokdl` (`INSERT` tự động `HOAN_THANH` khi check-in đủ 100% vé hoặc khi chốt quá giờ sau ca cuối), `chitiettrangthai_hdkdl` (`INSERT` tự động `HOAN_THANH` khi tất cả KDL con hoàn thành), `hoantien_kdl` (`UPDATE` lưu ảnh minh chứng đã chuyển tiền cho khách), `thongbao_kh` (`INSERT`)
- **Giao diện / Đầu vào:** Giao diện tối ưu responsive tốt trên cả máy tính quầy vé lẫn **điện thoại của nhân viên soát vé tại cổng**; lọc đơn theo khoảng ngày, 4 trạng thái đơn (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `HOAN_THANH`, `DA_HUY`) hoặc lọc các đơn đang có phiếu hoàn tiền chờ xử lý; hỗ trợ **cả 3 chế độ soát vé linh hoạt**: (1) **Mở Camera trực tiếp trên trình duyệt** (điện thoại/laptop nhân viên KDL) để quét mã QR vé trên điện thoại khách và bật ngay thẻ vé bấm Check-in, (2) Ô tìm kiếm / bắn mã vé điện tử nhanh (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma`) hoặc mã đối soát `hdtkdl_madoisoat`, và (3) Mở chi tiết đơn **bấm Check-in lẻ từng vé hoặc tích chọn nhiều vé trong đoàn check-in 1 lượt** kèm ghi chú check-in (chỉ có check-in, không có check-out), hoàn tác vé bấm nhầm khi chưa đủ 100% vé, hoặc bấm *"Chốt hoàn tất quá giờ"* sau khi đã qua ca phục vụ cuối cùng mà đoàn đi thiếu người; xem nhật ký tiền khách đã chuyển vào qua `giaodich_sepay`. Khi đơn phát sinh phiếu hoàn tiền cho khách `hoantien_kdl` (cả **hoàn tiền sự cố** lẫn **hoàn tiền thừa khi khách hủy đơn `DA_THANH_TOAN`** — không dùng SePay), KDL mở hộp thoại **Chuyển tiền hoàn & Lưu minh chứng**: quét mã **QR VietQR** sinh tự động từ tài khoản `thongtinnhantien_kh` của khách với số tiền `ht_kdl_sotienhoan`, tải lên **ảnh chụp biên lai đã chuyển tiền (`ht_kdl_hinhanh`, bắt buộc)** + nhập ghi chú/mã giao dịch (`ht_kdl_ghichuchuyen`) và bấm **"Lưu minh chứng đã chuyển tiền"**.
- **Điều kiện chặn (Validate):**
  - Cô lập chặt theo `req.auth.kdl_ma` (không lộ phần vé/doanh thu/phiếu hoàn của KDL khác trong cùng hóa đơn tổng).
  - Chỉ được check-in vé khi `hoadonkdltheokdl` đang ở **`DA_THANH_TOAN`** (đã được SePay Webhook tự động xác nhận nhận tiền) và đúng ngày dự kiến **`CURRENT_DATE = DATE(ctlt_*_thoidiemdukien)`**; chỉ được hoàn tác check-in về `NULL` khi `hoadonkdltheokdl` vẫn đang `DA_THANH_TOAN`.
  - Nút chốt hoàn tất quá giờ chỉ cho phép khi `hoadonkdltheokdl` đang `DA_THANH_TOAN` và thời điểm hiện tại đã vượt qua `MAX(DATE(thoidiemdukien) + kgpvkdl_ketthuc)` của KDL mình trong đơn.
  - Lưu minh chứng trên `hoantien_kdl` bắt buộc có file ảnh `ht_kdl_hinhanh` hợp lệ và chỉ cho phép khi phiếu đang ở `'CHO_CHUYEN_TIEN'` (hoặc `'KHIEU_NAI_CHUA_NHAN'` khi cần bổ sung lại minh chứng).
- **Xử lý chính:** Trả danh sách & chi tiết tách riêng doanh thu Dịch vụ (`hdtkdl_tongtiendichvu`), doanh thu Điểm tham quan (`hdtkdl_tongtiendiemthamquan`), chiết khấu DV/DTQ, giảm giá KDL, giảm giá Sàn phân bổ, phụ phí, `hdtkdl_tienkdlthucnhan` và danh sách từng vé (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma` kèm tiến độ `Đã check-in X/Y vé`). Trong transaction khi check-in vé: cập nhật `*_thoidiemcheckin = NOW()`, kiểm tra nếu **100% số vé** thuộc `kdl_ma` trong đơn đã có `*_thoidiemcheckin IS NOT NULL` (hoặc khi chốt quá giờ sau ca cuối — các vé bỏ dở giữ `NULL`) thì **tự động `INSERT` trạng thái `HOAN_THANH` vào `chitiettrangthai_hdkdl_theokdl`**. Khi KDL lưu minh chứng hoàn tiền: cập nhật `ht_kdl_nguoichuyen = 'KDL'`, `ht_kdl_hinhanh`, `ht_kdl_ghichuchuyen`, `ht_kdl_thoidiemchuyen = NOW()`, `ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN'`.
- **Hệ quả kéo theo:** Ngay khi tất cả các dòng `hoadonkdltheokdl` con trong cùng `hd_kdl_ma` đều đạt trạng thái **`HOAN_THANH`**, hệ thống tự động đồng bộ ghi trạng thái **`HOAN_THANH`** lên `chitiettrangthai_hdkdl` của hóa đơn tổng và gửi `thongbao_kh`. Khi KDL lưu minh chứng chuyển hoàn → tự động gửi `thongbao_kh` kèm link để khách xem biên lai và bấm nút **"Xác nhận đã nhận tiền"** (tự động hoàn tất sau 72h nếu khách không khiếu nại).

### [KDL-19] Tất toán Phí chiết khấu Sàn & Theo dõi tiền Trợ giá Giảm giá từ Sàn (SePay tự động)
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Tất toán phí sàn (/kdl/tat-toan-phi-san)` *(2 tab: Tất toán phí chiết khấu cho Sàn · Lịch sử nhận tiền trợ giá Voucher Sàn)*
- **Bảng đọc (`READ`):** `hoadonkdltheokdl`, `chitiettrangthai_hdkdl_theokdl`, `phieutattoanphisan`, `phieutrogiagiamgiasan`, `yeucauxulysuco_dtq`, `thongtinnhantien_stmdtdl`, `nganhang`, `giaodich_sepay`
- **Bảng ghi (`WRITE`):** `phieutattoanphisan` (`INSERT`, `DELETE` nếu chưa thanh toán), `hoadonkdltheokdl` (`UPDATE pttps_ma`)
- **Giao diện / Đầu vào:**
  - **Tab 1 (Tất toán phí sàn cho Sàn):** Danh sách các phần đơn `hoadonkdltheokdl` của KDL đã đạt `HOAN_THANH` có chiết khấu Sàn (`hdtkdl_tongtienchieckhaudv + hdtkdl_tongtienchieckhaudtq > 0`), hoặc `DA_HUY` có phần phí sàn trên phí hủy (`hdtkdl_tongtienphuphi - hdtkdl_tienkdlthucnhan > 0`), không còn sự cố đang treo và chưa tất toán (`pttps_ma IS NULL`). KDL tích chọn **1 đơn hoặc gộp nhiều đơn 1 lượt** → bấm *"Tạo phiếu tất toán & Sinh mã VietQR"* → màn hình hiển thị mã **QR VietQR** chuyển tổng phí chiết khấu (`pttps_tongtien`) vào tài khoản ngân hàng mặc định của Sàn (`thongtinnhantien_stmdtdl`) với nội dung `pttps_ma` (vd `PTTPS000001`). Phiếu lưu cố định tài khoản thụ hưởng `(nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan)` tại thời điểm lập phiếu để đối soát webhook.
  - **Tab 2 (Tiền trợ giá Voucher Sàn nhận từ Sàn):** Theo dõi danh sách các đơn có `hdtkdl_tongtiengiamsan > 0` và các phiếu `phieutrogiagiamgiasan` mà Admin Sàn đã/đang chuyển trả bù cho KDL.
- **Điều kiện chặn (Validate):** Mọi dòng đơn chọn gom vào phiếu phải thuộc `req.auth.kdl_ma`, đã `HOAN_THANH` (hoặc `DA_HUY` có phí sàn trên phí hủy > 0), không có sự cố chưa xử lý (`ycxlsc_kdl_trangthaixuly = FALSE`) và `pttps_ma IS NULL`; chỉ được hủy phiếu `phieutattoanphisan` khi `pttps_trangthai = FALSE`.
- **Xử lý chính:** Trong transaction: tạo `phieutattoanphisan` (`pttps_trangthai = FALSE`) và gán `pttps_ma` vào các dòng `hoadonkdltheokdl` được chọn. Ngay khi KDL quét mã VietQR chuyển khoản, **SePay bắn Webhook tự động** về hệ thống → lưu `giaodich_sepay`, khớp `pttps_ma`, đúng tài khoản nhận tiền đã lưu trên phiếu & số tiền → **tự động bật `pttps_trangthai = TRUE`, `pttps_thoidiemthanhtoan = NOW()`** (không cần Admin Sàn bấm xác nhận tay).
- **Hệ quả kéo theo:** Tự động gửi `thongbao_kdl` và `thongbao_san` xác nhận KDL đã hoàn tất tất toán phí chiết khấu sàn cho các đơn trong phiếu.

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
- **Tải dần (cuộn):** Hộp thư cuộn tới đâu tải tới đó qua `GET /kdl/thong-bao?page=…&pageSize=…`; footer cho chọn số dòng (12/24/48) và nhảy tới trang bất kỳ. Đánh dấu đã đọc cập nhật tại chỗ, không nạp lại cả trang.

### [KDL-17] Gửi thông báo chủ động cho nhóm Khách hàng đang theo dõi
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 4. Kinh doanh & CSKH > Gửi thông báo khách theo dõi (/kdl/thong-bao-khach)`
- **Bảng đọc (`READ`):** `kh_theodoi_kdl`, `hoadonkdltheokdl`, `hoadonkhudulich`
- **Bảng ghi (`WRITE`):** `thongbao_kh` (`INSERT` batch), `thongbao_kh_file` (`INSERT`), `thongbao_kh_hinh_anh` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn tập khách nhận (tất cả người đang theo dõi KDL, hoặc người đang theo dõi **và** đã mua dịch vụ của KDL trong N ngày qua), nhập tiêu đề, nội dung, tải file/ảnh đính kèm.
- **Điều kiện chặn (Validate):** Tập khách nhận bắt buộc phải nằm trong `kh_theodoi_kdl` của chính `req.auth.kdl_ma` (cấm spam khách không theo dõi).
- **Xử lý chính:** Lọc danh sách `kh_ma` thỏa điều kiện rồi batch `INSERT` vào `thongbao_kh` (+ file/ảnh đính kèm) qua `notificationService`.
- **Hệ quả kéo theo:** Các khách hàng trong nhóm nhận được thông báo mới trong hộp thư cá nhân.

---

## 6. Thống kê & Báo cáo Khu du lịch

### [KDL-18] Thống kê Doanh thu, Hiệu suất Check-in, Đánh giá & Xếp hạng Sản phẩm
- **Actor:** KDL
- **Vị trí giao diện:** `Sidebar > 1. Tổng quan > Thống kê & Báo cáo (/kdl/thong-ke)`
- **Bảng đọc (`READ`):** `khudulich`, `hoadonkdltheokdl`, `hoadonkhudulich`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `phieutattoanphisan`, `phieutrogiagiamgiasan`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `dichvu_kdl`, `diem_tham_quan`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `khunggiophucvu`, `doi_tuong_ve`, `magiamgiakhudulich`, `phuphi_hdkdl`, `yeucauxulysuco_dtq`, `hoantien_kdl`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`, `kh_theodoi_kdl`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Chọn khoảng thời gian (`tu_ngay`, `den_ngay`), đơn vị gom nhóm biểu đồ (**Ngày / Tháng / Năm**), lọc nhanh theo Danh mục DV/DTQ hoặc Khung giờ phục vụ; hiển thị 4 nhóm thẻ chỉ số, biểu đồ trực quan và bảng xếp hạng có phân trang:
  1. **Thống kê Doanh thu, Quyết toán SePay & Thực nhận:** Biểu đồ chuỗi thời gian tách riêng doanh thu gộp **Dịch vụ** (`SUM(hdtkdl_tongtiendichvu)`) vs **Điểm tham quan** (`SUM(hdtkdl_tongtiendiemthamquan)`), phí chiết khấu sàn đã/chưa tất toán (`phieutattoanphisan`), tiền trợ giá Voucher Sàn đã/chưa nhận từ Sàn (`phieutrogiagiamgiasan`), giảm giá voucher KDL (`hdtkdl_tongtiengiamkdl`), phụ phí hủy thu được (`hdtkdl_tongtienphuphi`), tiền hoàn sự cố (`SUM(ht_kdl_sotienhoan)`) và **Doanh thu KDL thực nhận sau hoàn tiền (`SUM(MAX(0, hdtkdl_tienkdlthucnhan - tiền_hoàn))`)**.
  2. **Thống kê Đơn hàng, Vé & Hiệu suất Check-in:** Cơ cấu số lượng đơn theo 4 trạng thái (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `HOAN_THANH`, `DA_HUY`); tổng số vé điện tử đã phát hành (`ve_dv_kdl` + `ve_dtq_kdl`), **tỷ lệ vé thực tế đã check-in (`*_thoidiemcheckin IS NOT NULL`) so với vé khách bỏ không dùng**; phân bổ lượng vé theo **Khung giờ phục vụ (`khunggiophucvu`)**, **Đối tượng vé (`doi_tuong_ve`)** và hiệu quả sử dụng các **Mã giảm giá KDL (`magiamgiakhudulich`)**.
  3. **Thống kê Đánh giá & CSKH:** Điểm đánh giá trung bình `kdl_danhgia`, biểu đồ phân bổ số lượt đánh giá từ `1★ → 5★` tách theo 3 nhóm (**Dịch vụ `danhgiakdl` · Điểm tham quan `danhgiadiemthamquan` · Phục vụ chung `danhgiaphucvukdl`**), tỷ lệ đánh giá đã phản hồi / chưa phản hồi (`*_thoidiemphanhoi`), biến động lượng khách theo dõi (`kdl_theodoi`) và số phiếu sự cố (`yeucauxulysuco_dtq`).
  4. **Bảng xếp hạng Top Dịch vụ & Điểm tham quan của KDL:** Xếp hạng theo doanh thu, số vé bán (`*_luotmua`), lượt xem 30 giây (`*_luotxem`), lượt thích (`*_luotthich`) và điểm sao trung bình cao nhất / thấp nhất; **mọi tên Dịch vụ & Điểm tham quan trong bảng khi bấm vào đều mở đúng trang chi tiết mục đó ở tab mới** (kèm chế độ Preview chính chủ).
- **Điều kiện chặn (Validate):** Cô lập tuyệt đối mọi câu truy vấn thống kê theo `kdl_ma = req.auth.kdl_ma`; `den_ngay >= tu_ngay`; chỉ cộng doanh thu bán vé từ các phần đơn đã thanh toán (`DA_THANH_TOAN`, `HOAN_THANH`) và tách riêng cột phụ phí hủy của đơn `DA_HUY`.
- **Xử lý chính:** Tổng hợp số liệu bằng các truy vấn SQL gom nhóm (`GROUP BY` theo mốc ngày/tháng/năm tại múi giờ `Asia/Ho_Chi_Minh`) và tính toán tiền chính xác từ `NUMERIC(14,2)` (không dùng `float`).
- **Hệ quả kéo theo:** Không có.
