# 10 — Danh mục & phân loại chức năng hệ thống

> **Phạm vi:** toàn bộ chức năng của 3 vai trò Khách hàng (`KH`), Khu du lịch (`KDL`), Admin Sàn (`SAN`) và nhóm chức năng công khai/hạ tầng.
> **Cách phân loại:** *chức năng đơn* · *danh mục nền tảng* · *chức năng tra cứu* · *chức năng luồng* · *phụ lục dùng chung*.
> **Nguồn đối chiếu:** `backend/src/routes/**` (30 tệp), `backend/db/migrations/001_init_schema.sql` (75 bảng), `backend/tests/**` (22 tệp), `frontend/src/routes/**` và `frontend/src/pages/**` (55 trang).
> **Tài liệu liên quan:** `05_chuc_nang_khach_hang.md`, `06_chuc_nang_kdl.md`, `07_chuc_nang_admin_san.md` (đặc tả gốc), `02_business_flows.md` (7 luồng nghiệp vụ gốc), `08_architecture.md`, `09_handover_state_and_traps.md`.
> **Phiên bản:** 27/12/2026 — lập sau khi Gói `6B` hoàn tất (16/16 gói `[DONE]`).

---

## 0. Cách đọc tài liệu

### 0.1 Bốn nhóm chức năng và tiêu chí phân loại

| Nhóm | Định nghĩa | Tiêu chí nhận diện | Số lượng |
|---|---|---|---|
| **Chức năng đơn** | Một actor thao tác trên dữ liệu thuộc quyền mình; CRUD hoặc một hành động duy nhất; không sinh chứng từ tài chính; không mở vòng đời trạng thái liên actor. | 1 actor · 1–3 bảng · làm xong là kết thúc | **25** |
| **Danh mục nền tảng** | Danh mục gốc do Sàn quản trị nhưng **mọi actor dùng chung** (đối tượng vé, ngân hàng, loại DV/DTQ, cây ngành, phí chiết khấu). | Không thuộc riêng một actor · ảnh hưởng toàn hệ thống | **4** |
| **Chức năng tra cứu & tổng hợp** | Màn hình **chỉ đọc** hoặc tổng hợp số liệu; không tạo/sửa dữ liệu nghiệp vụ (ngoài cờ “đã đọc”). | Không thay đổi trạng thái chứng từ | **9** |
| **Chức năng luồng** | Chuỗi ≥ 2 bước có **chuyển trạng thái** và/hoặc ≥ 2 actor; sinh chứng từ (hóa đơn, vé, phiếu thu/chi, phiếu hoàn). | Có ràng buộc thứ tự · có hiệu ứng dây chuyền | **15** |
| **Phụ lục — dùng chung** | Chức năng phục vụ công khai/hạ tầng, không gắn với một actor đăng nhập. | Không tính vào 53 mã chính | **6** |

> **Quy ước đã chốt:** màn hình chỉ đọc **không** xếp vào “chức năng đơn”; chúng nằm ở mục 4 (tra cứu & tổng hợp). Danh mục gốc của Sàn **tách riêng** ở mục 3 thay vì trộn vào đơn của Sàn.
>
> **Vì sao 15 luồng:** `02_business_flows.md` mô tả 7 luồng nghiệp vụ gốc. Tài liệu này tách theo **đúng mã chức năng có trạng thái luồng** (4 của KH, 6 của KDL, 5 của Sàn) để mỗi luồng truy vết được tới một màn hình và một nhóm API. Các chuỗi không có mã luồng riêng (ví dụ đăng ký KDL) được mô tả như **chuỗi chức năng đơn** ở mục 2.

### 0.2 Thang “Trạng thái kiểm thử”

| Mức | Ý nghĩa |
|---|---|
| **100%** | Có test tự động cho nghiệp vụ chính **và** nhánh lỗi/phân quyền; trang UI thật đã được kiểm end-to-end khi hoàn tất gói tương ứng (ghi trong `09_handover_state_and_traps.md`). |
| **90%** | Có test nghiệp vụ; thiếu test riêng cho một nhánh phụ, hoặc UI chưa được kiểm lại sau lần thay đổi gần nhất. |
| **80%** | Chỉ có test validator/guard cho chức năng, chưa có test luồng đầy đủ. |

> Đây là **độ phủ kiểm chứng**, không phải “% hoàn thành code”. Mọi chức năng dưới đây đều đã có code chạy được; cột này cho biết mức độ đã được chứng minh bằng test/UI thật.

### 0.3 Quy ước viết

- **Mã chức năng** giữ nguyên hệ mã của dự án: `KH-xx`, `KDL-xx`, `SAN-xx`; nhóm phụ lục dùng `PUB-xx`.
- **Không** hiển thị bất kỳ khóa kỹ thuật `*_ma` nào trên UI (ngoại lệ có chủ đích: `hdtkdl_madoisoat`, `pttps_ma`, `pttg_ma`, `ve_dv_kdl_ma`, `ve_dtq_kdl_ma` — là mã khách/KDL cần đọc). Tài liệu này cũng không chép giá trị khóa.
- Mọi tên KDL/DV/DTQ trên UI đều bọc `<EntityNewTabLink/>` (mở tab mới, kèm `?preview=kdl|san` khi người xem là chủ thể).
- Mật khẩu (hash), webhook secret không bao giờ trả về API; API nhận secret theo kiểu **ghi-only** (để trống = giữ nguyên).
- Tiền hiển thị bằng `formatCurrencyVND`; số tiền tính bằng `BigInt`/chuỗi ở backend, làm tròn 2 chữ số khi trả DTO.

---

## 1. Tổng quan hệ thống chức năng

### 1.1 Số lượng theo actor và nhóm

| Nhóm | Khách hàng | Khu du lịch | Admin Sàn | Tổng |
|---|---:|---:|---:|---:|
| Chức năng đơn | 10 | 12 | 3 | **25** |
| Danh mục nền tảng | — | — | 4 | **4** |
| Chức năng tra cứu & tổng hợp | 5 | 1 | 3 | **9** |
| Chức năng luồng | 4 | 6 | 5 | **15** |
| **Tổng** | **19** | **19** | **15** | **53** |
| *Phụ lục dùng chung* | — | — | — | *6* |

### 1.2 Mười lăm chức năng luồng

| # | Mã | Tên luồng | Actor chính | Đối tác |
|---|---|---|---|---|
| 1 | `KH-11` | Đặt đơn từ lịch trình → VietQR → SePay → sinh vé | KH | KDL, hệ thống |
| 2 | `KH-14` | Hủy đơn → phí hủy → hoàn tiền thừa → nhân bản lịch trình | KH | KDL, Sàn |
| 3 | `KH-15` | Báo sự cố → hoàn tiền → khách xác nhận 72h / khiếu nại | KH | KDL, Sàn |
| 4 | `KH-16` | Đánh giá dịch vụ / điểm tham quan | KH | KDL, Sàn |
| 5 | `KDL-08` | Gửi duyệt Dịch vụ / Điểm tham quan | KDL | Sàn |
| 6 | `KDL-11` | Đề xuất danh mục gốc lên Sàn | KDL | Sàn |
| 7 | `KDL-14` | Check-in vé → tự hoàn thành (+ lưu minh chứng hoàn tiền) | KDL | KH, Sàn |
| 8 | `KDL-15` | Phản hồi đánh giá của khách | KDL | KH |
| 9 | `KDL-17` | Gửi thông báo cho khách theo dõi | KDL | KH |
| 10 | `KDL-19` | Tất toán phí sàn (phiếu PTTPS) | KDL | Sàn, SePay |
| 11 | `SAN-06` | Duyệt / từ chối / đình chỉ Dịch vụ | Sàn | KDL |
| 12 | `SAN-07` | Duyệt / từ chối / đình chỉ Điểm tham quan | Sàn | KDL |
| 13 | `SAN-10` | Phân xử sự cố & hoàn tiền | Sàn | KH, KDL |
| 14 | `SAN-13` | Gửi thông báo cho KDL / KH | Sàn | KDL, KH |
| 15 | `SAN-15` | Trả tiền trợ giá mã giảm giá Sàn (phiếu PTTG) | Sàn | KDL, SePay |

### 1.3 Chuỗi giá trị xuyên actor

```
KDL: danh mục nội bộ → sản phẩm (DV/DTQ) → gửi duyệt ─┐
SAN: danh mục nền tảng → duyệt/từ chối/đình chỉ ◄──────┘ → sản phẩm công khai
KH : khám phá → lịch trình → đặt đơn → VietQR/SePay → vé → check-in → hoàn thành
                                          │                    │
                                          ├─ hủy đơn/hoàn tiền │
                                          └─ sự cố/hoàn tiền ──┘
KDL ⇄ SAN: quyết toán 2 chiều (PTTPS phí sàn / PTTG trợ giá) qua SePay
KH ⇄ KDL ⇄ SAN: đánh giá → phản hồi → cảnh báo chất lượng → thống kê
```

---

## 2. Chức năng đơn (25)

### 2.1 Khách hàng — 10 chức năng

#### KH-01 · Đăng ký tài khoản khách hàng
- **Actor / Dữ liệu:** Khách hàng (công khai) · `khachhang`
- **API / UI:** `POST /api/public/auth/kh/dang-ky` · `/dang-ky` → `pages/auth/KhRegisterPage.jsx`
- **Mô tả:** Khách tự tạo tài khoản bằng họ tên, giới tính, ngày sinh, số điện thoại, email và mật khẩu. Hệ thống sinh `kh_ma`, băm mật khẩu bằng bcrypt; tài khoản dùng được ngay, không qua bước duyệt.
- **Quy tắc:** Số điện thoại và email không được trùng tài khoản khác; số điện thoại theo định dạng Việt Nam (10 số bắt đầu bằng 0); mật khẩu phải có cả chữ và số; xác nhận mật khẩu phải khớp, nếu lệch trả `422`.
- **Kiểm thử:** 100% — `passwordConfirm.test.js` (PWD.1), `chang1.test.js` §5 (validator SĐT/mật khẩu) và §7 (HTTP 422/200).

#### KH-02 · Đăng nhập khách hàng
- **Actor / Dữ liệu:** Khách hàng (công khai) · `khachhang`
- **API / UI:** `POST /api/public/auth/kh/dang-nhap` · `/dang-nhap` → `pages/auth/KhLoginPage.jsx`
- **Mô tả:** Khách đăng nhập bằng số điện thoại + mật khẩu, nhận JWT mang `role=KH`. Mọi API `/api/kh/*` chỉ lấy `kh_ma` từ token, bỏ qua mọi `kh_ma` client gửi trong body.
- **Quy tắc:** Sai mật khẩu **5 lần liên tiếp** bị khóa tạm **15 phút** và trả `429 RATE_LIMITED`; token sai/hết hạn trả `401`; vai trò khác gọi nhầm nhánh trả `403`.
- **Kiểm thử:** 100% — `chang1.test.js` §3 (rate limit), §7 (phân quyền 401/403).

#### KH-03 · Hồ sơ cá nhân, đổi mật khẩu & tài khoản nhận hoàn tiền
- **Actor / Dữ liệu:** Khách hàng · `khachhang`, `thongtinnhantien_kh`, `nganhang`
- **API / UI:** `GET/PUT /api/kh/ho-so`, `PUT /api/kh/doi-mat-khau`, `GET|POST|PUT|DELETE /api/kh/tai-khoan-nhan-tien` · `/tai-khoan/ho-so` → `pages/kh/KhProfilePage.jsx`
- **Mô tả:** Khách xem/sửa họ tên, giới tính, ngày sinh, email; đổi mật khẩu; khai báo một hoặc nhiều tài khoản ngân hàng để nhận tiền hoàn và chọn **một tài khoản mặc định**.
- **Quy tắc:** Đổi mật khẩu phải xác thực mật khẩu hiện tại và xác nhận mật khẩu mới khớp (`PWD.2`). Tên chủ tài khoản lưu dạng **IN HOA không dấu**; số tài khoản + ngân hàng là khóa ghép nên không được trùng; tài khoản nhận hoàn phải **thuộc đúng khách đang đăng nhập** (đối chiếu khi lập phiếu hoàn ở luồng `KH-15`).
- **Kiểm thử:** 90% — `passwordConfirm.test.js` (PWD.2), `chang1.test.js` §5 (chuẩn hóa tên chủ TK); chưa có test riêng cho CRUD tài khoản nhận tiền.

#### KH-06 · Thích / bỏ thích Dịch vụ & Điểm tham quan
- **Actor / Dữ liệu:** Khách hàng · `thich_dvkdl`, `thich_dtq`, `dichvu_kdl`, `diem_tham_quan`
- **API / UI:** `POST|DELETE /api/kh/tuong-tac/:type/:slug`, `GET /api/kh/tuong-tac` · nút thích trên trang chi tiết, danh sách tại `/tai-khoan/yeu-thich` → `pages/kh/KhFavoritesPage.jsx`
- **Mô tả:** Bật/tắt trạng thái yêu thích cho một dịch vụ hoặc điểm tham quan; danh sách yêu thích gộp cả hai loại, trả kèm slug để mở lại trang chi tiết và `hinh_anh` (tối đa 5 ảnh album) để thẻ tự đổi ảnh khi rê chuột.
- **Quy tắc:** Chỉ tương tác được với sản phẩm có lần duyệt **mới nhất** là `DA_DUYET`; mỗi lần thay đổi **đếm lại** `*_luotthich` bằng `COUNT(*)` (không cộng/trừ mù để tránh lệch); thao tác nằm trong transaction.
- **Kiểm thử:** 100% — `slice_3B.test.js` 3B.1 (INSERT + đếm lại), 3B.3 (chặn DV/DTQ chưa duyệt), 3B.7 (đúng bảng/cột).

#### KH-07 · Theo dõi / bỏ theo dõi Khu du lịch
- **Actor / Dữ liệu:** Khách hàng · `kh_theodoi_kdl`, `khudulich`
- **API / UI:** `POST|DELETE /api/kh/tuong-tac/kdl/:slug`, `GET /api/kh/tuong-tac/trang-thai` · nút “Theo dõi” trên trang KDL
- **Mô tả:** Khách theo dõi một KDL để nhận thông báo khi KDL phát hành mã giảm giá hoặc gửi bản tin; trạng thái được hỏi riêng để tô đúng nút khi mở trang.
- **Quy tắc:** Đếm lại `kdl_theodoi` bằng `COUNT(*)` sau mỗi thay đổi; route trạng thái phải khai báo **trước** route `/:type/:slug` để không bị nuốt; KDL không tồn tại trả `404`.
- **Kiểm thử:** 100% — `slice_3B.test.js` 3B.4, 3B.5 (danh sách tương tác đủ 3 nhóm), 3B.7.

#### KH-08 · Xem & lưu mã giảm giá vào kho cá nhân
- **Actor / Dữ liệu:** Khách hàng · `magiamgiasan`, `magiamgiakhudulich`, `kho_mggs_kh`, `kho_mggkdl_kh`
- **API / UI:** `GET|POST|DELETE /api/kh/kho-ma` · `/ma-giam-gia` (`KhVoucherCenterPage`) và `/tai-khoan/kho-ma` (`KhSavedVouchersPage`)
- **Mô tả:** Khách xem các mã còn hiệu lực (mã toàn sàn + mã từng KDL), lưu vào kho cá nhân để dùng khi đặt đơn, hoặc bỏ lưu. Trang săn mã công khai ẩn mã gốc, chỉ hiện mô tả và mức giảm.
- **Quy tắc:** Chỉ lưu được mã đang bật, còn trong thời gian hiệu lực và còn lượt; mỗi mã lưu tối đa một lần/khách; **kho tự dọn** mã hết hạn hoặc bị tắt và gửi thông báo cho người đã lưu; khi áp dụng, tối đa **1 mã KDL + 1 mã Sàn** cho mỗi đơn.
- **Kiểm thử:** 100% — `slice_3C.test.js` 3C.4 (lưu mã, chặn hết hiệu lực), 3C.5 (dọn kho + thông báo), 3C.7 (phân quyền), `audit_fixes.test.js` FIX.5.

#### KH-09 · Tạo, xem, sửa, xóa Lịch trình
- **Actor / Dữ liệu:** Khách hàng · `lichtrinh`
- **API / UI:** `GET|POST /api/kh/lich-trinh`, `PATCH|DELETE /api/kh/lich-trinh/:ltToken` · `/lich-trinh` → `pages/kh/KhItineraryPage.jsx`
- **Mô tả:** Lịch trình đóng vai trò “giỏ hàng”: khách tạo nhiều lịch trình theo chuyến đi, đặt tên, ghi chú; ngày bắt đầu/kết thúc **tự tính** từ các dòng chi tiết.
- **Quy tắc:** Tối đa **10 lịch trình mở** (`lt_dadat = FALSE`) cho mỗi khách, kiểm tra bằng cách khóa dòng khách rồi đếm trong transaction; lịch trình **đã đặt** thì cấm sửa/xóa (`409`); token lịch trình không thuộc khách trả `404` để không lộ dữ liệu; response chỉ trả token/slug, không trả `lt_ma`.
- **Kiểm thử:** 100% — `slice_4A.test.js` 4A.1–4A.4, 4A.13 (HTTP + cô lập `kh_ma`).

#### KH-10 · Thêm / sửa / xóa Dịch vụ & Điểm tham quan trong lịch trình
- **Actor / Dữ liệu:** Khách hàng · `chitietlichtrinh_dvkdl`, `chitietlichtrinh_dtq`, `gia_dvkdl`, `giaathamquan`, `*_tonngay`
- **API / UI:** `POST /api/kh/lich-trinh/:ltToken/chi-tiet/:loai/:productSlug`, `PATCH|DELETE .../:itemToken` · cùng trang `/lich-trinh`
- **Mô tả:** Khách chọn đối tượng vé, khung giờ, thời điểm dự kiến và số lượng cho từng dịch vụ/điểm tham quan; hệ thống hiển thị tạm tính ngay trên dòng.
- **Quy tắc:** Sáu kiểm tra bắt buộc: sản phẩm tồn tại và đã duyệt · khung giờ thuộc đúng KDL và đang phục vụ · thời điểm nằm trong khung giờ · tồn sơ bộ còn đủ · đối tượng vé hợp lệ · không trùng mục (cùng vé + cùng khung giờ → `409`). Giá khách thấy = giá net + phí sàn; chiết khấu tính trên net từng vé. Sửa mục = xóa dòng cũ + ghi dòng mới theo khóa ghép, sau đó tính lại ngày lịch trình.
- **Kiểm thử:** 100% — `slice_4A.test.js` 4A.5–4A.9, 4A.15 (đổi đối tượng vé/khung giờ, chống lỗi khóa chính).

#### KH-12 · Nhân bản lịch trình
- **Actor / Dữ liệu:** Khách hàng · `lichtrinh` + 2 bảng chi tiết
- **API / UI:** `POST /api/kh/lich-trinh/:ltToken/nhan-ban` · nút “Đặt lại” trên `/lich-trinh`
- **Mô tả:** Sao chép một lịch trình thành bản mới với tên “Đặt lại – …”, **tịnh tiến ngày** theo ngày bắt đầu mới; các mục không còn hợp lệ (hết tồn, ngừng phục vụ) bị bỏ và báo rõ cho khách.
- **Quy tắc:** Vẫn tuân thủ trần **10 lịch trình mở** (đã đủ thì `422`, không tạo bản ghi); mục bị bỏ không làm hỏng cả bản sao.
- **Kiểm thử:** 90% — `slice_4A.test.js` 4A.10, 4A.11; `slice_5A.test.js` 5A.7 (đủ 10 thì không nhân bản).

#### KH-17 · Hộp thư khách hàng
- **Actor / Dữ liệu:** Khách hàng · `thongbao_kh`, `thongbao_kh_file`, `thongbao_kh_hinh_anh`
- **API / UI:** `GET /api/kh/thong-bao`, `GET .../chua-doc`, `POST .../:token/daxem`, `POST .../daxem-tat-ca` · `/tai-khoan/thong-bao` → `pages/kh/KhInboxPage.jsx`
- **Mô tả:** Nhận thông báo hệ thống (đặt đơn thành công, thanh toán, vé, hoàn tiền, mã giảm giá mới, phản hồi đánh giá), xem chi tiết kèm ảnh/tệp đính kèm, đánh dấu đã đọc từng thông báo hoặc tất cả. Badge chuông tự cập nhật.
- **Quy tắc:** Chỉ đọc/đánh dấu thông báo của mình; đọc xong phát sự kiện `inbox:unread-changed` để badge giảm ngay (không chờ nhịp poll 60 giây); token thông báo không lộ `*_ma`.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.6 (đúng chủ sở hữu, lọc chưa đọc, đánh dấu đọc), 6A.9 (phân quyền + không lộ khóa).

### 2.2 Khu du lịch — 12 chức năng

#### KDL-01 · Đăng ký tài khoản Khu du lịch
- **Actor / Dữ liệu:** KDL (công khai) · `khudulich`, `dia_chi`, `xa`, `hinhanhgioithieukdl`, `videogioithieukdl`
- **API / UI:** `POST /api/public/auth/kdl/dang-ky` (multipart `avatar`, `images`, `videos`) · `/kdl/dang-ky` → `pages/auth/KdlRegisterPage.jsx`
- **Mô tả:** KDL nhập thông tin đơn vị, địa chỉ (chọn `xa_ma` + đường dẫn liên kết vị trí `dc_gps` trên Google Maps), ảnh đại diện và **tối thiểu 1 ảnh giới thiệu**. Hệ thống sinh `kdl_ma`, băm mật khẩu, đặt điểm sao `0.00` và lượt theo dõi `0`; tài khoản dùng được ngay.
- **Quy tắc:** Thiếu ảnh giới thiệu bị chặn `422`; email KDL là định danh đăng nhập và **cấm sửa** về sau; `dc_gps` bắt buộc là URL chia sẻ Google Maps chính chủ hợp lệ (chặn tọa độ trần, link nhúng `/maps/embed`, domain ngoài Google Maps và `javascript:`); mật khẩu có chữ + số, xác nhận phải khớp.
- **Kiểm thử:** 100% — `passwordConfirm.test.js` (PWD.1), `chang1.test.js` §5 và §7, `slice_2B.test.js` 2B.9 (chặn vai trò khác).

#### KDL-02 · Hồ sơ, media giới thiệu & cấu hình nhận tiền SePay
- **Actor / Dữ liệu:** KDL · `khudulich`, `hinhanhgioithieukdl`, `videogioithieukdl`, `thongtinnhantien_kdl`, `nganhang`
- **API / UI:** `GET/PUT /api/kdl/ho-so`, `PUT /api/kdl/doi-mat-khau`, `POST /api/kdl/media`, `PUT .../media/anh/:hsgtkdlMa/dat-anh-chinh`, `DELETE .../media/{anh,video}/:ma`, `GET|POST|PUT|DELETE /api/kdl/tai-khoan-nhan-tien` · `/kdl/ho-so` → `pages/kdl/KdlProfilePage.jsx`
- **Mô tả:** KDL cập nhật hồ sơ, mô tả, ảnh/video giới thiệu (đặt 1 ảnh chính), đổi mật khẩu và khai báo tài khoản ngân hàng nhận tiền VietQR kèm **Webhook Token + Webhook Secret** để SePay tự đối soát.
- **Quy tắc:** Cấm sửa `kdl_email`; webhook secret **ghi-only** (gửi rỗng = giữ nguyên, không bao giờ trả lại); **chỉ tài khoản đã lưu secret mới được bật mặc định** (`ttnt_kdl_macdinh = TRUE`), nếu không trả `422`; ảnh/video chỉ nhận định dạng cho phép, chặn `.svg/.exe` và path traversal; xóa media đồng thời xóa tệp trên đĩa.
- **Kiểm thử:** 100% — `chang1.test.js` §6 (quy tắc bật mặc định), `mediaUpload.test.js` (chuẩn hóa/xóa tệp, chặn định dạng), `slice_2B.test.js` 2B.8 (cô lập `kdl_ma` theo token).

#### KDL-03 · Quản lý Khu dịch vụ
- **Actor / Dữ liệu:** KDL · `khudichvu`
- **API / UI:** `GET|POST|PUT|DELETE /api/kdl/khu-dich-vu` · `/kdl/khu-dich-vu` → `pages/kdl/KdlKhuDichVuPage.jsx`
- **Mô tả:** KDL chia khuôn viên thành các khu (khu ăn uống, khu vui chơi…) để gắn dịch vụ/điểm tham quan vào đúng khu.
- **Quy tắc:** Không xóa được khu đang có điểm tham quan, hoặc là khu **duy nhất** của một dịch vụ đang hoạt động (`409`); tên khu không trùng trong cùng KDL.
- **Kiểm thử:** 100% — `slice_2B.test.js` 2B.5, 2B.8, 2B.9.

#### KDL-04 · Danh mục Dịch vụ & Danh mục Điểm tham quan của KDL
- **Actor / Dữ liệu:** KDL · `danhmucdv_kdl`, `danhmucdiemthamquan`
- **API / UI:** `GET|POST|PUT|DELETE /api/kdl/danh-muc-dich-vu` và `/danh-muc-dtq` · `/kdl/danh-muc` → `pages/kdl/KdlDanhMucPage.jsx` (chuyển **Bảng/Thẻ**)
- **Mô tả:** Danh mục nội bộ giúp KDL nhóm sản phẩm của mình (khác với danh mục gốc do Sàn quản lý); hỗ trợ ảnh biểu tượng.
- **Quy tắc:** Chặn xóa khi còn sản phẩm tham chiếu (`409 FK_CONSTRAINT`); tên không trùng trong cùng KDL; `kdl_ma` chỉ lấy từ token.
- **Kiểm thử:** 100% — `slice_2B.test.js` 2B.6 (chặn xóa khi còn sản phẩm), 2B.8, 2B.9.

#### KDL-05 · Quản lý Khung giờ phục vụ
- **Actor / Dữ liệu:** KDL · `khunggiophucvu`, `khunggio_dvkdl`, `khunggio_dtq`
- **API / UI:** `GET|POST|PUT|DELETE /api/kdl/khung-gio` · `/kdl/khung-gio` → `pages/kdl/KdlKhungGioPage.jsx`
- **Mô tả:** KDL khai báo các ca phục vụ trong ngày (tên ca, giờ bắt đầu/kết thúc) rồi gắn vào dịch vụ/điểm tham quan; ca là cơ sở để kiểm tra tồn vé và check-in.
- **Quy tắc:** Giờ kết thúc phải **sau** giờ bắt đầu và **không qua đêm**; khung giờ đã phát sinh lịch trình/giá/tồn thì **ngừng phục vụ** thay vì xóa cứng (xóa cứng chỉ khi chưa phát sinh); giờ chuẩn hóa về `HH:mm:00`.
- **Kiểm thử:** 100% — `slice_2B.test.js` 2B.1, 2B.3, 2B.4; `audit_fixes.test.js` FIX.3.

#### KDL-06 · Quản lý Dịch vụ
- **Actor / Dữ liệu:** KDL · `dichvu_kdl`, `kdv_dichvu`, `hinhanhdvkdl`, `videodvkdl`, `dichvu_kdl` + giá/tồn
- **API / UI:** `GET|POST /api/kdl/dich-vu`, `GET|PUT|DELETE /api/kdl/dich-vu/:ma`, `.../media`, `.../anh|video/:itemMa`, `.../gia`, `.../ton-ngay`, `GET /api/kdl/dieu-kien-san-pham?loai=dv` *(+ `&ma=` khi kiểm tra sản phẩm đã lưu)* · `/kdl/dich-vu`, `/kdl/dich-vu/tao-moi`, `/kdl/dich-vu/:id/chinh-sua` → `KdlDichVuPage.jsx`, `KdlProductEditorPage.jsx`
- **Mô tả:** KDL tạo/sửa/xóa dịch vụ với mô tả, ảnh/video, danh mục nội bộ, ngành dịch vụ (**chỉ nút lá**) và **ít nhất 1 khu dịch vụ**. Trình soạn thảo gộp cả bảng giá và tồn vé theo ngày. **Ngay khi bấm `Thêm dịch vụ`** (và cả nút `Gửi duyệt` trên từng dòng), hệ thống gọi preflight để liệt kê toàn bộ điều kiện còn thiếu kèm nút mở đúng trang cấu hình, không đợi tạo xong mới báo.
- **Quy tắc:** Mọi thay đổi **nội dung/hình ảnh** tự ghi log `CHUA_GUI_DUYET` (phải gửi duyệt lại); thêm/sửa **giá hoặc tồn không** làm mất trạng thái `DA_DUYET`; khu dịch vụ/khung giờ phải thuộc đúng KDL (nếu không `403`); ngành cha bị chặn `422`; tồn ngày không vượt số vé tối đa/ngày.
- **Kiểm thử:** 100% — `slice_2C.test.js` 2C.1, 2C.5–2C.7, 2C.9, 2C.10.

#### KDL-07 · Quản lý Điểm tham quan
- **Actor / Dữ liệu:** KDL · `diem_tham_quan`, `hinhanhdtq`, `videodtq`, `danhmucdiemthamquan`, `giathamquan`, `dtq_tonngay`
- **API / UI:** `GET|POST|PUT|DELETE /api/kdl/diem-tham-quan`, `.../media`, `.../gia`, `.../ton-ngay`, `GET /api/kdl/dieu-kien-san-pham?loai=dtq` *(+ `&ma=` khi kiểm tra sản phẩm đã lưu)* · `/kdl/diem-tham-quan`, `/kdl/diem-tham-quan/tao-moi`, `/:id/chinh-sua`
- **Mô tả:** Tương tự dịch vụ nhưng mỗi điểm tham quan gắn **đúng 1 khu dịch vụ** và 1 danh mục điểm tham quan; có lượt xem/thích/mua và điểm sao trung bình hiển thị công khai.
- **Quy tắc:** Cùng quy tắc reset duyệt như dịch vụ; `dtq_tonngay` dùng đúng cột `dtqton_sovetoida`; đổi khu dịch vụ không được phá dữ liệu lịch trình đã có; `kdl_ma` lấy từ token.
- **Kiểm thử:** 100% — `slice_2C.test.js` 2C.2, 2C.8, 2C.9; `slice_2D.test.js` 2D.8.

#### KDL-09 · Bảng giá theo đối tượng vé & khung giờ
- **Actor / Dữ liệu:** KDL · `gia_dvkdl`, `giathamquan`, `doi_tuong_ve`, `khunggiophucvu`
- **API / UI:** `GET|POST /api/kdl/dich-vu/:ma/gia`, `/api/kdl/diem-tham-quan/:ma/gia` · tab “Bảng giá” trong `KdlProductEditorPage`
- **Mô tả:** KDL xem lịch sử giá và **thêm dòng giá mới** theo bộ ba (đối tượng vé, khung giờ, thời điểm). Giá hiện hành là dòng có `thoidiem` lớn nhất.
- **Quy tắc:** **Append-only** — không sửa, không xóa dòng giá cũ để bảo toàn lịch sử đối soát; giá là `NUMERIC` 2 chữ số, không âm; thêm giá **không** reset trạng thái duyệt.
- **Kiểm thử:** 100% — `slice_2C.test.js` 2C.3 (chuẩn hóa/âm), 2C.6 (không reset duyệt), 2C.8.

#### KDL-10 · Tồn vé theo ngày & khung giờ
- **Actor / Dữ liệu:** KDL · `dvkdl_tonngay`, `dtq_tonngay`, `gia_dvkdl`, `giathamquan`
- **API / UI:** `GET|POST /api/kdl/dich-vu/:ma/ton-ngay`, `/api/kdl/diem-tham-quan/:ma/ton-ngay` · tab “Tồn vé” trong trình soạn thảo
- **Mô tả:** KDL khai báo số vé còn bán theo từng ngày và khung giờ; đây là căn cứ chống bán quá (oversell) khi khách đặt đơn.
- **Quy tắc:** Khoảng ngày tối đa **90 ngày**, không đảo ngược; tồn mới **không được vượt** số vé tối đa/ngày đã chốt (`422`); khi điều chỉnh phải **giữ snapshot `sovetoida` cũ** để không làm sai các đơn đã bán.
- **Kiểm thử:** 100% — `slice_2C.test.js` 2C.4, 2C.7; `audit_fixes.test.js` FIX.2.

#### KDL-12 · Quản lý mã giảm giá của KDL
- **Actor / Dữ liệu:** KDL · `magiamgiakhudulich`, `kho_mggkdl_kh`
- **API / UI:** `GET|POST|PUT|DELETE /api/kdl/ma-giam-gia` · `/kdl/ma-giam-gia` → `pages/kdl/KdlVoucherPage.jsx` (chuyển **Bảng/Thẻ**, thẻ có ảnh bìa + % giảm nổi bật)
- **Mô tả:** KDL tạo mã giảm giá riêng (phần trăm, giảm tối đa/lần, thời gian hiệu lực, số lượt), bật/tắt mã; mã đang bật xuất hiện ở trang săn mã của khách.
- **Quy tắc:** Hệ thống **tự tính tổng thời gian** hiệu lực; bật mã → gửi thông báo cho khách đang theo dõi KDL; tắt mã → gửi thông báo cho **đúng những khách đã lưu mã** và xóa mã khỏi kho của họ; phần trăm trong `[0, 100]`; mã dùng tối đa 1 lần/đơn và không áp cùng mã KDL khác.
- **Kiểm thử:** 100% — `slice_3C.test.js` 3C.1, 3C.2, 3C.7; `audit_fixes.test.js` FIX.1.

#### KDL-13 · Chính sách phí hủy
- **Actor / Dữ liệu:** KDL · `phuphihuydonkdl`
- **API / UI:** `GET|POST /api/kdl/phi-huy` · `/kdl/phi-huy` → `pages/kdl/KdlPhiHuyPage.jsx`
- **Mô tả:** KDL khai báo chính sách hủy: thời gian đợi tối thiểu trước giờ sử dụng và **% phí hủy**. Khi khách hủy đơn, luật áp dụng là bản ghi **gần nhất**.
- **Quy tắc:** **Chỉ xem + thêm** (không sửa/xóa) để giữ lịch sử; % trong `[0, 100]`; số giờ không âm; KDL chưa có chính sách thì **không được gửi duyệt sản phẩm** (ràng buộc ở luồng `KDL-08`).
- **Kiểm thử:** 80% — `slice_2B.test.js` 2B.2 (validator); chưa có test riêng cho hành vi “chỉ thêm”.

#### KDL-16 · Hộp thư Khu du lịch
- **Actor / Dữ liệu:** KDL · `thongbao_kdl`, `thongbao_kdl_file`, `thongbao_kdl_hinh_anh`
- **API / UI:** `GET /api/kdl/thong-bao`, `.../chua-doc`, `POST .../:token/daxem`, `.../daxem-tat-ca` · `/kdl/thong-bao` → `pages/kdl/KdlInboxPage.jsx`
- **Mô tả:** Nhận thông báo từ Sàn (kết quả kiểm duyệt, sự cố, khiếu nại, quyết toán) và từ hệ thống (đơn mới, đánh giá thấp, hoàn tiền); xem chi tiết kèm tệp/ảnh và đánh dấu đã đọc.
- **Quy tắc:** Cùng cơ chế badge như hộp thư KH; chỉ đọc thông báo của chính KDL; không lộ khóa nội bộ; tệp đính kèm mở qua link công khai do hệ thống trả trong DTO.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.6, 6A.9.

### 2.3 Admin Sàn — 3 chức năng

#### SAN-01 · Đăng nhập, thông tin Sàn & tài khoản nhận tiền
- **Actor / Dữ liệu:** Admin Sàn · `santhuongmaidientudulich`, `thongtinnhantien_stmdtdl`, `nganhang`
- **API / UI:** `POST /api/public/auth/san/dang-nhap`, `GET/PUT /api/san/cau-hinh`, `PUT /api/san/doi-mat-khau`, `GET|POST|PUT|DELETE /api/san/tai-khoan-nhan-tien` · `/admin/dang-nhap`, `/admin/cau-hinh-san` → `pages/admin/SanConfigPage.jsx`
- **Mô tả:** Sàn đăng nhập, cập nhật tên/điện thoại/email, đổi mật khẩu và khai báo tài khoản ngân hàng nhận **phí sàn** kèm Webhook Token/Secret để SePay đối soát phiếu PTTPS.
- **Quy tắc:** Cấm sửa `stmdtdl_email`; secret ghi-only; chỉ tài khoản có secret mới bật được mặc định; mọi API `/api/san/*` chặn KH/KDL bằng `403`.
- **Kiểm thử:** 100% — `passwordConfirm.test.js` (PWD.2), `chang1.test.js` §6, `slice_2A.test.js` 2A.8.

#### SAN-08 · Quản lý mã giảm giá của Sàn
- **Actor / Dữ liệu:** Sàn · `magiamgiasan`, `kho_mggs_kh`
- **API / UI:** `GET|POST|PUT|DELETE /api/san/ma-giam-gia` · `/admin/ma-giam-gia` → `pages/admin/SanVoucherPage.jsx`
- **Mô tả:** Sàn tạo mã giảm giá **toàn sàn** (áp cho mọi đơn), đặt % giảm, giá trị đơn tối thiểu, số lượt và thời gian hiệu lực; có tùy chọn gửi thông báo toàn bộ khách khi mở mã.
- **Quy tắc:** Chỉ gửi thông báo toàn sàn khi bật cờ `thong_bao_toan_san`; đóng/tắt mã → dọn khỏi kho khách và báo người đã lưu; mã Sàn không bị hoàn lượt khi hủy đơn (khác mã KDL) theo thiết kế kế toán; % trong `[0, 100]`.
- **Kiểm thử:** 100% — `slice_3C.test.js` 3C.3, 3C.7; `audit_fixes.test.js` FIX.1; `slice_5A.test.js` 5A.6.

#### SAN-12 · Hộp thư Sàn
- **Actor / Dữ liệu:** Sàn · `thongbao_san`, `thongbao_san_file`, `thongbao_san_hinh_anh`
- **API / UI:** `GET /api/san/thong-bao`, `.../chua-doc`, `POST .../:token/daxem`, `.../daxem-tat-ca` · `/admin/thong-bao` → `pages/admin/SanInboxPage.jsx`
- **Mô tả:** Nhận thông báo từ KDL (đề xuất danh mục, gửi duyệt sản phẩm, sự cố, khiếu nại) và từ hệ thống; xem chi tiết kèm minh chứng.
- **Quy tắc:** Cùng cơ chế badge và phân quyền như hai hộp thư còn lại; đề xuất danh mục chỉ tồn tại dưới dạng thông báo (không có bảng “đề xuất” riêng).
- **Kiểm thử:** 90% — `slice_6A.test.js` 6A.6, 6A.8 (gửi/nhận thông báo), 6A.9; chưa có test riêng cho badge phía Sàn.

---

## 3. Danh mục nền tảng (4 — Sàn quản trị, toàn hệ thống dùng chung)

> Bốn chức năng này do Admin Sàn CRUD nhưng **ảnh hưởng mọi actor**: KDL chọn từ danh mục khi tạo sản phẩm, khách nhìn thấy cách phân loại, và phí chiết khấu quyết định giá khách phải trả. Vì vậy chúng được tách khỏi “chức năng đơn của Sàn”.

#### SAN-02 · Đối tượng vé & Danh mục ngân hàng VietQR
- **Actor / Dữ liệu:** Sàn (dùng chung) · `doi_tuong_ve`, `nganhang`
- **API / UI:** `GET|POST|PUT|DELETE /api/san/doi-tuong-ve`, `/api/san/ngan-hang` · `/admin/doi-tuong-ve`, `/admin/ngan-hang` → `SanDoiTuongVePage.jsx`, `SanNganHangPage.jsx` (chuyển **Bảng/Thẻ**)
- **Mô tả:** Đối tượng vé (người lớn, trẻ em, sinh viên, người cao tuổi…) là khóa bắt buộc của mọi bảng giá; ngân hàng cung cấp tên, logo và **mã BIN** để dựng mã VietQR cho khách quét.
- **Quy tắc:** Tên trùng trả `409`; BIN chỉ nhận **4–10 chữ số**, để rỗng thì lưu `NULL`; xóa bị chặn khi đang được giá/tài khoản nhận tiền tham chiếu (`409 FK_CONSTRAINT`); logo upload được chuẩn hóa tên và thay thế an toàn.
- **Kiểm thử:** 100% — `slice_2A.test.js` 2A.2 (BIN), 2A.7 (trùng tên + FK), 2A.8 (phân quyền).

#### SAN-03 · Loại dịch vụ & Loại điểm tham quan
- **Actor / Dữ liệu:** Sàn (dùng chung) · `loaidichvukdl`, `loaidiemthamquan`
- **API / UI:** `GET|POST|PUT|DELETE /api/san/loai-dich-vu`, `/api/san/loai-diem-tham-quan` · `/admin/phan-loai` → `pages/admin/SanPhanLoaiPage.jsx` (chuyển **Bảng/Thẻ**)
- **Mô tả:** Phân loại gốc để nhóm sản phẩm trên toàn sàn (ăn uống, vui chơi, tham quan…), kèm biểu tượng. Mỗi loại có cột điểm trung bình (`ldvkql_danhgia`, `ldtq_danhgia`) tổng hợp từ đánh giá thật.
- **Quy tắc:** Hai cột điểm trung bình **do hệ thống đồng bộ** (`syncDvCategoryRating` / `syncDtqCategoryRating`), cấm sửa tay; tên trùng `409`; không xóa được khi còn dịch vụ/điểm tham quan tham chiếu; upload icon mới thay icon cũ.
- **Kiểm thử:** 90% — `slice_2A.test.js` 2A.7, 2A.8; phần đồng bộ điểm được kiểm ở `slice_6A.test.js` 6A.2/6A.5 nhưng không có test riêng cho CRUD loại.

#### SAN-04 · Cây Ngành dịch vụ
- **Actor / Dữ liệu:** Sàn (dùng chung) · `nganhdichvu`
- **API / UI:** `GET|POST|PUT|DELETE /api/san/nganh-dich-vu` · `/admin/nganh-dich-vu` → `pages/admin/SanNganhDichVuPage.jsx`
- **Mô tả:** Cây nhiều cấp (ngành cha → ngành con) để phân loại chuyên sâu và gắn phí chiết khấu. Khi tạo sản phẩm, KDL **chỉ chọn được nút lá**.
- **Quy tắc:** Chặn vòng lặp (chọn chính nó hoặc hậu duệ làm cha → `422`); chặn thêm ngành con dưới ngành **đã có biểu phí hoặc sản phẩm** (`409`); chặn xóa khi còn con hoặc sản phẩm; chỉ nút lá mới nhận phí.
- **Kiểm thử:** 100% — `slice_2A.test.js` 2A.3 (vòng lặp), 2A.4, 2A.5 (chặn thêm con), 2A.8.

#### SAN-05 · Lịch sử phí chiết khấu sàn
- **Actor / Dữ liệu:** Sàn (dùng chung) · `phichieckhausan`, `nganhdichvu`
- **API / UI:** `GET|POST|PUT|DELETE /api/san/nganh-dich-vu/:ma/chiec-khau`, `GET .../chiec-khau/tac-dong`; hai endpoint đọc nhận `?tai_thoi_diem=` (xem biểu phí theo thời điểm, mặc định `NOW()`) · trong trang `/admin/nganh-dich-vu` → `SanNganhDichVuPage.jsx` + `NganhFeeAsOfBar.jsx`
- **Mô tả:** Mỗi ngành lá lưu **lịch sử % phí theo thời điểm**; mức đang áp dụng là dòng mới nhất có `pcks_thoidiem <= NOW()`, mốc hẹn là dòng `> NOW()` sớm nhất. Phí này được cộng vào giá net để ra giá khách thấy và tách ra khi quyết toán. Cột phí trên bảng mặc định hiện **mức đang áp dụng**; bộ chọn ngày–giờ cho phép tra cứu mức hiệu lực tại bất kỳ mốc nào (quá khứ hoặc tương lai).
- **Quy tắc:** Cho **thêm mốc áp dụng ngay hoặc hẹn ngày**; mốc hẹn cách hiện tại **>= 24h**; chỉ **sửa/hủy mốc chưa hiệu lực**, mốc đã áp dụng là bất biến; `%` trong `[0, 100]`, chuẩn hóa 2 chữ số thập phân; ghi đúng `stmdtdl_ma` của Sàn đang đăng nhập (không tin body); ngành cha bị chặn; công thức markup làm tròn half-up 1 đồng. Khi thêm/sửa/hủy, gửi **một thông báo cho mỗi KDL** có DV/DTQ thuộc ngành. Khi xem theo mốc khác `NOW()` thì **chỉ đọc**, khóa thao tác ghi phí; `trang_thai`/quyền sửa mốc luôn tính theo `NOW()` thật, không theo mốc xem.
- **Kiểm thử:** 100% — `slice_2A.test.js` 2A.1, 2A.6; `slice_11.test.js` 11.1–11.12 (hẹn lịch, thông báo, đơn hàng cũ không bị tính lại); `slice_12.test.js` 12.1–12.6 (xem theo thời điểm, 1 nguồn SQL cây ngành, đơn hàng vẫn đọc snapshot); `markup_pricing.test.js` (tính giá + không lộ giá KDL nhận).

---

## 4. Chức năng tra cứu & tổng hợp (9 — chỉ đọc)

> Không thay đổi dữ liệu nghiệp vụ (ngoại lệ duy nhất: đánh dấu “đã đọc” trong hộp thư). Giá trị của nhóm này phụ thuộc hoàn toàn vào dữ liệu do các luồng ở mục 5 sinh ra.

#### KH-04 · Danh sách / tìm kiếm / lọc KDL, Dịch vụ, Điểm tham quan
- **Actor / Dữ liệu:** Khách hàng & khách vãng lai · đọc `khudulich`, `dichvu_kdl`, `diem_tham_quan`, `dia_chi`, `xa`, `tinh`, `gia_*`, `*_tonngay`
- **API / UI:** `GET /api/public/kham-pha/khu-du-lich|dich-vu|diem-tham-quan`, `GET /api/public/kham-pha/trang-chu` · `/`, `/khu-du-lich`, `/dich-vu`, `/diem-tham-quan` → `KhHomePage`, `KdlListPage`, `DichVuListPage`, `DtqListPage`
- **Mô tả:** Tìm theo từ khóa, tỉnh/xã, ngành dịch vụ, loại, khoảng giá và ngày; có phân trang và sắp xếp. Trang chủ trả 4 khối: KDL nổi bật, dịch vụ, điểm tham quan, mã giảm giá đang chạy. Mỗi DV/DTQ trả kèm `hinh_anh` (tối đa 5 ảnh album) để thẻ tự đổi ảnh mỗi 2 giây khi rê chuột.
- **Quy tắc:** **Chỉ hiện mục có lần duyệt mới nhất `DA_DUYET`** (SQL lấy trạng thái mới nhất, không quét cả lịch sử); giá hiển thị = giá net + phí sàn, **không lộ giá KDL thực nhận**; ngành cha được mở rộng thành các ngành con; bộ lọc sai (ngày sai định dạng, giá âm, giá đảo chiều) trả `422`; ngành/slug không tồn tại trả danh sách rỗng hoặc `404`, không quét toàn sàn.
- **Kiểm thử:** 100% — `slice_3A.test.js` 3A.1–3A.5, 3A.7 (chỉ lấy `DA_DUYET`), 3A.8; `markup_pricing.test.js`.

#### KH-05 · Chi tiết KDL / Dịch vụ / Điểm tham quan (kèm Preview nội bộ)
- **Actor / Dữ liệu:** Khách hàng, KDL, Sàn · đọc nhiều bảng (sản phẩm, media, giá, khung giờ, đánh giá, tồn)
- **API / UI:** `GET /api/public/chi-tiet/khu-du-lich|dich-vu|diem-tham-quan/:slug` · `/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug` → `KdlDetailPage`, `DichVuDetailPage`, `DtqDetailPage`
- **Mô tả:** Trang chi tiết đầy đủ: ảnh/video, mô tả, giá mới nhất theo đối tượng vé, khung giờ, tồn theo ngày, đánh giá công khai và các nút thích/theo dõi/đặt. KDL và Sàn mở kèm `?preview=kdl|san` để xem bản chưa duyệt.
- **Quy tắc:** Sản phẩm **đã duyệt** thì tăng `luotxem`; **chưa duyệt** chỉ chủ sở hữu hoặc Sàn xem được và **không** tăng lượt xem, người ngoài nhận `404`; ở chế độ preview phải hiện nhãn trạng thái duyệt và **khóa nút đặt mua**; không trả `*_ma`, chỉ trả slug.
- **Kiểm thử:** 100% — `slice_2D.test.js` 2D.7, 2D.8; `slice_3A.test.js` 3A.7; `markup_pricing.test.js` (không lộ `gia_kdl_nhan`).

#### KH-13 · Lịch sử & chi tiết hóa đơn, vé
- **Actor / Dữ liệu:** Khách hàng · `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl*`, `ve_dv_kdl`, `ve_dtq_kdl`
- **API / UI:** `GET /api/kh/don-hang`, `GET /api/kh/don-hang/:hdToken` · `/tai-khoan/don-hang` → `pages/kh/KhOrdersPage.jsx`
- **Mô tả:** Danh sách đơn có lọc trạng thái/ngày và phân trang; mở chi tiết thấy từng KDL trong đơn, số tiền, trạng thái hiện tại, mã đối soát, vé đã sinh và mã QR thanh toán còn hiệu lực.
- **Quy tắc:** Chỉ xem đơn của chính mình (đơn người khác trả `404`); không trả `*_ma` nội bộ, chỉ mở `hdtkdl_madoisoat`; tiền trả dạng chuỗi đã làm tròn; trạng thái lấy từ **dòng mới nhất** của bảng trạng thái.
- **Kiểm thử:** 100% — `slice_4B.test.js` 4B.12–4B.14.

#### KH-18 · Xem Dịch vụ và Điểm tham quan theo Khu du lịch
- **Actor / Dữ liệu:** Khách hàng · đọc sản phẩm + danh mục + giá/tồn của một KDL
- **API / UI:** `GET /api/public/kham-pha/khu-du-lich/:slug/san-pham` · `/khu-du-lich/:slug/kham-pha` → `pages/kh/KdlExploreByAreaPage.jsx`
- **Mô tả:** Tab “Sản phẩm” của một KDL, gộp dịch vụ và điểm tham quan; lọc theo loại, ngành, khung giờ và khoảng giá; hiển thị đánh giá và giá thấp nhất. Mỗi sản phẩm trả kèm `hinh_anh` (tối đa 5 ảnh album) để thẻ tự đổi ảnh mỗi 2 giây khi rê chuột.
- **Quy tắc:** Chỉ hiện sản phẩm đã duyệt của đúng KDL; slug sai `404`; route `/san-pham` phải khai báo **trước** `/:slug` để không bị nuốt; bộ lọc ngành/loại chuyển đúng mã danh mục nội bộ của KDL. Bấm thân thẻ mở chi tiết DV/DTQ **cùng tab** (kèm `state.from`), bấm tên KDL trong thẻ hoặc tiêu đề hero mở trang KDL; quay lại bằng Back khôi phục đúng vị trí cuộn.
- **Kiểm thử:** 100% — `slice_3A.test.js` 3A.6, 3A.9.

#### KH-19 · Xuất trình vé điện tử
- **Actor / Dữ liệu:** Khách hàng · `ve_dv_kdl`, `ve_dtq_kdl`, `chitiettrangthai_hdkdl*`
- **API / UI:** `GET /api/kh/ve-cua-toi` · `/tai-khoan/ve-cua-toi` → `pages/kh/KhMyTicketsPage.jsx`
- **Mô tả:** Màn hình mobile hiển thị QR và mã vé dạng chữ để KDL quét; chia nhóm **Hôm nay / Sắp đi / Đã dùng**; hỗ trợ vuốt ngang khi đoàn đông.
- **Quy tắc:** Chỉ trả vé của khách đang đăng nhập; vé chưa thanh toán không vào nhóm sử dụng; không lộ khóa nội bộ, chỉ mã vé mà KDL đọc được; sắp xếp theo thời điểm sử dụng.
- **Kiểm thử:** 100% — `slice_4D.test.js` 4D.9 (chia nhóm + ẩn khóa), 4D.10 (phân quyền, route không bị nuốt).

#### KDL-18 · Thống kê Khu du lịch
- **Actor / Dữ liệu:** KDL · đọc toàn bộ đơn/đánh giá/vé của mình
- **API / UI:** `GET /api/kdl/thong-ke` · `/kdl/thong-ke` → `pages/kdl/KdlStatisticsPage.jsx`; khối “Hiệu quả 30 ngày gần nhất” ở `/kdl` (`KdlOverviewPage`)
- **Mô tả:** Dashboard gồm GMV, doanh thu ròng, phí sàn, trợ giá, số đơn theo trạng thái, số vé và tỷ lệ check-in, điểm sao + phân bố 1–5★, top dịch vụ/điểm tham quan, danh sách sản phẩm cần cải thiện và phí chưa tất toán.
- **Quy tắc:** Bộ lọc `tu_ngay`/`den_ngay` (`YYYY-MM-DD`) + `nhom_theo` ∈ `ngay|thang|quy|nam`; ngày sai/ngược hoặc nhóm lạ trả `422`; KPI/xu hướng/top tính theo **trạng thái phần đơn mới nhất** và chỉ gồm đơn đã trả/hoàn thành; riêng **phí chưa tất toán là số dư hiện tại (all-time)**, không lọc ngày; top chỉ gồm mục có doanh thu > 0; mọi tên trả kèm slug, không lộ `*_ma`.
- **Kiểm thử:** 100% — `slice_6B.test.js` 6B.1–6B.4, 6B.8.

#### SAN-09 · Giám sát hóa đơn toàn sàn & nhật ký SePay
- **Actor / Dữ liệu:** Sàn · `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl*`, `ve_dv_kdl`, `ve_dtq_kdl`, `giaodich_sepay`, `phuphi_hdkdl`, `hoantien_kdl`
- **API / UI:** `GET /api/san/hoa-don`, `/bo-loc`, `/sepay`, `/:hdToken` · `/admin/hoa-don` → `pages/admin/SanHoaDonSePayPage.jsx` (2 tab)
- **Mô tả:** Tab “Hóa đơn toàn sàn” lọc theo trạng thái/KDL/phí sàn/trợ giá/khoảng ngày, mở chi tiết thấy mã đối soát, khách thanh toán, KDL thực nhận, giảm giá KDL/Sàn và vé đã check-in. Tab “Nhật ký SePay” hiển thị giao dịch IN/OUT, đã khớp hay chưa.
- **Quy tắc:** Chỉ mở `hdtkdl_madoisoat`; ẩn mọi khóa nội bộ; lọc theo token KDL phải hợp lệ; phân trang chuẩn; dữ liệu tiền đọc từ bảng đã chốt, không tính lại từ client.
- **Kiểm thử:** 100% — `slice_4C.test.js` 4C.8 (lọc + meta + ẩn mã), 4C.9 (chi tiết), 4C.10 (nhật ký), 4C.11 (phân quyền).

#### SAN-11 · Tra cứu Khách hàng & Khu du lịch
- **Actor / Dữ liệu:** Sàn · `khachhang`, `khudulich`, `thongtinnhantien_*`, bảng đánh giá
- **API / UI:** `GET /api/san/tai-khoan?loai=kdl|kh&q=&th_ma=&xa_ma=&danh_gia=` · `/admin/tai-khoan` → `pages/admin/SanTaiKhoanLookupPage.jsx`
- **Mô tả:** Công cụ hỗ trợ: tìm khách hoặc KDL theo tên/số điện thoại/email (KDL lọc thêm theo tỉnh/xã và điểm đánh giá), xem hồ sơ rút gọn kèm điểm đánh giá, **số đơn và số sự cố** để xử lý khiếu nại.
- **Quy tắc:** **Không bao giờ trả hash mật khẩu** hay webhook secret; loại tra cứu lạ trả `422`; chỉ đọc, không sửa hộ người dùng; kết quả không chứa `*_ma` nội bộ.
- **Kiểm thử:** 100% — `slice_5B.test.js` 5B.11 (ẩn hash, lọc, 422), 5B.12 (HTTP).

#### SAN-14 · Thống kê toàn sàn & cảnh báo chất lượng
- **Actor / Dữ liệu:** Sàn · đọc toàn bộ hóa đơn, phiếu thu/chi, đánh giá, sự cố
- **API / UI:** `GET /api/san/thong-ke` · `/admin/thong-ke` → `pages/admin/SanStatisticsPage.jsx`; khối “Hiệu quả 30 ngày” ở `/admin` (`SanOverviewPage`)
- **Mô tả:** Dashboard gồm GMV, hoa hồng sàn, hoa hồng đã thu, công nợ phí, trợ giá theo kỳ/đã trả/chờ quyết toán, số lượng KDL/KH/dịch vụ/điểm tham quan, xu hướng doanh thu, top KDL/dịch vụ/điểm tham quan, **cảnh báo chất lượng** và danh sách sản phẩm yếu.
- **Quy tắc:** Cùng bộ lọc ngày/nhóm kỳ với `KDL-18`; công nợ phí và trợ giá chờ là **số dư hiện tại**; top KDL và sản phẩm chỉ lấy đơn đã trả/hoàn thành trong kỳ **và** doanh thu > 0; cảnh báo KDL gồm 3 lý do (sao trung bình < 3 · có sự cố đã ghi nhận · tỷ lệ hủy ≥ 30% trên đơn đã trả + hoàn thành + hủy), lý do được dựng trong service; không lộ `*_ma`.
- **Kiểm thử:** 100% — `slice_6B.test.js` 6B.5–6B.8.

---

## 5. Chức năng luồng (15)

> Mỗi luồng dưới đây là **một mã chức năng có vòng đời trạng thái**. Các chức năng đơn ở mục 2 tham gia với vai trò **bước chuẩn bị** (ví dụ `KH-09`, `KH-10` chuẩn bị dữ liệu cho `KH-11`).

### 5.1 · `KH-11` — Đặt đơn từ lịch trình → VietQR → SePay → sinh vé

- **Actor:** Khách hàng → hệ thống → KDL.
- **Mã tham gia:** `KH-09`, `KH-10`, `KH-12` (chuẩn bị), `KDL-09`, `KDL-10` (giá/tồn), `SAN-09` (giám sát).
- **Tiền điều kiện:** Lịch trình **chưa đặt**, còn tồn, có ít nhất 1 dòng chi tiết; KDL có tài khoản nhận tiền mặc định đã lưu webhook secret.
- **Sơ đồ:** `xem trước → chọn voucher → đặt đơn (1 transaction) → VietQR từng KDL → SePay webhook → chốt phần đơn + sinh vé → chốt đơn cha`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KH | `POST /api/kh/don-hang/xem-truoc` | Server tính bảng tiền theo từng KDL và trả danh sách voucher khả dụng |
| 2 | KH | Chọn tối đa **1 voucher KDL + 1 voucher Sàn** | Bảng tiền tính lại; voucher không hợp lệ bị loại kèm lý do |
| 3 | KH | `POST /api/kh/don-hang` | Một transaction: khóa lịch trình `FOR UPDATE`, khóa tồn và voucher theo thứ tự khóa tăng dần, chốt giá snapshot, tách **1 đơn cha + n dòng đơn theo KDL**, mỗi KDL một mã đối soát, trừ tồn + lượt voucher, đặt `lt_dadat = TRUE`, trạng thái `CHO_THANH_TOAN` |
| 4 | Hệ thống | Phần đơn có số tiền 0 đồng | Tự chuyển `DA_THANH_TOAN` và **phát hành vé ngay** trong cùng transaction |
| 5 | KH | Quét VietQR của từng KDL | Chuyển khoản với nội dung = mã đối soát |
| 6 | SePay | `POST /api/public/webhooks/sepay/:webhookToken` | Xác thực secret của đúng tài khoản; chống trùng theo `gdsp_sepay_id`; khớp số tài khoản + mã đối soát + số tiền |
| 7 | Hệ thống | Khớp thành công | Ghi `DA_THANH_TOAN` cho đúng phần đơn KDL + **sinh đúng số vé**; khi mọi KDL đã trả → đơn cha `DA_THANH_TOAN` |
| 8 | Hệ thống | Gửi thông báo | KH nhận “đặt đơn/thanh toán/vé”, từng KDL nhận “đơn mới” |
| 9 | Hệ thống | Sau **24 giờ** chưa thanh toán | Tự hủy đơn theo nhánh `KH-14` |

- **Kết quả cuối:** Đơn cha `DA_THANH_TOAN` (hoặc `HOAN_THANH` sau check-in), vé đã sinh cho từng KDL, tồn và lượt voucher đã trừ đúng một lần.
- **Nhánh lỗi chính:** tồn thiếu `409` (không ghi hóa đơn, không trừ tồn) · voucher sai KDL/hết hạn/hết lượt `422` · lịch trình đã đặt hoặc đang có đơn treo `409` · thiếu tài khoản SePay `422` · webhook sai secret `401`, token lạ `404` · chuyển thiếu tiền hoặc sai số tài khoản: **không chốt đơn**, chỉ ghi lý do vào nhật ký.
- **Kiểm thử:** 100% — `slice_4B.test.js` 4B.1–4B.14, `slice_4C.test.js` 4C.1–4C.7, `slice_4D.test.js` 4D.1.

### 5.2 · `KH-14` — Hủy đơn → phí hủy → hoàn tiền thừa → nhân bản lịch trình

- **Actor:** Khách hàng (chính), KDL và Sàn ở bước hoàn tiền, timer hệ thống.
- **Mã tham gia:** `KH-13` (xem đơn), `KH-15` (nhánh hoàn tiền), `KDL-13` (chính sách phí hủy), `SAN-09`.
- **Tiền điều kiện:** Đơn ở `CHO_THANH_TOAN` hoặc `DA_THANH_TOAN`; chưa hủy/hoàn thành.
- **Sơ đồ:** `xem trước phí → nhập lý do → hủy → (hoàn tồn + voucher) → (thu phí + phiếu hoàn) → nhân bản lịch trình`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KH | `GET /api/kh/don-hang/:hdToken/xem-truoc-phi-huy` | Server kiểm **3 điều kiện**: 0 vé đã check-in · còn trong thời gian đợi của **mọi** KDL · trước giờ diễn ra sớm nhất. Trả phí từng KDL |
| 2 | KH | `POST /api/kh/don-hang/:hdToken/huy` (kèm lý do) | Hủy trong một transaction |
| 3 | Hệ thống | Đơn **chưa** thanh toán | Phí `0`, hoàn tồn + hoàn lượt voucher (KDL và Sàn), đơn `DA_HUY`, **không** sinh phiếu hoàn |
| 4 | Hệ thống | Đơn **đã** thanh toán | Phí mỗi KDL = `MIN(tổng phải trả, tổng gốc × %/100)` theo chính sách gần nhất; ghi `phuphi_hdkdl`; cập nhật lại thực nhận theo chiết khấu; hoàn tồn; `DA_HUY` |
| 5 | Hệ thống | Còn tiền dư | Sinh `hoantien_kdl` trạng thái `CHO_CHUYEN_TIEN` gắn **tài khoản nhận hoàn của đúng khách** → chuyển sang `KH-15` |
| 6 | Hệ thống | Nhân bản lịch trình | Tạo lịch trình mới nếu chưa đủ 10 lịch trình mở |
| 7 | Hệ thống | Thông báo | KH + từng KDL nhận kết quả hủy và số tiền hoàn |

- **Kết quả cuối:** Đơn `DA_HUY`, tồn/voucher hoàn đúng phần chưa dùng, phiếu hoàn (nếu có) chờ chuyển tiền.
- **Nhánh lỗi chính:** đã có vé check-in / quá hạn đợi / đã tới ngày đi → `409` kèm lý do từng KDL · đã hủy hoặc đã hoàn thành → `409`, không ghi gì · phí hủy 100%: hoàn 0 đồng nên **không** bắt buộc tài khoản nhận tiền và không sinh phiếu · lý do quá dài `422`.
- **Kiểm thử:** 100% — `slice_5A.test.js` 5A.1–5A.10.

### 5.3 · `KH-15` — Báo sự cố → hoàn tiền → khách xác nhận 72h / khiếu nại

- **Actor:** Khách hàng → Sàn → KDL (người chuyển tiền) → Khách hàng.
- **Mã tham gia:** `KH-13`, `KDL-14` (nhánh lưu minh chứng), `SAN-10` (phân xử), `SAN-09`.
- **Tiền điều kiện:** Phần đơn `DA_THANH_TOAN` hoặc `HOAN_THANH`; chưa có sự cố đang mở; khách có tài khoản nhận hoàn hợp lệ.
- **Sơ đồ:** `báo sự cố → Sàn duyệt → phiếu CHO_CHUYEN_TIEN → chuyển tiền + biên lai → khách xác nhận | khiếu nại → Sàn phân xử`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KH | `POST /api/kh/su-co` (multipart, **bắt buộc ảnh**) | Sinh yêu cầu xử lý sự cố + minh chứng; báo Sàn và KDL |
| 2 | Sàn | Duyệt / từ chối sự cố | Duyệt: lập `hoantien_kdl` `CHO_CHUYEN_TIEN` (không vượt số đã trả). Từ chối: đánh dấu đã xử lý, không sinh phiếu |
| 3 | KDL hoặc Sàn | Quét VietQR tới tài khoản khách, `POST /api/kdl/hoan-tien/:htToken/minh-chung` | **Bắt buộc ảnh biên lai** + ghi chú; chuyển `CHO_KHACH_XAC_NHAN`; báo khách |
| 4 | KH | `POST /api/kh/hoan-tien/:htToken/xac-nhan` | `DA_HOAN_TIEN` và `ht_kdl_trangthaihoantien = TRUE`; báo KDL + Sàn |
| 4' | KH | `POST /api/kh/hoan-tien/:htToken/khieu-nai` | `KHIEU_NAI_CHUA_NHAN` kèm lý do; báo Sàn |
| 5 | Sàn | `POST /api/san/hoan-tien/:htToken/phan-xu` | Chấp nhận: chốt đã hoàn. Yêu cầu chuyển lại: quay về `CHO_CHUYEN_TIEN` |
| 6 | Hệ thống | Quá **72 giờ** khách không phản hồi | Timer tự chốt `DA_HOAN_TIEN` |

- **Kết quả cuối:** Phiếu hoàn `DA_HOAN_TIEN` (đồng bộ cờ boolean theo đúng bẫy #21), khách và KDL/Sàn đã được thông báo.
- **Nhánh lỗi chính:** phần đơn chưa thanh toán `422` · đang có sự cố khác `409` · tài khoản nhận hoàn không thuộc khách `422` · hoàn vượt số đã trả `422` · sai trạng thái phiếu `409` · token hỏng `404`.
- **Kiểm thử:** 100% — `slice_5B.test.js` 5B.1–5B.5, 5B.10, 5B.13.

### 5.4 · `KH-16` — Đánh giá Dịch vụ / Điểm tham quan

- **Actor:** Khách hàng → KDL (nhận cảnh báo) → Sàn (nhận cảnh báo khi lặp lại).
- **Mã tham gia:** `KDL-15` (phản hồi), `KDL-18` và `SAN-14` (tổng hợp cảnh báo), `PUB-03` (hiển thị công khai).
- **Tiền điều kiện:** Phần đơn `HOAN_THANH`; dịch vụ/điểm tham quan có **ít nhất 1 vé đã check-in**; chưa đánh giá mục này trong đơn.
- **Sơ đồ:** `mở mục khả đánh giá → chọn sao + nội dung + ảnh/video → ghi 3 bảng + đồng bộ điểm → cảnh báo KDL/Sàn`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KH | `GET /api/kh/danh-gia/kha-thi` | Danh sách mục đủ điều kiện đánh giá (đã hoàn thành + đã check-in) |
| 2 | KH | `POST /api/kh/danh-gia` (multipart `images`/`videos`) | Trong **cùng transaction**: ghi bảng đánh giá phục vụ + đánh giá KDL + đánh giá điểm tham quan (tùy loại) |
| 3 | Hệ thống | Đồng bộ điểm | Tính lại `kdl_danhgia` (trung bình gộp 3 bảng) và `ldvkql_danhgia`/`ldtq_danhgia` theo loại |
| 4 | Hệ thống | Đánh giá ≤ 2★ | Gửi thông báo cho KDL |
| 5 | Hệ thống | Đủ **3 đánh giá ≤ 2★** trên cùng đối tượng | Gửi thông báo cho Sàn (đầu vào của cảnh báo ở `SAN-14`) |
| 6 | Công khai | Trang chi tiết sản phẩm | Hiện đánh giá + phản hồi của KDL; **tên khách được che** |

- **Kết quả cuối:** Đánh giá công khai, điểm sao của KDL/loại sản phẩm đã cập nhật, cảnh báo đã phát.
- **Nhánh lỗi chính:** đơn chưa hoàn thành `422` · mục chưa check-in `422` · đánh giá trùng `409` · tải ảnh/video sai loại `422`.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.1, 6A.2, 6A.5.

### 5.5 · `KDL-08` — Gửi duyệt Dịch vụ / Điểm tham quan

- **Actor:** KDL → Sàn.
- **Mã tham gia:** `KDL-06`, `KDL-07` (nội dung), `KDL-09` (giá), `KDL-10` (tồn), `SAN-06`/`SAN-07` (bước duyệt).
- **Tiền điều kiện:** Sản phẩm có ảnh, khung giờ và giá; KDL đã có **tài khoản SePay mặc định kèm secret**, **ít nhất 1 chính sách phí hủy**, và ngành dịch vụ đã có biểu phí (mốc `pcks_thoidiem <= NOW()`, **0% vẫn hợp lệ**).
- **Kiểm tra trước:** `GET /api/kdl/dieu-kien-san-pham?loai=dv|dtq[&ma=]` trả `co_the_tao_nhap` / `co_the_gui_duyet` + danh sách điều kiện (`chan_tao` | `chan_gui_duyet`, `dat`, `hanh_dong`). FE dùng để cảnh báo ngay lúc mở form; BE dùng **cùng một module điều kiện** (`services/kdl/kdlReadinessConditions.js`) cho bước gửi duyệt nên thông điệp `422` khớp 100%.
- **Sơ đồ:** `tạo/sửa sản phẩm → log CHUA_GUI_DUYET → bấm Gửi duyệt → log CHUA_DUYET + báo Sàn → Sàn duyệt`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KDL | Tạo/sửa nội dung hoặc hình ảnh sản phẩm | Tự ghi log `CHUA_GUI_DUYET`; sản phẩm **không** bán được |
| 2 | KDL | `POST /api/kdl/dich-vu/:ma/gui-duyet` (hoặc nhánh điểm tham quan) | Kiểm 4 nhóm điều kiện; đang `CHUA_DUYET`/`DA_DUYET` thì `409` |
| 3 | Hệ thống | Hợp lệ | Ghi log `CHUA_DUYET` + tạo `thongbao_san` kèm link tới đúng mục |
| 4 | Sàn | Xử lý ở `SAN-06`/`SAN-07` | Kết quả duyệt/từ chối/đình chỉ quay về KDL |
| 5 | Công khai | Sau khi `DA_DUYET` | Sản phẩm xuất hiện ở tìm kiếm/chi tiết; thêm giá hoặc tồn về sau **không** làm mất trạng thái duyệt |

- **Kết quả cuối:** Sản phẩm có log duyệt mới nhất `CHUA_DUYET` (chờ Sàn) hoặc `DA_DUYET` (được bán).
- **Nhánh lỗi chính:** thiếu SePay mặc định / thiếu phí hủy / thiếu biểu phí ngành / thiếu ảnh–giờ–giá → `422` nêu rõ nhóm thiếu · gửi lặp khi đang chờ duyệt hoặc đã duyệt `409` · sản phẩm của KDL khác `403` · preflight `loai` không thuộc `dv|dtq` → `422`, `ma` của KDL khác → `404`.
- **Kiểm thử:** 100% — `slice_2D.test.js` 2D.2–2D.5, 2D.9; `kdl_readiness.test.js` READY.1–READY.9.

### 5.6 · `KDL-11` — Đề xuất danh mục gốc lên Sàn

- **Actor:** KDL → Sàn.
- **Mã tham gia:** `SAN-02`, `SAN-03`, `SAN-04`, `SAN-05` (Sàn tạo danh mục thật), `SAN-13` (trả lời).
- **Tiền điều kiện:** KDL đã đăng nhập; chọn đúng loại đề xuất.
- **Sơ đồ:** `chọn loại + tên + mô tả + tài liệu → thongbao_san → Sàn đọc → Sàn tạo danh mục → phản hồi`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KDL | `POST /api/kdl/de-xuat-danh-muc` (multipart) | Chọn 1 trong 4 loại: loại dịch vụ · loại điểm tham quan · ngành dịch vụ · đối tượng vé |
| 2 | Hệ thống | Tạo thông báo | `thongbao_san` với tiêu đề `[Đề xuất danh mục] <loại> - <tên>`, nội dung kèm tên + email KDL, ảnh/tài liệu |
| 3 | Sàn | Đọc ở hộp thư `SAN-12` | Tự tạo danh mục ở `SAN-02`/`SAN-03`/`SAN-04`, gắn phí ở `SAN-05` nếu là ngành |
| 4 | Sàn | (Tùy chọn) trả lời qua `SAN-13` | KDL nhận thông báo kết quả |

- **Kết quả cuối:** Thông báo có đính kèm bằng chứng nằm trong hộp thư Sàn; danh mục thật do Sàn quyết định tạo.
- **Nhánh lỗi chính:** loại đề xuất lạ `422` · thiếu tên `422` · KDL không tồn tại `404` · tệp sai định dạng `422`.
- **Lưu ý thiết kế:** **không có bảng “đề xuất” riêng và không có trạng thái phê duyệt tự động** — đây là kênh liên lạc có đính kèm; muốn có vòng duyệt thật thì phải thêm bảng (ngoài phạm vi hiện tại).
- **Kiểm thử:** 90% — `slice_2B.test.js` 2B.7 (nội dung thông báo đúng), 2B.8 (lấy KDL từ token).

### 5.7 · `KDL-14` — Check-in vé → tự hoàn thành (+ lưu minh chứng hoàn tiền)

- **Actor:** KDL (quét) ← Khách hàng (xuất trình) → hệ thống.
- **Mã tham gia:** `KH-19` (vé điện tử), `KH-11` (điều kiện đã thanh toán), `KH-15` (nhánh minh chứng), `SAN-09`.
- **Tiền điều kiện:** Phần đơn `DA_THANH_TOAN`; vé **đúng ngày** sử dụng; vé chưa check-in.
- **Sơ đồ:** `khách mở QR → KDL quét/nhập mã → kiểm tra → tick vé → đủ 100% hoặc quá ca cuối → HOAN_THANH → đơn cha HOAN_THANH`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KH | Mở `/tai-khoan/ve-cua-toi` | Hiện QR + mã vé chữ theo nhóm Hôm nay/Sắp đi/Đã dùng |
| 2 | KDL | `GET /api/kdl/don-hang/ve/:veMa` hoặc nhập tay mã vé | Tra đúng vé thuộc KDL mình |
| 3 | KDL | `POST /api/kdl/don-hang/check-in` (1 hoặc nhiều vé) | Chỉ nhận khi phần đơn `DA_THANH_TOAN`, đúng ngày, chưa check-in |
| 4 | Hệ thống | Đủ **100%** vé của phần đơn | Phần đơn chuyển `HOAN_THANH` |
| 4' | Hệ thống | Đã qua **giờ kết thúc ca cuối** | Timer 5 phút tự chốt; KDL cũng có thể `POST /chot-hoan-tat` thủ công |
| 5 | Hệ thống | Mọi KDL con hoàn thành | Đơn cha `HOAN_THANH` + báo khách |
| 6 | KDL | `POST /api/kdl/don-hang/hoan-tac` | Hoàn tác được khi phần đơn còn `DA_THANH_TOAN`; xóa đúng vé và trả số vé còn lại |
| 7 | KDL | `POST /api/kdl/hoan-tien/:htToken/minh-chung` | Nhánh phụ: tải ảnh biên lai khi KDL là người chuyển tiền hoàn (thuộc `KH-15`) |

- **Kết quả cuối:** Vé đã check-in, phần đơn và đơn cha `HOAN_THANH`, khách nhận thông báo hoàn thành.
- **Nhánh lỗi chính:** phần đơn chưa thanh toán hoặc đã hoàn thành `409` · vé đã check-in `409` · sai ngày `422` · vé thuộc KDL khác `403` · vé không tồn tại `404` · hoàn tác khi đã hoàn thành `409`.
- **Kiểm thử:** 100% — `slice_4D.test.js` 4D.3–4D.8, 4D.11 (chống race); `slice_5B.test.js` 5B.8 (minh chứng).

### 5.8 · `KDL-15` — Phản hồi đánh giá của khách

- **Actor:** KDL → Khách hàng (công khai).
- **Mã tham gia:** `KH-16` (nguồn đánh giá), `PUB-03` (hiển thị).
- **Tiền điều kiện:** Đánh giá thuộc KDL đang đăng nhập.
- **Sơ đồ:** `lọc đánh giá → chọn đánh giá → nhập/sửa phản hồi → công khai kèm phản hồi`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KDL | `GET /api/kdl/danh-gia` | Danh sách gộp 3 bảng đánh giá, lọc theo loại/số sao/đã phản hồi; tên khách được che |
| 2 | KDL | `POST /api/kdl/danh-gia/:token/phan-hoi` | Chỉ cập nhật **nội dung phản hồi + thời điểm**; không sửa số sao hay nội dung khách |
| 3 | Hệ thống | Lưu phản hồi | Trang chi tiết công khai hiện đánh giá kèm phản hồi của KDL |

- **Kết quả cuối:** Đánh giá có phản hồi chính thức, hiển thị công khai.
- **Nhánh lỗi chính:** đánh giá của KDL khác `403`/`404` · token hỏng `404` · nội dung rỗng hoặc quá dài `422`.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.3 (danh sách gộp + che tên), 6A.4 (chỉ sửa phản hồi), 6A.9.

### 5.9 · `KDL-17` — Gửi thông báo cho khách theo dõi

- **Actor:** KDL → Khách hàng.
- **Mã tham gia:** `KH-07` (nguồn người nhận), `KH-17` (nơi nhận).
- **Tiền điều kiện:** Có ít nhất 1 khách trong nhóm người nhận.
- **Sơ đồ:** `chọn nhóm 30/90 ngày hoặc tất cả → xem trước người nhận → soạn nội dung + đính kèm → gửi hàng loạt`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KDL | `GET /api/kdl/thong-bao-khach/nguoi-nhan?nhom=all` (nhận `30`, `90` hoặc `all`) | Đếm và xem trước danh sách người nhận |
| 2 | KDL | Soạn tiêu đề, nội dung, ảnh/tệp | Tối đa 6 ảnh + 5 tệp |
| 3 | KDL | `POST /api/kdl/thong-bao-khach` | Mỗi khách nhận **một bản ghi riêng** + bảng tệp/ảnh riêng; badge hộp thư tăng |
| 4 | KH | Mở `KH-17` | Đọc, tải đính kèm, đánh dấu đã đọc |

- **Kết quả cuối:** Thông báo đã gửi tới đúng nhóm, không gửi trùng.
- **Nhánh lỗi chính:** nhóm rỗng `422` (không gửi rỗng) · tệp sai định dạng `422` · nhóm lạ `422`.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.7, 6A.9.

### 5.10 · `KDL-19` — Tất toán phí sàn (phiếu PTTPS)

- **Actor:** KDL → Sàn (nhận tiền) → SePay.
- **Mã tham gia:** `SAN-09` (giám sát), `SAN-01` (tài khoản nhận tiền mặc định của Sàn), `PUB-06` (webhook).
- **Tiền điều kiện:** Có phần đơn `HOAN_THANH` với phí > 0 (hoặc `DA_HUY` có phí hủy), **chưa gắn phiếu**, không còn sự cố treo; Sàn có tài khoản nhận tiền mặc định.
- **Sơ đồ:** `xem danh sách đủ điều kiện → chọn/gộp → tạo PTTPS → VietQR → SePay khớp → TRUE`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | KDL | `GET /api/kdl/tat-toan-phi-san` | Danh sách phần đơn đủ điều kiện + tổng tiền chờ tất toán |
| 2 | KDL | `POST /api/kdl/tat-toan-phi-san` | Transaction khóa dòng `FOR UPDATE`, cộng tiền bằng `BigInt`, sinh `pttps_ma`, gắn `pttps_ma` vào từng phần đơn, trạng thái **chưa trả** |
| 3 | KDL | Quét VietQR | Nội dung chuyển khoản = `pttps_ma`, nhận vào tài khoản mặc định của Sàn |
| 4 | SePay | Webhook khớp mã + số tiền + số tài khoản | `pttps_trangthai = TRUE` + thời điểm thanh toán; báo KDL và Sàn |
| 5 | KDL | `DELETE /api/kdl/tat-toan-phi-san/:ma` | Chỉ hủy được phiếu **chưa trả**; gỡ liên kết khỏi các phần đơn để gom lại |

- **Kết quả cuối:** Phí sàn của các phần đơn đã được thu, phiếu PTTPS đóng.
- **Nhánh lỗi chính:** không chọn dòng nào `422` · chọn dòng không đủ điều kiện `422` · phiếu đã trả hoặc đã hủy `409` · thiếu tài khoản mặc định `422` · token phiếu hỏng `404` · webhook sai secret `401`.
- **Kiểm thử:** 100% — `slice_5C.test.js` 5C.1–5C.4, 5C.7, 5C.9–5C.13.

### 5.11 · `SAN-06` — Duyệt / từ chối / đình chỉ Dịch vụ

- **Actor:** Sàn → KDL → công khai.
- **Mã tham gia:** `KDL-08` (nguồn hồ sơ), `KDL-06` (nội dung), `PUB-01`/`PUB-02` (hiển thị).
- **Tiền điều kiện:** Hồ sơ ở trạng thái `CHUA_DUYET`.
- **Sơ đồ:** `danh sách chờ duyệt → xem chi tiết → duyệt | từ chối | đình chỉ → ghi log + báo KDL → cập nhật công khai`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | Sàn | `GET /api/san/kiem-duyet/dich-vu` | Danh sách hồ sơ chờ duyệt (lọc trạng thái) |
| 2 | Sàn | `POST /api/san/kiem-duyet/dich-vu/:ma` | Chọn `DA_DUYET` (không cần lý do) hoặc `TU_CHOI`/`DINH_CHI` (**lý do ≥ 5 ký tự**) |
| 3 | Hệ thống | Ghi log mới | Chỉ **log mới nhất** quyết định trạng thái công khai |
| 4 | Hệ thống | Thông báo | KDL nhận `thongbao_kdl` kèm lý do (nếu có) |
| 5 | Công khai | `DA_DUYET` / `DINH_CHI` | `DA_DUYET`: hiện trên sàn. `DINH_CHI`: biến mất khỏi sàn nhưng chủ thể vẫn xem được ở chế độ preview |

- **Kết quả cuối:** Dịch vụ có trạng thái duyệt mới, KDL đã được thông báo.
- **Nhánh lỗi chính:** từ chối/đình chỉ thiếu lý do hoặc lý do < 5 ký tự `422` · chuyển trạng thái sai quy trình (ví dụ đang `CHUA_GUI_DUYET`) `409` · vai trò khác `403`.
- **Kiểm thử:** 100% — `slice_2D.test.js` 2D.6, 2D.10; `audit_fixes.test.js` FIX.4.

### 5.12 · `SAN-07` — Duyệt / từ chối / đình chỉ Điểm tham quan

- **Actor:** Sàn → KDL → công khai.
- **Mã tham gia:** `KDL-08`, `KDL-07`, `PUB-01`/`PUB-02`.
- **Tiền điều kiện:** Hồ sơ điểm tham quan ở `CHUA_DUYET`.
- **Sơ đồ:** giống `SAN-06`, dùng bảng log duyệt và bảng điểm tham quan riêng.

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | Sàn | `GET /api/san/kiem-duyet/diem-tham-quan` | Danh sách chờ duyệt |
| 2 | Sàn | `POST /api/san/kiem-duyet/diem-tham-quan/:ma` | Duyệt / từ chối / đình chỉ với cùng quy tắc lý do |
| 3 | Hệ thống | Ghi log + thông báo KDL | Trạng thái mới nhất quyết định hiển thị |
| 4 | Công khai | Cập nhật tìm kiếm/chi tiết | Điểm tham quan bị đình chỉ không còn hiện |

- **Kết quả cuối:** Điểm tham quan có trạng thái duyệt mới.
- **Nhánh lỗi chính:** giống `SAN-06` (lý do `422`, sai quy trình `409`, sai vai trò `403`), cộng thêm: hồ sơ không tồn tại `404`.
- **Kiểm thử:** 100% — `slice_2D.test.js` 2D.6, 2D.10; `audit_fixes.test.js` FIX.4.

### 5.13 · `SAN-10` — Phân xử sự cố & hoàn tiền

- **Actor:** Sàn → KDL (người chuyển) → Khách hàng.
- **Mã tham gia:** `KH-15` (nguồn yêu cầu), `KDL-14` (minh chứng), `SAN-11` (tra cứu tài khoản), `SAN-09`.
- **Tiền điều kiện:** Có sự cố `CHO_XU_LY` hoặc phiếu hoàn đang chờ/khiếu nại.
- **Sơ đồ:** `xem sự cố → duyệt/từ chối → phiếu hoàn → chuyển tiền → khách xác nhận | khiếu nại → phân xử`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | Sàn | `GET /api/san/su-co`, `GET /api/san/su-co/:token` | Xem minh chứng, phần đơn, số tiền đã trả |
| 2 | Sàn | `POST /api/san/su-co/:token/phan-xu` | Duyệt: lập phiếu `CHO_CHUYEN_TIEN` (không vượt số đã trả). Từ chối: đánh dấu đã xử lý |
| 3 | Sàn hoặc KDL | Sàn: `POST /api/san/hoan-tien/:htToken/minh-chung`; KDL: `POST /api/kdl/hoan-tien/:htToken/minh-chung` | Tải biên lai, chuyển `CHO_KHACH_XAC_NHAN` |
| 4 | Sàn | `POST /api/san/hoan-tien/:htToken/phan-xu` | Chấp nhận khiếu nại: chốt đã hoàn. Yêu cầu chuyển lại: về `CHO_CHUYEN_TIEN` |
| 5 | Sàn | `GET /api/san/tai-khoan` | Tra cứu tài khoản nhận tiền của khách/KDL khi cần đối chiếu |
| 6 | Hệ thống | Quá 72 giờ | Tự chốt phiếu chờ khách xác nhận |

- **Kết quả cuối:** Sự cố được đóng, phiếu hoàn đúng trạng thái, hai bên đã nhận thông báo.
- **Nhánh lỗi chính:** hoàn vượt số đã trả `422` · sai trạng thái phiếu/sự cố `409` · phiếu của KDL khác `403` · token hỏng `404`.
- **Kiểm thử:** 100% — `slice_5B.test.js` 5B.6, 5B.7, 5B.9, 5B.12, 5B.13.

### 5.14 · `SAN-13` — Gửi thông báo cho KDL / Khách hàng

- **Actor:** Sàn → KDL hoặc Khách hàng.
- **Mã tham gia:** `KDL-16`, `KH-17` (nơi nhận), `SAN-12` (bản sao lưu).
- **Tiền điều kiện:** Chọn được ít nhất 1 người nhận.
- **Sơ đồ:** `chọn đối tượng (1 KDL | toàn bộ KDL | 1 KH | toàn bộ KH) → xem trước → soạn nội dung → gửi hàng loạt`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | Sàn | `GET /api/san/gui-thong-bao/nguoi-nhan?loai=kdl` (hoặc `kh`) | Danh sách người nhận dạng slug (không lộ mã) |
| 2 | Sàn | Soạn tiêu đề, nội dung, ảnh/tệp | Tối đa 6 ảnh + 5 tệp |
| 3 | Sàn | `POST /api/san/gui-thong-bao` | Gửi 1 người hoặc toàn bộ; mỗi người nhận một bản ghi riêng |
| 4 | KDL/KH | Mở hộp thư | Đọc và đánh dấu đã đọc |

- **Kết quả cuối:** Thông báo tới đúng đối tượng; tên khách được che bớt khi hiển thị cho Sàn.
- **Nhánh lỗi chính:** người nhận không tồn tại `404` · nhóm rỗng `422` · loại người nhận lạ `422` · tệp sai định dạng `422`.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.8 (1 người / toàn bộ KDL / toàn bộ KH), 6A.9.

### 5.15 · `SAN-15` — Trả tiền trợ giá mã giảm giá Sàn (phiếu PTTG)

- **Actor:** Sàn → KDL (nhận tiền) → SePay.
- **Mã tham gia:** `SAN-08` (nguồn mã giảm giá), `SAN-09`, `PUB-06`.
- **Tiền điều kiện:** Phần đơn `HOAN_THANH` có `hdtkdl_tongtiengiamsan > 0`, **chưa gắn phiếu**; KDL có tài khoản nhận tiền mặc định.
- **Sơ đồ:** `chọn KDL → xem phần đơn chờ trợ giá → tạo PTTG → VietQR tới KDL → SePay khớp → TRUE`

| # | Actor | Hành động | Kết quả |
|---|---|---|---|
| 1 | Sàn | `GET /api/san/tro-gia-kdl?kdl=<slug>` | Danh sách phần đơn chờ trợ giá + lịch sử phiếu của KDL |
| 2 | Sàn | `POST /api/san/tro-gia-kdl` | Transaction khóa dòng, cộng `BigInt`, sinh `pttg_ma`, gắn vào phần đơn, trạng thái chưa trả |
| 3 | Sàn | Quét VietQR | Nội dung = `pttg_ma`, nhận vào tài khoản mặc định **của KDL** |
| 4 | SePay | Webhook khớp | `pttg_trangthai = TRUE` + thời điểm; báo KDL và Sàn |
| 5 | Sàn | `DELETE /api/san/tro-gia-kdl/:ma` | Chỉ hủy phiếu chưa trả; gỡ liên kết để gom lại |

- **Kết quả cuối:** KDL nhận đủ tiền trợ giá, phiếu PTTG đóng, công nợ trợ giá giảm tương ứng.
- **Nhánh lỗi chính:** KDL không thuộc quyền chọn `403` · phiếu đã trả `409` · không có dòng đủ điều kiện `422` · thiếu tài khoản mặc định của KDL `422` · webhook sai secret `401`.
- **Kiểm thử:** 100% — `slice_5C.test.js` 5C.5, 5C.6, 5C.8–5C.13.

---

## 6. Truy vết, đối chiếu & phụ lục

### 6.1 Bản đồ tiền tố API theo nhóm chức năng

| Tiền tố | Vai trò | Nhóm chức năng phục vụ | Số tệp route |
|---|---|---|---|
| `/api/public/auth/kh`, `/api/kh/*` | Khách hàng | `KH-01`–`KH-19` | 7 |
| `/api/public/auth/kdl`, `/api/kdl/*` | Khu du lịch | `KDL-01`–`KDL-19` | 8 |
| `/api/public/auth/san`, `/api/san/*` | Admin Sàn | `SAN-01`–`SAN-15` | 8 |
| `/api/public/kham-pha`, `/chi-tiet`, `/danh-gia`, `/ma-giam-gia`, `/danh-muc` | Công khai | `PUB-01`–`PUB-05` + các màn tra cứu | 5 |
| `/api/public/webhooks/sepay/:token` | Hạ tầng | `PUB-06` + 4 luồng quyết toán/thanh toán | 1 |
| `/api/health` + mount router | Hạ tầng | kiểm tra sống chết, gắn toàn bộ nhánh | 1 |

### 6.2 Đối chiếu 7 luồng gốc (`02_business_flows.md`) với 15 luồng chức năng

| Luồng gốc | Luồng chức năng tương ứng |
|---|---|
| 1. Đăng ký Khu du lịch | Không tách luồng — là chuỗi đơn `KDL-01` → `KDL-02` → `KDL-03`/`KDL-05`/`KDL-13` |
| 2. Tạo & duyệt Dịch vụ / Điểm tham quan | `KDL-08`, `SAN-06`, `SAN-07` |
| 3. Đặt đơn → VietQR → check-in | `KH-11`, `KDL-14` |
| 4. Hủy đơn & phí hủy | `KH-14` |
| 5. Hoàn tiền cho khách | `KH-15`, `SAN-10` |
| 6. Đánh giá & phản hồi | `KH-16`, `KDL-15` |
| 7. Quyết toán 2 chiều qua SePay | `KDL-19`, `SAN-15` |
| *Bổ sung so với bản gốc* | `KDL-11` (đề xuất danh mục), `KDL-17` (thông báo KDL → KH), `SAN-13` (thông báo Sàn → KDL/KH) |

### 6.3 Tổng hợp kiểm chứng tự động

- **22 tệp test backend, 193 test PASS** tại thời điểm lập tài liệu (`npm test`).
- Test kiến trúc: `architectureGuard.test.js` gồm Guard 1 (trần số dòng 8 tầng), Guard 2 (ranh giới phụ thuộc một chiều + cô lập component giữa actor), Guard 3 (đối chiếu tên bảng/cột SQL với schema).
- Test nền tảng: `chang1.test.js` (BigInt, slug AES-GCM, rate limit, whitelist mã, validator, quy tắc SePay, HTTP, kiến trúc), `passwordConfirm.test.js`, `mediaUpload.test.js`, `markup_pricing.test.js`, `audit_fixes.test.js`.
- Test theo gói: `slice_2A` → `slice_6B` (16 tệp kiểm thử theo gói), trong đó `slice_6B.test.js` có 8 test cho `KDL-18`/`SAN-14`.
- **Frontend:** không có test tự động; kiểm chứng bằng `vite build` + kiểm UI thật theo từng gói (đã ghi trong `09_handover_state_and_traps.md`).

### 6.4 File CSV kèm theo

`10_danh_muc_chuc_nang.csv` chứa **59 dòng** (53 chức năng chính + 6 phụ lục) với 10 cột:

`Mã` · `Tên` · `Nhóm` · `Actor` · `Mô tả` · `Bảng dữ liệu` · `API` · `Trang UI` · `Trạng thái kiểm thử (%)` · `Ghi chú rủi ro`

- Định dạng: UTF-8 **có BOM**, phân cách bằng dấu **`;`** (mở trực tiếp bằng Excel tiếng Việt, không bị dồn một cột).
- Cột `Trạng thái kiểm thử (%)` dùng đúng thang ở mục 0.2; cột `Ghi chú rủi ro` nêu điều kiện chưa được kiểm chứng, không che giấu khoảng trống.

---

## Phụ lục A — 6 chức năng dùng chung (không tính vào 53 mã)

> Các chức năng này phục vụ công khai hoặc hạ tầng, không gắn với một actor đăng nhập. Chỉ liệt kê ở phụ lục theo đúng lựa chọn biên soạn.

#### PUB-01 · Khám phá & tìm kiếm công khai
- **Actor / Dữ liệu:** Khách vãng lai, KH · chỉ đọc.
- **API / UI:** `GET /api/public/kham-pha/trang-chu|khu-du-lich|dich-vu|diem-tham-quan` · `/`, `/khu-du-lich`, `/dich-vu`, `/diem-tham-quan`.
- **Mô tả:** Tầng dữ liệu dùng chung cho 3 trang danh sách và trang chủ; hợp nhất bộ lọc từ khóa/địa bàn/ngành/loại/giá/ngày.
- **Quy tắc:** Chỉ trả mục có lần duyệt mới nhất `DA_DUYET`; giá đã cộng phí sàn; lọc sai `422`; phân trang chuẩn; mỗi DV/DTQ kèm `hinh_anh` (tối đa 5 ảnh) cho thẻ sản phẩm.
- **Kiểm thử:** 100% — `slice_3A.test.js` 3A.1–3A.5, 3A.8.

#### PUB-02 · Chi tiết công khai + Preview nội bộ
- **Actor / Dữ liệu:** Khách, KDL, Sàn · chỉ đọc.
- **API / UI:** `GET /api/public/chi-tiet/{khu-du-lich|dich-vu|diem-tham-quan}/:slug` · 3 trang chi tiết.
- **Mô tả:** Lớp dùng chung cho `KH-05`: trả chi tiết đầy đủ và cho phép chủ thể xem bản chưa duyệt qua `?preview=kdl|san`.
- **Quy tắc:** Đã duyệt mới tăng lượt xem; chưa duyệt chỉ owner/Sàn xem, người ngoài `404`; preview khóa nút đặt.
- **Kiểm thử:** 100% — `slice_2D.test.js` 2D.7, 2D.8; `slice_3A.test.js` 3A.7; `markup_pricing.test.js`.

#### PUB-03 · Đánh giá công khai
- **Actor / Dữ liệu:** Khách vãng lai · đọc bảng đánh giá.
- **API / UI:** `GET /api/public/danh-gia/:type/:slug` · khối đánh giá trong 3 trang chi tiết.
- **Mô tả:** Trả danh sách đánh giá kèm phản hồi của KDL và thống kê số lượng theo số sao.
- **Quy tắc:** Che tên khách; không lộ `*_ma`; chỉ đánh giá của sản phẩm đã duyệt; phân trang.
- **Kiểm thử:** 100% — `slice_6A.test.js` 6A.5, 6A.9.

#### PUB-04 · Mã giảm giá công khai
- **Actor / Dữ liệu:** Khách vãng lai, KH (token tùy chọn) · `magiamgiasan`, `magiamgiakhudulich`.
- **API / UI:** `GET /api/public/ma-giam-gia` · `/ma-giam-gia`.
- **Mô tả:** Trang “săn mã”: liệt kê mã còn hiệu lực của Sàn và của từng KDL; nếu đã đăng nhập thì đánh dấu mã đã lưu.
- **Quy tắc:** **Ẩn mã gốc**, chỉ hiện mô tả/mức giảm; lọc theo `kdl_slug` phải trả đúng voucher của KDL đó; loại mã hết hạn/hết lượt.
- **Kiểm thử:** 100% — `slice_3C.test.js` 3C.6, 3C.7; `audit_fixes.test.js` FIX.5.

#### PUB-05 · Bộ danh mục chung
- **Actor / Dữ liệu:** mọi actor · đọc danh mục gốc.
- **API / UI:** `GET /api/public/danh-muc/bootstrap`, `/tinh`, `/xa`, `/ngan-hang`, `/doi-tuong-ve`, `/loai-dich-vu`, `/loai-diem-tham-quan`, `/nganh-dich-vu`, `/phuong-thuc-thanh-toan` · dùng trong form đăng ký, bộ lọc và trình soạn sản phẩm.
- **Mô tả:** Một điểm gọi duy nhất (hoặc gọi lẻ) để nạp toàn bộ danh mục nền tảng cho form; tránh mỗi trang tự định nghĩa lại.
- **Quy tắc:** Chỉ trả dữ liệu đang dùng; ngân hàng kèm logo + BIN; không trả cột nội bộ; cây ngành trả dạng cây để FE hiển thị cha–con.
- **Kiểm thử:** 90% — được phủ gián tiếp qua `slice_2A` 2A.7 và các test HTTP dùng bootstrap; không có test riêng cho từng endpoint danh mục.

#### PUB-06 · Webhook SePay
- **Actor / Dữ liệu:** SePay (hạ tầng) · `giaodich_sepay`, `hoadonkdltheokdl`, `phieutattoanphisan`, `phieutrogiagiamgiasan`.
- **API / UI:** `POST /api/public/webhooks/sepay/:webhookToken` · không có UI.
- **Mô tả:** Điểm nhận duy nhất cho mọi giao dịch: khách trả tiền đơn, KDL tất toán phí sàn, Sàn trả trợ giá, và các khoản tiền ra khác. Hệ thống xác thực, ghi nhật ký, rồi khớp với chứng từ tương ứng.
- **Quy tắc:** Xác thực `Apikey`/`Bearer` theo **đúng tài khoản sở hữu token** (sai/thiếu `401`, token lạ `404`); **idempotent** theo `gdsp_sepay_id` (retry không chốt lại đơn/vé); tiền ra hoặc nội dung không mã chỉ ghi log, không khớp; endpoint giả lập chỉ bật khi `NODE_ENV !== 'production'`.
- **Kiểm thử:** 100% — `slice_4C.test.js` 4C.1, 4C.5, 4C.6; `slice_5C.test.js` 5C.7–5C.11.

---

## Phụ lục B — Khoảng trống và rủi ro đã biết

| # | Điểm | Ảnh hưởng | Cách xử lý |
|---|---|---|---|
| 1 | Frontend **không có test tự động** | Hồi quy UI chỉ phát hiện khi kiểm tay | Giữ kỷ luật kiểm UI từng gói; có thể bổ sung Playwright ngoài phạm vi luận văn |
| 2 | Webhook SePay chưa kiểm với tài khoản thật | Chưa chứng minh được end-to-end ngoài môi trường dev | Đã test đầy đủ bằng payload mô phỏng + endpoint giả lập; khi triển khai cần trỏ webhook thật và đối soát 1 giao dịch nhỏ |
| 3 | UI các gói `2A`–`5C` chưa được kiểm lại trong phiên 27/12 | Rủi ro hồi quy giao diện | Đã kiểm khi hoàn tất từng gói; nếu cần báo cáo cuối nên chạy một lượt regression 3 vai trò |
| 4 | `KDL-13` (phí hủy) và `KH-03` (tài khoản nhận hoàn) thiếu test riêng cho toàn bộ CRUD | Độ phủ 80–90% | Đã có test validator + test luồng sử dụng dữ liệu này (`5A`, `5B`) |
| 5 | `KDL-11` không có trạng thái phê duyệt | Đề xuất chỉ là thông báo, không truy vết được “đã xử lý chưa” | Ghi nhận như giới hạn thiết kế; muốn khép kín phải thêm bảng đề xuất |
| 6 | Cơ sở dữ liệu hiện chỉ còn dữ liệu gốc tối thiểu | Ảnh chụp minh họa báo cáo sẽ trống | Chạy `npm run db:seed:demo` khi cần chụp màn hình |
| 7 | Chưa cấu hình `.env` production (DB, JWT, SePay) | Không thể chạy thật ngoài máy dev | Người triển khai tự điền; tài liệu không chứa bí mật |
| 8 | Toàn bộ thay đổi `5A`→`6B` **chưa commit** | Chưa có mốc phiên bản | Commit theo nhóm chức năng khi được phép; không tự `git add/commit/push` |

---

> **Kết luận:** hệ thống có **53 chức năng chính** (25 đơn · 4 danh mục nền tảng · 9 tra cứu · 15 luồng) và **6 chức năng dùng chung** ở phụ lục. Mọi chức năng đều có đường đi đầy đủ **Model → Service → Validator → Controller → Route → Service FE → Hook → Trang/Component → Route FE**, được bảo vệ bởi 193 test backend và guard kiến trúc.
