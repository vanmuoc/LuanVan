# 05 — Chức năng Khách hàng & Khách vãng lai

> **Yêu cầu bắt buộc về Tương thích Điện thoại (Mobile-first UX):** Khách hàng du lịch chủ yếu thao tác trực tiếp trên điện thoại khi di chuyển và đứng tại cổng khu du lịch. Toàn bộ giao diện Khách hàng bắt buộc thiết kế **Mobile-first** (`>= 320px`, không tràn cuộn ngang, vùng bấm cảm ứng `>= 44×44px`, danh sách đơn/lịch trình/voucher tự chuyển từ bảng sang **Thẻ dọc**, nút thao tác chính ghim cố định dưới đáy màn hình `sticky bottom`, và có **Thanh điều hướng đáy `MobileBottomNav`** trên màn hình `< 768px`).
> **Quy tắc mở Tab mới toàn cục:** Ở mọi màn hình, danh sách, thẻ, lịch trình, đơn hàng, vé hay đánh giá — bất kỳ chỗ nào hiển thị **tên Khu du lịch (`kdl_ten`)**, **tên Dịch vụ (`dvkdl_ten`)** hoặc **tên Điểm tham quan (`dtq_ten`)** đều phải bấm được để mở đúng trang chi tiết đó ở **tab trình duyệt mới** (`target="_blank" rel="noopener noreferrer"`, dùng `:slug` mã hóa không lộ `*_ma`).
> **Cách điền nhanh:** Với mỗi chức năng, kiểm tra lại **Bảng đọc (`READ`)** / **Bảng ghi (`WRITE`)** và điền rõ **4 ý mô tả** (Giao diện/Đầu vào · Điều kiện chặn · Xử lý chính · Hệ quả kéo theo). Kiểu dữ liệu cột đã có tại `schema_postgresql.sql`.

---

## 0. Bố cục Điều hướng (Header · Thanh điều hướng đáy Điện thoại · Sidebar Cá nhân)

> Giao diện Khách hàng dùng `CustomerLayout`: trên máy tính hiển thị **Header + Sidebar Cá nhân `/tai-khoan/*`**; trên điện thoại (`< 768px`) ẩn Sidebar và hiển thị **Thanh điều hướng đáy cố định (`MobileBottomNav`)** gồm 5 mục chạm nhanh bằng 1 tay: **Khám phá · Lịch trình · Xuất trình vé · Thông báo · Cá nhân**.

| Khu vực giao diện | Mục điều hướng | Đường dẫn | Gom các chức năng |
|---|---|---|---|
| **Xác thực** | Đăng ký / Đăng nhập | `/dang-ky`, `/dang-nhap` | `[KH-01]`, `[KH-02]` |
| **Header & Tab Khám phá** | Khám phá toàn sàn (KDL · DV · DTQ) | `/`, `/khu-du-lich`, `/dich-vu`, `/diem-tham-quan` | `[KH-04]`, `[KH-05]`, `[KH-06]`, `[KH-07]` |
| | Xem DV & DTQ theo Khu du lịch | `/khu-du-lich/:slug/kham-pha` | `[KH-18]` _(lọc sâu theo khu dịch vụ & danh mục riêng của KDL)_ |
| | Săn Voucher | `/ma-giam-gia` | `[KH-08]` _(xem & bấm lưu mã)_ |
| | Lịch trình của tôi _(icon giỏ lịch trình)_ | `/lich-trinh`, `/dat-don/:ltMa` | `[KH-09]`, `[KH-10]`, `[KH-11]`, `[KH-12]` |
| | Chuông thông báo | `/tai-khoan/thong-bao` | `[KH-17]` |
| **Bottom Nav (Điện thoại) & Sidebar Cá nhân (`/tai-khoan/*`)** | **Xuất trình vé điện tử** _(nổi bật ở giữa trên Mobile)_ | `/tai-khoan/ve-cua-toi` | `[KH-19]` _(gom vé `DA_THANH_TOAN` ưu tiên Hôm nay, vuốt QR lớn tại cổng)_ |
| | Đơn hàng của tôi | `/tai-khoan/don-hang` | `[KH-13]`, `[KH-19]` _(nút Xuất trình vé)_, `[KH-14]` _(Hủy)_, `[KH-15]` _(Sự cố & Xác nhận tiền hoàn)_, `[KH-16]` _(Đánh giá)_, `[KH-12]` _(Đặt lại)_ |
| | Hồ sơ, Mật khẩu & TK nhận tiền | `/tai-khoan/ho-so` | `[KH-03]` _(hồ sơ cá nhân + danh sách `thongtinnhantien_kh` không có SePay)_ |
| | Kho Voucher đã lưu | `/tai-khoan/kho-ma` | `[KH-08]` |
| | Yêu thích & KDL đang theo dõi | `/tai-khoan/yeu-thich` | `[KH-06]`, `[KH-07]` |
| | Hộp thư thông báo | `/tai-khoan/thong-bao` | `[KH-17]` |

---

## 1. Tài khoản & Xác thực

### [KH-01] Đăng ký tài khoản khách hàng

- **Actor:** PUBLIC
- **Vị trí giao diện:** Trang xác thực (`/dang-ky`)
- **Bảng đọc (`READ`):** `khachhang` _(kiểm tra trùng SĐT / email)_
- **Bảng ghi (`WRITE`):** `khachhang` (`INSERT`)
- **Giao diện / Đầu vào:** Nhập `kh_ten`, `kh_sdt`, mật khẩu _(tùy chọn: `kh_gioitinh` với `TRUE`=Nam / `FALSE`=Nữ / `NULL`=Chưa chọn, `kh_ngaysinh`, `kh_email`)_.
- **Điều kiện chặn (Validate):** Trùng `kh_sdt` (hoặc `kh_email` nếu nhập); `kh_sdt` bắt buộc `10 chữ số` bắt đầu bằng `0` (`/^0\d{9}$/`); mật khẩu tối thiểu `8 ký tự` gồm cả chữ và số.
- **Xử lý chính:** Tự sinh `kh_ma`, băm mật khẩu (`bcryptjs`) lưu vào `kh_matkhau`, tạo bản ghi `khachhang`.
- **Hệ quả kéo theo:** Không có.

### [KH-02] Đăng nhập khách hàng

- **Actor:** PUBLIC
- **Vị trí giao diện:** Trang xác thực (`/dang-nhap`)
- **Bảng đọc (`READ`):** `khachhang`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Nhập `kh_sdt` và mật khẩu.
- **Điều kiện chặn (Validate):** Sai SĐT hoặc mật khẩu (trả chung 1 thông báo lỗi); đăng nhập sai `5 lần` liên tiếp bị khóa tạm `15 phút` trên bộ nhớ server (`429 RATE_LIMITED`).
- **Xử lý chính:** Đối chiếu `bcrypt.compare` với `kh_matkhau`, ký JWT với `role: 'KH'` và `kh_ma` (ẩn `kh_ma` trên UI, không trả `kh_matkhau`).
- **Hệ quả kéo theo:** Không có.

### [KH-03] Xem & cập nhật hồ sơ cá nhân, Đổi mật khẩu & Quản lý Tài khoản nhận tiền hoàn

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Avatar > Sidebar Cá nhân > Hồ sơ, Mật khẩu & TK nhận tiền (/tai-khoan/ho-so)` _(2 tab: Hồ sơ & Mật khẩu · Tài khoản ngân hàng nhận tiền)_
- **Bảng đọc (`READ`):** `khachhang`, `thongtinnhantien_kh`, `nganhang`, `hoantien_kdl`
- **Bảng ghi (`WRITE`):** `khachhang` (`UPDATE`), `thongtinnhantien_kh` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:**
  - **Tab 1 (Hồ sơ & Đổi mật khẩu):** Sửa `kh_ten`, `kh_gioitinh`, `kh_ngaysinh`, `kh_email`; hoặc nhập mật khẩu cũ + mật khẩu mới.
  - **Tab 2 (Tài khoản nhận tiền hoàn `thongtinnhantien_kh`):** Thêm/sửa/xóa tài khoản ngân hàng cá nhân của khách hàng để nhận tiền hoàn khi hủy đơn đã thanh toán hoặc khi phát sinh sự cố: chọn ngân hàng (`nganhang` kèm `nhg_logo`, `nhg_bin`), nhập số tài khoản `ttnt_kh_sotaikhoan`, tên chủ tài khoản `ttnt_kh_tenchutaikhoan` và đánh dấu 1 tài khoản mặc định (`ttnt_kh_macdinh = TRUE`). **Lưu ý thiết kế:** Tài khoản của Khách hàng **chỉ có thông tin tài khoản nhận tiền, tuyệt đối không có khối cấu hình SePay / Webhook**.
- **Điều kiện chặn (Validate):** Chỉ thao tác trên dữ liệu của `req.auth.kh_ma`; đổi mật khẩu phải khớp mật khẩu cũ (`>= 8 ký tự` gồm chữ & số); cấm sửa `kh_ma`; mỗi khách hàng có tối đa 1 tài khoản `ttnt_kh_macdinh = TRUE`; chặn xóa tài khoản đang được gắn trên phiếu hoàn tiền `hoantien_kdl` (`409 FK_CONSTRAINT`).
- **Xử lý chính:** Cập nhật thông tin hồ sơ / hash mật khẩu vào `khachhang`, hoặc thực hiện CRUD tài khoản nhận tiền trong `thongtinnhantien_kh` (khi đặt 1 tài khoản làm mặc định thì tự hạ các tài khoản khác của khách đó về `FALSE` trong cùng transaction).
- **Hệ quả kéo theo:** Cung cấp danh sách tài khoản nhận tiền sẵn sàng để khách chọn khi hủy đơn đã thanh toán (`[KH-14]`) hoặc khi gửi yêu cầu hoàn tiền sự cố (`[KH-15]`).

---

## 2. Khám phá, Tìm kiếm & Tương tác

### [KH-04] Xem danh sách / Tìm kiếm / Lọc KDL, Dịch vụ, Điểm tham quan

- **Actor:** PUBLIC / KH
- **Vị trí giao diện:** `Header > Khám phá (/, /khu-du-lich, /dich-vu, /diem-tham-quan)`
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `dichvu_kdl`, `diem_tham_quan`, `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `gia_dvkdl`, `giathamquan`, `hinhanhgioithieukdl`, `hinhanhdvkdl`, `hinhanhdtq`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Từ khóa tìm kiếm, lọc theo tỉnh/xã, loại DV/DTQ, ngành dịch vụ, khoảng giá, tìm theo ngày đi, ngày về, thấy mã giảm giá, sắp xếp theo **Lượt mua phổ biến (`*_luotmua DESC`) · Điểm đánh giá cao · Giá tăng dần · Giá giảm dần · Lượt thích nhiều (`*_luotthich DESC`)**, mở nhanh vị trí KDL trên **Google Maps** (`dc_gps`), phân trang (`page`, `pageSize`).
- **Điều kiện chặn (Validate):** Chỉ lấy DV/DTQ có trạng thái duyệt mới nhất là **`DA_DUYET`**.
- **Xử lý chính:** Truy vấn phân trang phía server kèm ảnh đại diện, **album tối đa 5 ảnh/sản phẩm** (`hinhanhdvkdl` / `hinhanhdtq`, gom bằng `ROW_NUMBER()` theo đúng danh sách đang trả) để thẻ tự đổi ảnh mỗi **2 giây** khi rê chuột, giá hiệu lực thấp nhất và điểm đánh giá. Bấm vào thân thẻ (ảnh, mô tả, giá) hoặc tên sản phẩm đều mở trang chi tiết ở **tab mới** (nếu trình duyệt chặn tab mới thì mở ngay trong tab hiện tại).
- **Hệ quả kéo theo:** Không có.

### [KH-05] Xem chi tiết KDL / Dịch vụ / Điểm tham quan (kèm chế độ Preview nội bộ)

- **Actor:** PUBLIC / KH *(+ chế độ Preview nội bộ cho KDL chính chủ & SAN)*
- **Vị trí giao diện:** Trang chi tiết (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug` — mở ở tab mới khi bấm vào tên KDL/DV/DTQ từ bất kỳ màn hình nào)
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `hinhanhgioithieukdl`, `videogioithieukdl`, `dichvu_kdl`, `hinhanhdvkdl`, `videodvkdl`, `diem_tham_quan`, `hinhanhdtq`, `videodtq`, `khudichvu`, `kdv_dichvu`, `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`, `doi_tuong_ve`, `gia_dvkdl`, `giathamquan`, `dvkdl_tonngay`, `dtq_tonngay`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`
- **Bảng ghi (`WRITE`):** `dichvu_kdl` (`UPDATE dvkdl_luotxem`) hoặc `diem_tham_quan` (`UPDATE dtq_luotxem`) _(chỉ ghi khi khách xem mục `DA_DUYET` đủ 30 giây; không cộng lượt xem khi KDL/Admin xem Preview)_
- **Giao diện / Đầu vào:** Mở trang chi tiết của 1 KDL (có nút nổi bật dẫn sang màn hình `[KH-18]` xem toàn bộ DV & DTQ thuộc KDL đó), 1 dịch vụ hoặc 1 điểm tham quan; trên điện thoại hỗ trợ vuốt ngang album ảnh và ghim thanh nút *Thêm vào lịch trình* dưới đáy màn hình.
- **Điều kiện chặn (Validate):** Nếu DV/DTQ chưa `DA_DUYET` hoặc bị `DINH_CHI`: khách vãng lai & `KH` nhận `404 NOT_FOUND`; riêng **KDL sở hữu mục đó (`req.auth.kdl_ma`)** và **Admin Sàn (`role: 'SAN'`)** được xem ở chế độ **Preview nội bộ** (hiển thị nhãn trạng thái duyệt hiện tại và khóa nút thêm lịch trình).
- **Xử lý chính:** Giải mã `:slug` phía server (không lộ `*_ma`), trả thông tin mô tả, tên KDL chủ quản (bấm mở tab mới), album ảnh/video (ưu tiên ảnh chính `thutu = 0` lên đầu), các khung giờ đang bật (`kgpvkdl_trangthai = TRUE`), bảng giá hiệu lực theo đối tượng vé × khung giờ, tồn vé các ngày tới và danh sách đánh giá (có phân trang).
- **Hệ quả kéo theo:** Khi khách hàng/vãng lai ở lại trang chi tiết mục `DA_DUYET` đủ **`30 giây`**, FE gọi endpoint ghi nhận lượt xem để tăng `dvkdl_luotxem` hoặc `dtq_luotxem` thêm 1.

### [KH-18] Xem Dịch vụ và Điểm tham quan theo Khu du lịch

- **Actor:** PUBLIC / KH
- **Vị trí giao diện:** Trang khám phá riêng của từng KDL (`/khu-du-lich/:slug/kham-pha` — mở từ thẻ KDL hoặc nút *"Xem tất cả Dịch vụ & Điểm tham quan"* trên trang chi tiết KDL `[KH-05]`)
- **Bảng đọc (`READ`):** `khudulich`, `dia_chi`, `xa`, `tinh`, `khudichvu`, `kdv_dichvu`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `dichvu_kdl`, `diem_tham_quan`, `loaidichvukdl`, `loaidiemthamquan`, `nganhdichvu`, `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`, `gia_dvkdl`, `giathamquan`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `hinhanhdvkdl`, `hinhanhdtq`, `magiamgiakhudulich`
- **Bảng ghi (`WRITE`):** Không ghi _(khi bấm Lưu voucher hoặc Thêm vào lịch trình thì gọi luồng `[KH-08]` / `[KH-10]`)_
- **Giao diện / Đầu vào:** Đầu trang hiển thị tóm tắt KDL + băng chuyền các mã giảm giá đang mở của riêng KDL đó (`magiamgiakhudulich`). Thanh chuyển nhanh **Tất cả · Dịch vụ · Điểm tham quan** thuộc KDL đó; bộ lọc chuyên sâu theo cấu trúc nội bộ của KDL (**Khu dịch vụ `khudichvu`**, **Danh mục DV riêng `danhmucdv_kdl`**, **Danh mục DTQ riêng `danhmucdiemthamquan`**), loại DV/DTQ, ngành dịch vụ, khung giờ phục vụ (`khunggiophucvu`), khoảng giá, từ khóa tìm kiếm và phân trang (`page`, `pageSize`). Trên điện thoại bộ lọc gom gọn vào ngăn kéo trượt dưới lên (`Bottom Sheet Filter`).
- **Điều kiện chặn (Validate):** `kdl_ma` giải mã từ `:slug` phải tồn tại; chỉ trả về các DV/DTQ thuộc đúng `kdl_ma` đó và đang có trạng thái duyệt mới nhất là **`DA_DUYET`**.
- **Xử lý chính:** Truy vấn phân trang phía server các DV và/hoặc DTQ thuộc `kdl_ma` kèm khu dịch vụ nội bộ, ảnh chính (`thutu = 0`), **album ảnh tối đa 5 ảnh/sản phẩm** (`hinhanhdvkdl` / `hinhanhdtq`, gom bằng `ROW_NUMBER()`), mức giá hiệu lực thấp nhất và điểm đánh giá. **Bấm vào thân thẻ** (ảnh, mô tả, giá, nút *"Xem chi tiết"*) mở trang chi tiết DV/DTQ đó **cùng tab** kèm `state.from` để nút *"Quay lại"* trỏ về đúng trang khám phá; **bấm đúng dòng tên KDL** trong thẻ hoặc **tiêu đề lớn ở hero** mở trang chi tiết KDL (`/khu-du-lich/:slug`); rời trang thì lưu `scrollY` theo `pathname + search` vào `sessionStorage` và khôi phục khi quay lại bằng Back/Forward. **Rê chuột vào thẻ** sẽ tự đổi ảnh album mỗi **2 giây** (chờ 250ms, mờ dần, có chấm báo ảnh), rời chuột dừng ngay và về ảnh bìa; chỉ chạy trên thiết bị có chuột, tôn trọng `prefers-reduced-motion`, thẻ 1 ảnh đứng yên. Hỗ trợ nút *"Thêm nhanh vào lịch trình"* để khách gom nhiều mục cùng KDL vào chuyến đi.
- **Hệ quả kéo theo:** Không có.

### [KH-06] Thích / Bỏ thích Dịch vụ & Điểm tham quan

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Thích** trên thẻ/chi tiết DV & DTQ + `Sidebar Cá nhân > Yêu thích & KDL đang theo dõi (/tai-khoan/yeu-thich)`
- **Bảng đọc (`READ`):** `dichvu_kdl` / `diem_tham_quan`, `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq`, `thich_dvkdl` / `thich_dtq`
- **Bảng ghi (`WRITE`):** `thich_dvkdl` hoặc `thich_dtq` (`INSERT`/`DELETE`), `dichvu_kdl` hoặc `diem_tham_quan` (`UPDATE *_luotthich`)
- **Giao diện / Đầu vào:** Bấm nút Thích / Bỏ thích trên thẻ hoặc trang chi tiết DV/DTQ.
- **Điều kiện chặn (Validate):** Mục phải đang ở trạng thái `DA_DUYET`.
- **Xử lý chính:** Thêm hoặc xóa dòng `(dvkdl_ma/dtq_ma, kh_ma)` trong bảng thích tương ứng. Danh sách ở `/tai-khoan/yeu-thich` trả kèm **album tối đa 5 ảnh/sản phẩm** để thẻ tự đổi ảnh mỗi **2 giây** khi rê chuột.
- **Hệ quả kéo theo:** Đồng bộ lại cột đếm `dvkdl_luotthich` / `dtq_luotthich`.
- **Tải dần (cuộn):** Trang Yêu thích tải riêng từng tab qua `GET /kh/tuong-tac?loai=dich-vu|diem-tham-quan|khu-du-lich&page=…&pageSize=…`; cuộn tới cuối danh sách tự nạp trang tiếp và **nối vào cuối** (không nháy skeleton), badge số lượng 3 tab lấy từ `so_luong` trong cùng response. Footer cho chọn số dòng (12/24/48) và nhảy tới trang bất kỳ.

### [KH-07] Theo dõi / Bỏ theo dõi Khu du lịch

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Theo dõi** trên trang chi tiết KDL + `Sidebar Cá nhân > Yêu thích & KDL đang theo dõi (/tai-khoan/yeu-thich)`
- **Bảng đọc (`READ`):** `khudulich`, `kh_theodoi_kdl`
- **Bảng ghi (`WRITE`):** `kh_theodoi_kdl` (`INSERT`/`DELETE`), `khudulich` (`UPDATE kdl_theodoi`)
- **Giao diện / Đầu vào:** Bấm nút Theo dõi / Bỏ theo dõi trên trang KDL.
- **Điều kiện chặn (Validate):** `kdl_ma` phải tồn tại.
- **Xử lý chính:** Thêm hoặc xóa dòng `(kdl_ma, kh_ma)` trong `kh_theodoi_kdl`.
- **Hệ quả kéo theo:** Cập nhật bộ đếm `khudulich.kdl_theodoi`; khách bắt đầu (hoặc ngừng) nhận `thongbao_kh` tự động từ KDL đó.
- **Tải dần (cuộn):** Tab "KDL đang theo dõi" dùng chung `GET /kh/tuong-tac?loai=khu-du-lich&page=…&pageSize=…`; cuộn tới cuối tự nạp trang tiếp và nối vào cuối danh sách.

### [KH-08] Xem & Lưu mã giảm giá vào kho cá nhân (Sàn & KDL)

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Săn Voucher (/ma-giam-gia)` & `Sidebar Cá nhân > Kho Voucher đã lưu (/tai-khoan/kho-ma)`
- **Bảng đọc (`READ`):** `magiamgiasan`, `magiamgiakhudulich`, `kho_mggs_kh`, `kho_mggkdl_kh`
- **Bảng ghi (`WRITE`):** `kho_mggs_kh` hoặc `kho_mggkdl_kh` (`INSERT`/`DELETE`), `thongbao_kh` (`INSERT` khi dọn mã hết hạn/bị tắt)
- **Giao diện / Đầu vào:** Bấm "Lưu mã" trên danh sách voucher của Sàn hoặc của KDL; xem trang "Kho voucher của tôi".
- **Điều kiện chặn (Validate):** Mã phải đang khả dụng (`trangthai = TRUE`, `NOW()` nằm trong khoảng hiệu lực, `soluongconlai > 0` — chưa kiểm tra `tongtien` đơn lúc lưu); không lưu trùng mã đã có trong kho.
- **Xử lý chính:** Ghi bản ghi vào `kho_mggs_kh` (mã sàn) hoặc `kho_mggkdl_kh` (mã KDL). Khi khách mở Kho voucher (hoặc qua tiến trình dọn định kỳ / sự kiện tắt mã), các mã đã hết hạn hoặc không còn hiệu lực sẽ tự động được gửi `thongbao_kh` báo cho khách rồi xóa khỏi `kho_mggs_kh` / `kho_mggkdl_kh`.
- **Tải dần (cuộn):** Trang Kho Voucher giữ 2 mục xếp dọc (*Voucher toàn sàn* / *Ưu đãi từ Khu du lịch*), mỗi mục tải độc lập qua `GET /kh/kho-ma?loai=san|kdl&page=…&pageSize=…` (kèm `so_luong` của cả 2 loại); cuộn tới cuối mục nào tự nạp tiếp mục đó và nối vào cuối, bỏ lưu thì dòng biến mất ngay và số lượng mục giảm tại chỗ.
- **Hệ quả kéo theo:** Không trừ `soluongconlai` lúc lưu vào kho (chỉ kiểm tra điều kiện đơn tối thiểu và khóa dòng trừ `soluongconlai` thật khi bấm Đặt đơn).

---

## 3. Lịch trình (Giỏ hàng) & Đặt đơn

### [KH-09] Tạo, xem, sửa, xóa Lịch trình

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Header > Lịch trình của tôi (/lich-trinh)`
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`
- **Bảng ghi (`WRITE`):** `lichtrinh` (`INSERT`/`UPDATE`/`DELETE`)
- **Giao diện / Đầu vào:** Nhập `lt_ten`, `lt_mota` _(không nhập tay `lt_ngaybatdau`/`lt_ngayketthuc` vì hệ thống tự tính theo các vé đã chọn)_; xem danh sách các lịch trình đang mở (`lt_dadat = FALSE`) — các lịch trình đã đặt (`lt_dadat = TRUE`) chuyển sang hiển thị ở mục **Đơn hàng của tôi**.
- **Điều kiện chặn (Validate):** Phải thuộc đúng `req.auth.kh_ma`; mỗi khách hàng chỉ có tối đa **`10` lịch trình đang mở** (`lt_dadat = FALSE`); **chặn sửa/xóa** nếu `lt_dadat = TRUE` (`409 CONFLICT`). Lịch trình đã từng lập hóa đơn — kể cả hóa đơn đã `DA_HUY` — **không thể xóa cứng** (`hoadonkhudulich.lt_ma` là `UNIQUE` + `ON DELETE RESTRICT`): API trả `409 CONFLICT` kèm hướng dẫn nhân bản lịch trình nếu muốn đặt lại.
- **Xử lý chính:** Tạo mới (`lt_dadat = FALSE`, `lt_ngaybatdau = NULL`, `lt_ngayketthuc = NULL`, `lt_thoidiemtao = NOW()`), sửa tên/mô tả hoặc xóa lịch trình chưa đặt.
- **Hệ quả kéo theo:** Khi xóa lịch trình chưa đặt, các dòng `chitietlichtrinh_*` tự xóa theo (`ON DELETE CASCADE`).

### [KH-10] Thêm / Sửa / Xóa Dịch vụ & Điểm tham quan trong Lịch trình

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Thêm vào lịch trình** ở trang chi tiết DV/DTQ & màn chi tiết `/lich-trinh/:id`
- **Bảng đọc (`READ`):** `lichtrinh`, `dichvu_kdl`, `diem_tham_quan`, `chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `doi_tuong_ve`, `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`, `gia_dvkdl`, `giathamquan`, `nganhdichvu`, `phichieckhausan`, `dvkdl_tonngay`, `dtq_tonngay`
- **Bảng ghi (`WRITE`):** `chitietlichtrinh_dvkdl` hoặc `chitietlichtrinh_dtq` (`INSERT`/`UPDATE`/`DELETE`), `lichtrinh` (`UPDATE lt_ngaybatdau, lt_ngayketthuc, lt_thoidiemcapnhat`)
- **Giao diện / Đầu vào:** Chọn lịch trình đang mở (`lt_dadat = FALSE`), chọn đối tượng vé, khung giờ phục vụ, ngày giờ dự kiến đến (`thoidiemdukien`), số lượng vé, ghi chú.
- **Điều kiện chặn (Validate):**
  - Lịch trình thuộc `req.auth.kh_ma` và `lt_dadat = FALSE`
  - DV/DTQ đang `DA_DUYET`, khung giờ đang bật (`kgpvkdl_trangthai = TRUE`) và cặp `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_dvkdl` / `khunggio_dtq`
  - `TIME(thoidiemdukien)` nằm trong khoảng `[kgpvkdl_batdau, kgpvkdl_ketthuc]`
  - Ngày `DATE(thoidiemdukien)` đã được KDL khởi tạo dòng mở bán trong `dvkdl_tonngay` / `dtq_tonngay` và kiểm tra sơ bộ `soluongton >= soluong` ngay lúc thêm/sửa trong lịch trình (chưa khóa trừ tồn; khóa dòng `FOR UPDATE` trừ thật lúc bấm Đặt đơn).
- **Xử lý chính:** Lấy đơn giá hiệu lực mới nhất từ `gia_dvkdl` / `giathamquan` và tỷ lệ chiết khấu hiệu lực từ `phichieckhausan` của ngành lá `ndv_ma`, tính tạm `thanhtien = soluong * dongia` và `ctlt_*_tongtienchieckhau`, ghi vào bảng chi tiết.
- **Hệ quả kéo theo:** Tự động tính lại `lichtrinh.lt_ngaybatdau = MIN(DATE(thoidiemdukien))`, `lichtrinh.lt_ngayketthuc = MAX(DATE(thoidiemdukien))` (về `NULL` nếu lịch trình không còn dòng vé nào) và `lt_thoidiemcapnhat = NOW()`.

### [KH-11] Đặt đơn từ Lịch trình & Quét VietQR chuyển thẳng cho KDL (SePay tự đối soát)

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Lịch trình của tôi (/lich-trinh/:id)` → Nút **Đặt đơn** → Trang thanh toán (`/dat-don/:ltMa`)
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `hoadonkhudulich`, `chitiettrangthai_hdkdl`, `dichvu_kdl`, `diem_tham_quan`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `nganhdichvu`, `phichieckhausan`, `gia_dvkdl`, `giathamquan`, `phuongthucthanhtoan`, `thongtinnhantien_kdl`, `nganhang`, `trangthaidon`
- **Bảng ghi (`WRITE`):** `dvkdl_tonngay` (`UPDATE` khóa dòng), `dtq_tonngay` (`UPDATE` khóa dòng), `magiamgiasan` (`UPDATE` khóa dòng), `magiamgiakhudulich` (`UPDATE` khóa dòng), `chitietlichtrinh_dvkdl` (`UPDATE` chốt giá & chiết khấu), `chitietlichtrinh_dtq` (`UPDATE` chốt giá & chiết khấu), `hoadonkhudulich` (`INSERT`), `hoadonkdltheokdl` (`INSERT` kèm `hdtkdl_madoisoat`), `chitiettrangthai_hdkdl` (`INSERT`), `chitiettrangthai_hdkdl_theokdl` (`INSERT`), `lichtrinh` (`UPDATE lt_dadat = TRUE`), `dichvu_kdl` / `diem_tham_quan` (`UPDATE *_luotmua`), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn lịch trình cần đặt, hiển thị phương thức thanh toán mặc định **"Thanh toán bằng mã QR (VietQR)"** (`pttt_ma = 'THANH_TOAN_QR'`), chọn mã giảm giá sàn _(tùy chọn)_, mã giảm giá riêng cho từng KDL có trong lịch trình _(tùy chọn)_, ghi chú hóa đơn.
- **Điều kiện chặn (Validate):**
  - Khách hàng **đang có 1 đơn hàng khác ở trạng thái `CHO_THANH_TOAN` hoặc `DA_THANH_TOAN`** (`409 CONFLICT` — chỉ mở khóa đặt đơn mới khi đơn trước đó đã đạt `HOAN_THANH` hoặc `DA_HUY`)
  - Lịch trình rỗng (0 dòng chi tiết), `lt_dadat = TRUE`, tồn vé `(DATE(thoidiemdukien), kgpvkdl_ma, dtv_ma)` không đủ, KDL chưa cấu hình tài khoản ngân hàng mặc định `thongtinnhantien_kdl` (có `ttnt_kdl_webhook_secret`), mã giảm giá hết hạn/hết lượt/chưa đủ tổng thành tiền gốc tối thiểu/sai `kdl_ma`.
- **Xử lý chính:** Chạy trong **1 DB Transaction**, sắp xếp khóa tăng dần trước khi `SELECT ... FOR UPDATE`:
  1. Khóa & trừ tồn vé ở `dtq_tonngay` và `dvkdl_tonngay`.
  2. Chốt snapshot `dongia`, `thanhtien` và `ctlt_*_tongtienchieckhau` (theo `phichieckhausan` mới nhất của ngành lá) trên 2 bảng chi tiết.
  3. Gom nhóm các dòng chi tiết theo `kdl_ma`, tính tổng gốc $G_i$, cả Giảm giá KDL (`hdtkdl_tongtiengiamkdl`) và Giảm giá Sàn phân bổ (`hdtkdl_tongtiengiamsan`) đều tính `%` trên thành tiền gốc $G_i$; `hdtkdl_tongtienthanhtoan = MAX(0, G_i - giam_kdl - giam_san)` và `hdtkdl_tienkdlthucnhan = MAX(0, G_i - giam_kdl - chieckhau_san)`.
  4. Khóa & trừ `magiamgiakhudulich` (theo từng KDL) và `magiamgiasan` (trên đơn tổng).
  5. Tạo `hoadonkhudulich` (`lt_ma UNIQUE`, gắn cố định `pttt_ma = 'THANH_TOAN_QR'`) + các dòng `hoadonkdltheokdl` (mỗi KDL có `hdtkdl_madoisoat` duy nhất) + dòng trạng thái khởi tạo **`CHO_THANH_TOAN`** ở cả **`chitiettrangthai_hdkdl`** và **`chitiettrangthai_hdkdl_theokdl`** (**chưa sinh bản ghi vé** cho tới khi SePay Webhook xác nhận nhận tiền; *riêng phần đơn KDL nào có `hdtkdl_tongtienthanhtoan = 0` do giảm giá 100% thì tự động chuyển thẳng lên **`DA_THANH_TOAN`** và phát hành vé ngay lúc đặt đơn, không cần quét QR `0đ`*).
  6. Đặt `lichtrinh.lt_dadat = TRUE` (ẩn khỏi giỏ lịch trình mở và khóa chỉ đọc vĩnh viễn 100% lịch trình + 2 bảng chi tiết).
- **Hết hạn giữ chỗ:** đơn `CHO_THANH_TOAN` quá hạn bị tự hủy và hoàn tồn; lịch trình gốc giữ nguyên `lt_dadat = TRUE` (mỏ neo hóa đơn, `hoadonkhudulich.lt_ma` là `UNIQUE` + `ON DELETE RESTRICT`) và hệ thống **tạo bản sao lịch trình mới cùng tên** (`lt_dadat = FALSE`) trả về giỏ để khách sửa/đặt lại — không tạo tiền tố "Đặt lại - …", không báo KDL.
- **Hiển thị phía khách:** Khách chỉ thấy **giá khách trả** và các khoản **giảm giá** (KDL/Sàn). Tuyệt đối không trả về/hiển thị phí chiết khấu Sàn (`chiet_khau_dv`, `chiet_khau_dtq`, `tong_chieckhau`), `tongtienchieckhau` hay phần KDL thực nhận (`tien_kdl_thuc_nhan`) trong mọi API/UI của KH và khách vãng lai.
- **Hệ quả kéo theo:** Tăng `dvkdl_luotmua` / `dtq_luotmua`; màn thanh toán hiển thị đồng thời các **Thẻ QR thanh toán VietQR riêng cho từng KDL** `(nganhang.nhg_bin, thongtinnhantien_kdl, hdtkdl_tongtienthanhtoan, hdtkdl_madoisoat)` kèm cơ chế **tự động kiểm tra trạng thái realtime (`polling 3–5s` / `SSE`)** — vừa quét chuyển tiền xong là thẻ KDL đó tự nhảy sang tích xanh **`DA_THANH_TOAN`** và phát hành vé điện tử ngay lập tức; gửi `thongbao_kh` & `thongbao_kdl`.

### [KH-12] Nhân bản (Clone) Lịch trình cũ để đặt lại

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Nút **Nhân bản / Đặt lại** trong `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang)`
- **Bảng đọc (`READ`):** `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `gia_dvkdl`, `giathamquan`, `nganhdichvu`, `phichieckhausan`
- **Bảng ghi (`WRITE`):** `lichtrinh` (`INSERT`), `chitietlichtrinh_dvkdl` (`INSERT`), `chitietlichtrinh_dtq` (`INSERT`)
- **Giao diện / Đầu vào:** Bấm "Đặt lại / Nhân bản lịch trình" từ một hóa đơn cũ, chọn/điều chỉnh ngày dự kiến mới.
- **Điều kiện chặn (Validate):** Lịch trình gốc phải thuộc `req.auth.kh_ma`; số lượng lịch trình đang mở (`lt_dadat = FALSE`) của KH chưa chạm trần `10`.
- **Xử lý chính:** Tạo bản ghi `lichtrinh` mới (`lt_dadat = FALSE`), sao chép các dòng DV/DTQ còn đang `DA_DUYET` kèm đơn giá & chiết khấu hiện hành và tự gán `lt_ngaybatdau`/`lt_ngayketthuc`.
- **Hệ quả kéo theo:** Lịch trình cũ và hóa đơn cũ giữ nguyên tuyệt đối không bị ảnh hưởng.

---

## 4. Hóa đơn, Hủy đơn, Sự cố & Đánh giá

### [KH-13] Xem lịch sử, chi tiết Hóa đơn & Vé điện tử Check-in

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang)`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `khudulich`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `trangthaidon`, `phuphi_hdkdl`, `hoantien_kdl`, `thongtinnhantien_kh`, `phuongthucthanhtoan`, `thongtinnhantien_kdl`, `nganhang`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `dichvu_kdl`, `diem_tham_quan`, `khunggiophucvu`, `doi_tuong_ve`
- **Bảng ghi (`WRITE`):** Không ghi
- **Giao diện / Đầu vào:** Lọc theo trạng thái đơn (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `HOAN_THANH`, `DA_HUY`), khoảng ngày, phân trang; mở xem chi tiết 1 hóa đơn, danh sách vé điện tử và tiến độ các phiếu hoàn tiền (nếu có).
- **Điều kiện chặn (Validate):** Chỉ được xem hóa đơn có `kh_ma = req.auth.kh_ma`.
- **Xử lý chính:** Hiển thị tổng tiền dịch vụ, tổng tiền điểm tham quan, giảm giá, phụ phí, phần tách theo từng KDL kèm **trạng thái & tiến độ check-in vé của từng KDL (`Đã check-in X/Y vé`)**, lịch sử trạng thái đơn tổng (`chitiettrangthai_hdkdl`) và danh sách phiếu hoàn tiền `hoantien_kdl` (cả hoàn tiền thừa hủy đơn lẫn hoàn sự cố, kèm ảnh minh chứng chuyển tiền `ht_kdl_hinhanh` và cụm nút xác nhận nhận tiền của `[KH-15]`); mọi tên KDL, DV, DTQ bấm vào đều mở trang chi tiết ở **tab mới**. Phần KDL nào đang `CHO_THANH_TOAN` thì hiện mã **QR VietQR của chính KDL đó** (`thongtinnhantien_kdl` + `hdtkdl_madoisoat`, tự động cập nhật sang `DA_THANH_TOAN` ngay khi SePay nhận tiền); phần KDL nào đã `DA_THANH_TOAN` hoặc `HOAN_THANH` thì hiển thị danh sách **Mã vé điện tử (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma`) kèm QR từng vé** và nút nổi bật **"Xuất trình vé"** mở thẳng chế độ thẻ vé toàn màn hình `[KH-19]`.
- **Hệ quả kéo theo:** Không có.
- **Tải dần (cuộn):** Danh sách đơn nạp theo trang (mặc định 12 dòng, chọn 12/24/48 ở footer); cuộn tới cuối tự nạp trang tiếp và nối vào cuối, footer cho chọn số dòng và nhảy tới trang bất kỳ. Đổi bộ lọc trạng thái thì quay về trang 1.

### [KH-19] Xuất trình vé điện tử tại cổng Khu du lịch

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** Tab giữa **Xuất trình vé** trên `MobileBottomNav` điện thoại · `Sidebar Cá nhân > Xuất trình vé điện tử (/tai-khoan/ve-cua-toi)` · Nút **Xuất trình vé** trong Chi tiết đơn hàng `[KH-13]`
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl_theokdl`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `khudulich`, `khudichvu`, `kdv_dichvu`, `dichvu_kdl`, `diem_tham_quan`, `khunggiophucvu`, `doi_tuong_ve`
- **Bảng ghi (`WRITE`):** Không ghi _(việc ghi nhận check-in do nhân viên KDL thực hiện tại `[KDL-14]` khi quét QR hoặc tra mã vé)_
- **Giao diện / Đầu vào:** Thiết kế chuyên biệt cho màn hình dọc điện thoại khi khách đứng tại cổng soát vé:
  - Mặc định mở tab **Vé sẵn sàng sử dụng** (thuộc các phần đơn KDL đang ở `DA_THANH_TOAN`), **tự động ghim nhóm vé có ngày dự kiến `DATE(thoidiemdukien) = Hôm nay` lên đầu**, gom theo Khu du lịch → Khu dịch vụ (`khudichvu`) → Mục DV/DTQ & Khung giờ (`kgpvkdl_batdau – kgpvkdl_ketthuc`); có tab phụ xem lại vé đã sử dụng / đơn `HOAN_THANH`.
  - Khi bấm mở 1 mục hoặc chế độ toàn màn hình: cho phép **vuốt ngang từng thẻ vé (`Vé 1/N`, `Vé 2/N`...)** trong đoàn bằng 1 ngón tay, hiển thị **Mã QR kích thước lớn độ tương phản cao** ở chính giữa + **Mã vé chữ lớn (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma` — ngoại lệ được hiển thị công khai)**, loại đối tượng vé (`dtv_ten`), tên KDL & tên DV/DTQ (bấm mở tab mới).
  - Các vé chưa check-in (`*_thoidiemcheckin IS NULL`) hiển thị nổi bật lên trước; vé đã check-in được đóng dấu *"Đã check-in lúc HH:mm"* và đẩy xuống cuối danh sách của mục đó để khách không đưa quét nhầm vé đã dùng.
- **Điều kiện chặn (Validate):** Chỉ trả về vé thuộc hóa đơn của chính `req.auth.kh_ma` và phần đơn `hoadonkdltheokdl` không ở trạng thái `DA_HUY` (đơn `CHO_THANH_TOAN` chưa sinh vé nên hướng dẫn khách hoàn tất thanh toán trước).
- **Xử lý chính:** Truy vấn danh sách vé điện tử của khách, sắp xếp ưu tiên vé chưa check-in của ngày hôm nay lên đầu và sinh mã QR chuẩn chứa định danh vé để nhân viên KDL quét nhanh tại `[KDL-14]`.
- **Hệ quả kéo theo:** Không có.

### [KH-14] Hủy đơn hàng (`DA_HUY`)

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Hủy đơn**
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, `phuphihuydonkdl`, `thongtinnhantien_kh`, `nganhang`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `gia_dvkdl`, `giathamquan`, `phichieckhausan`
- **Bảng ghi (`WRITE`):** `thongtinnhantien_kh` (`INSERT` nếu thêm nhanh TK mới), `phuphi_hdkdl` (`INSERT` nếu đã thanh toán), `hoantien_kdl` (`INSERT` tự động nếu có tiền thừa hoàn trả khách), `hoadonkdltheokdl` (`UPDATE`), `hoadonkhudulich` (`UPDATE`), `dvkdl_tonngay` (`UPDATE` hoàn vé), `dtq_tonngay` (`UPDATE` hoàn vé), `magiamgiasan` / `magiamgiakhudulich` (`UPDATE` hoàn lượt khi hủy lúc `CHO_THANH_TOAN`), `chitiettrangthai_hdkdl` (`INSERT`), `chitiettrangthai_hdkdl_theokdl` (`INSERT`), `lichtrinh` (`INSERT` bản clone mở mới), `chitietlichtrinh_dvkdl` (`INSERT` bản clone), `chitietlichtrinh_dtq` (`INSERT` bản clone), `thongbao_kh` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:** Chọn hóa đơn muốn hủy (hủy nguyên đơn tổng), nhập lý do hủy; nếu đơn đang ở `DA_THANH_TOAN` và còn phần tiền thừa sau phí hủy (`tongtienthanhtoan - phuphi > 0`), khách hàng bắt buộc chọn **1 tài khoản nhận tiền hoàn** từ `thongtinnhantien_kh` (mặc định chọn sẵn tài khoản `ttnt_kh_macdinh = TRUE`, hỗ trợ thêm nhanh tài khoản mới ngay trên hộp thoại hủy).
- **Điều kiện chặn (Validate):**
  - Hóa đơn thuộc `req.auth.kh_ma` và đang ở `CHO_THANH_TOAN` hoặc `DA_THANH_TOAN`.
  - Nếu đang `DA_THANH_TOAN`, bắt buộc thỏa **đồng thời 3 điều kiện**: (1) **0 vé nào** trong toàn bộ hóa đơn đã check-in (`ve_*_thoidiemcheckin IS NULL` 100%), (2) với từng KDL `DA_THANH_TOAN`, nếu có cấu hình `pphd_kdl_thoigiandoi` thì `NOW() < MIN(ctlt_*_thoidiemdukien của KDL đó) - pphd_kdl_thoigiandoi (giờ)` (`NULL` = không giới hạn, `0` = hủy được đến sát giờ nhận vé), (3) `NOW() < MIN(ctlt_*_thoidiemdukien)` toàn đơn; và nếu có tiền thừa cần hoàn thì tài khoản `thongtinnhantien_kh` được chọn phải thuộc chính `req.auth.kh_ma`.
- **Xử lý chính:** Trong transaction: nếu đơn đang `CHO_THANH_TOAN` thì hủy miễn phí (`0đ` phụ phí, hoàn tồn vé & lượt voucher); nếu đơn đang `DA_THANH_TOAN` thì tính phí hủy `MIN(hdtkdl_tongtienthanhtoan, G_i * pphd_kdl_phantram / 100)` từ mốc `phuphihuydonkdl` gần nhất của từng KDL, ghi `phuphi_hdkdl`, cập nhật `hdtkdl_tongtienphuphi` và `hdtkdl_tienkdlthucnhan` = phí hủy sau trừ `%` chiết khấu Sàn (giữ nguyên `hdtkdl_tongtienthanhtoan` ban đầu để lưu vết SePay), hoàn tồn vé `*_tonngay` (vô hiệu hóa toàn bộ vé đã sinh), đồng thời với mỗi KDL có tiền thừa `(hdtkdl_tongtienthanhtoan - hdtkdl_tongtienphuphi) > 0` thì **tự động tạo phiếu `hoantien_kdl`** (`ycxlsc_kdl_ma = NULL`, `ht_kdl_sotienhoan = tongtienthanhtoan - tongtienphuphi`, `ht_kdl_trangthai = 'CHO_CHUYEN_TIEN'`, `ht_kdl_trangthaihoantien = FALSE`) gắn vào `thongtinnhantien_kh` khách đã chọn. Ghi **`DA_HUY`** vào cả `chitiettrangthai_hdkdl` và mọi **`chitiettrangthai_hdkdl_theokdl`**, đồng thời **tự động Clone sẵn 1 lịch trình mở mới (`lt_dadat = FALSE`)** (nếu số lịch trình mở `< 10`) để KH sửa và đặt lại ngay.
- **Hệ quả kéo theo:** Gửi `thongbao_kh` xác nhận hủy (kèm link sang lịch trình nháp vừa được nhân bản) và `thongbao_kdl` báo cho các KDL liên quan (nếu có phiếu `hoantien_kdl` tiền thừa thì nhắc KDL chuyển hoàn & lưu ảnh minh chứng); mở khóa cho KH đặt đơn mới.

### [KH-15] Gửi yêu cầu xử lý sự cố & Xác nhận đã nhận tiền hoàn (hoặc Khiếu nại chưa nhận)

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Báo sự cố / Khiếu nại** & Khối **Phiếu hoàn tiền — Xác nhận đã nhận tiền** (trên từng phần đơn KDL)
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl_theokdl`, `yeucauxulysuco_dtq`, `minhchungsuco_ha_kdl`, `hoantien_kdl`, `thongtinnhantien_kh`, `nganhang`
- **Bảng ghi (`WRITE`):** `thongtinnhantien_kh` (`INSERT` nếu thêm nhanh TK mới), `yeucauxulysuco_dtq` (`INSERT`), `minhchungsuco_ha_kdl` (`INSERT`), `hoantien_kdl` (`UPDATE ht_kdl_trangthai, ht_kdl_trangthaihoantien, ht_kdl_thoidiemhoantien, ht_kdl_lydokhieunai`), `thongbao_san` (`INSERT`), `thongbao_kdl` (`INSERT`)
- **Giao diện / Đầu vào:**
  1. **Gửi yêu cầu xử lý sự cố:** Chọn KDL cần khiếu nại trong hóa đơn của mình, nhập tiêu đề (`ycxlsc_kdl_ten`), mô tả sự cố (`ycxlsc_kdl_mota`), chọn **tài khoản nhận tiền hoàn** từ `thongtinnhantien_kh` (mặc định chọn sẵn tài khoản `ttnt_kh_macdinh = TRUE` hoặc thêm nhanh tài khoản mới), tải lên các hình ảnh minh chứng sự cố (`minhchungsuco_ha_kdl`).
  2. **Xem minh chứng chuyển tiền & Bấm xác nhận đã nhận tiền (`hoantien_kdl`):** Dùng chung cho cả phiếu hoàn sự cố (`ycxlsc_kdl_ma IS NOT NULL`) và phiếu hoàn tiền thừa hủy đơn (`ycxlsc_kdl_ma IS NULL`). Khi KDL (hoặc Sàn) đã chuyển khoản và tải lên ảnh minh chứng (`ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN'`), giao diện hiển thị rõ **ảnh biên lai chuyển tiền (`ht_kdl_hinhanh`)** phóng to được, ghi chú người chuyển (`ht_kdl_ghichuchuyen`), thời điểm chuyển (`ht_kdl_thoidiemchuyen`), cùng **nút chính màu xanh `"Xác nhận đã nhận tiền"`** và nút phụ `"Khiếu nại chưa nhận được tiền"` (mở ô nhập `ht_kdl_lydokhieunai`).
- **Điều kiện chặn (Validate):**
  - Khi báo sự cố: cặp `(hd_kdl_ma, kdl_ma)` thuộc hóa đơn của `req.auth.kh_ma`, trạng thái mới nhất của `hoadonkdltheokdl` là **`DA_THANH_TOAN` hoặc `HOAN_THANH`**, tài khoản `thongtinnhantien_kh` thuộc `req.auth.kh_ma`, file ảnh hợp lệ.
  - Khi xác nhận / khiếu nại tiền hoàn: phiếu `hoantien_kdl` phải có `kh_ma = req.auth.kh_ma` và đang ở trạng thái **`'CHO_KHACH_XAC_NHAN'`** (nếu bấm khiếu nại bắt buộc nhập `ht_kdl_lydokhieunai` không rỗng).
- **Xử lý chính:**
  - *Lập sự cố:* Trong transaction tạo `yeucauxulysuco_dtq` (`ycxlsc_kdl_trangthaixuly = FALSE`, `ycxlsc_kdl_thoidiemlap = NOW()`) và `minhchungsuco_ha_kdl`.
  - *Khách bấm `"Xác nhận đã nhận tiền"`:* Cập nhật `ht_kdl_trangthai = 'DA_HOAN_TIEN'`, `ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()` *(nếu sau **72 giờ** kể từ `ht_kdl_thoidiemchuyen` khách không bấm xác nhận cũng không khiếu nại thì tiến trình nền tự động chốt `'DA_HOAN_TIEN'`)*.
  - *Khách bấm `"Khiếu nại chưa nhận được tiền"`:* Cập nhật `ht_kdl_trangthai = 'KHIEU_NAI_CHUA_NHAN'`, ghi `ht_kdl_lydokhieunai` để chuyển lên Admin Sàn phân xử tại `[SAN-10]`.
- **Hệ quả kéo theo:** Lập sự cố hoặc khiếu nại chưa nhận tiền → tự động gửi `thongbao_san` và `thongbao_kdl`; Khách bấm xác nhận đã nhận tiền → gửi `thongbao_kdl` (+ `thongbao_san`) hoàn tất quy trình hoàn tiền.

### [KH-16] Đánh giá Dịch vụ / Điểm tham quan / Phục vụ KDL

- **Actor:** KH (đã đăng nhập)
- **Vị trí giao diện:** `Sidebar Cá nhân > Đơn hàng của tôi (/tai-khoan/don-hang/:id)` → Nút **Đánh giá** (mở riêng cho từng KDL đã đạt `HOAN_THANH`)
- **Bảng đọc (`READ`):** `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl_theokdl`, `lichtrinh`, `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `ve_dv_kdl`, `ve_dtq_kdl`, `dichvu_kdl`, `diem_tham_quan`, `danhgiakdl`, `danhgiadiemthamquan`, `danhgiaphucvukdl`
- **Bảng ghi (`WRITE`):** `danhgiakdl` / `danhgiadiemthamquan` / `danhgiaphucvukdl` (`INSERT`), `khudulich` (`UPDATE kdl_danhgia`), `loaidichvukdl` (`UPDATE ldvkql_danhgia`), `loaidiemthamquan` (`UPDATE ldtq_danhgia`)
- **Giao diện / Đầu vào:** Trên từng phần đơn KDL đã đạt `HOAN_THANH`, chọn số sao (`1..5`), viết nhận xét, tải ảnh/video đính kèm cho chất lượng phục vụ KDL hoặc cho từng DV, DTQ đã thực tế check-in.
- **Điều kiện chặn (Validate):**
  - Hóa đơn thuộc `req.auth.kh_ma` và phần đơn `hoadonkdltheokdl` của KDL tương ứng đã ở trạng thái **`HOAN_THANH`**
  - Với `danhgiakdl` / `danhgiadiemthamquan`: mục `dvkdl_ma` / `dtq_ma` phải thuộc phần đơn KDL đó **và có ít nhất 1 vé đã check-in** (`ve_dv_kdl_thoidiemcheckin IS NOT NULL` / `ve_dtq_kdl_thoidiemcheckin IS NOT NULL`)
  - Khóa chính `(dvkdl_ma, hd_kdl_ma)`, `(dtq_ma, hd_kdl_ma)` và `(hd_kdl_ma, kdl_ma)` chặn cứng việc đánh giá trùng 2 lần cho cùng 1 mục trong cùng 1 hóa đơn (`409 DUPLICATE_RESOURCE`).
- **Xử lý chính:** Lưu nhận xét vào bảng đánh giá tương ứng trong transaction.
- **Hệ quả kéo theo:** Tính lại điểm trung bình cộng `ROUND(AVG(sao), 2)`: `kdl_danhgia` tính gộp cả 3 bảng đánh giá thuộc KDL đó (`danhgiaphucvukdl` + `danhgiakdl` + `danhgiadiemthamquan`), `ldvkql_danhgia` theo các dịch vụ cùng loại và `ldtq_danhgia` theo các điểm tham quan cùng loại.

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
- **Hệ quả kéo theo:** Cập nhật số lượng thông báo chưa đọc trên thanh Header (đánh dấu đã đọc cập nhật tại chỗ, không nạp lại cả trang nên không mất vị trí cuộn).
- **Tải dần (cuộn):** Hộp thư cuộn tới đâu tải tới đó qua `GET /kh/thong-bao?page=…&pageSize=…`; dòng vừa đánh dấu đã đọc vẫn nằm trong danh sách (mờ đi) cho tới khi đổi bộ lọc hoặc tải lại.
