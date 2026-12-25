# 08 — Bộ Quy chuẩn Kiến trúc & Kỹ thuật Hệ thống (To-Be)

Tài liệu đặc tả kiến trúc chuẩn hóa tối ưu cho **Sàn TMĐT Du lịch — Cụm Điểm Tham Quan** (`74 bảng PostgreSQL` · đối soát tự động SePay Webhook), kết hợp phân lớp sạch, hợp đồng dữ liệu chặt chẽ, tối ưu hiệu năng/giao dịch đa KDL và giao diện responsive toàn dải `320px → 3440px`.

Phân nhánh theo đúng 3 actor + phần dùng chung:
- `san/` — Admin sàn (`role: 'SAN'`)
- `kdl/` — Khu du lịch (`role: 'KDL'`)
- `kh/` — Khách hàng (`role: 'KH'`) & trang công khai
- `common/` — Xác thực chung, danh mục công khai (`tinh`, `xa`, loại/ngành...), upload

---

## 1. Cấu trúc thư mục chuẩn hóa

### 1.1. Backend (`Node.js CommonJS · Express 5 · pg · jsonwebtoken · bcryptjs · multer`)

```text
backend/
├─ server.js                       # đọc env -> middleware chung -> mount routes -> errorHandler -> listen + SIGTERM
├─ package.json                    # CommonJS, scripts: dev, start, test (dùng node --test có sẵn)
├─ .env.example                    # mẫu đủ biến môi trường (cấm commit .env thật)
├─ db/
│  └─ migrations/                  # 001_*.sql + 001_*.down.sql (người dùng chủ động chạy DDL)
└─ src/
   ├─ config/
   │  ├─ env.js                    # đọc + validate biến bắt buộc ngay khi khởi động (fail-fast)
   │  └─ db.js                     # pg Pool singleton, export { query, connect, end }
   ├─ middlewares/
   │  ├─ auth.js                   # verifyToken, requireRole('SAN' | 'KDL' | 'KH')
   │  ├─ validate.js               # validate(fn) chạy hàm validator thuần, gán lại req.body
   │  ├─ upload.js                 # multer giới hạn size/MIME, đặt tên UUID, ghi nhận req._uploadedFiles
   │  └─ errorHandler.js           # gom lỗi AppError/pg + tự dọn file rác nếu request lỗi
   ├─ validators/                  # hàm thuần kiểm tra & chuẩn hóa input (không cần cài thư viện ngoài)
   │  ├─ common/
   │  ├─ san/
   │  ├─ kdl/
   │  └─ kh/
   ├─ routes/                      # ≤ 40 dòng/file: chỉ nối verifyToken -> requireRole -> validate -> controller
   │  ├─ index.js                  # gom & mount toàn bộ nhóm route (/api/public, /api/san, /api/kdl, /api/kh)
   │  ├─ common/*Routes.js
   │  ├─ san/*Routes.js
   │  ├─ kdl/*Routes.js
   │  └─ kh/*Routes.js
   ├─ controllers/                 # ≤ 70 dòng/file: đọc req, lấy kdl_ma/kh_ma từ req.auth, gọi service, trả respond
   │  ├─ common/*Controller.js
   │  ├─ san/*Controller.js
   │  ├─ kdl/*Controller.js
   │  └─ kh/*Controller.js
   ├─ services/                    # ≤ 180 dòng/file: toàn bộ nghiệp vụ, kiểm quyền sở hữu, sinh mã, transaction
   │  ├─ common/*Service.js
   │  ├─ san/*Service.js
   │  ├─ kdl/*Service.js
   │  └─ kh/*Service.js
   ├─ models/                      # ≤ 140 dòng/file: CHỈ chứa SQL tham số hóa ($1, $2...), nhận (..., client = db)
   │  ├─ common/*Model.js
   │  ├─ san/*Model.js
   │  ├─ kdl/*Model.js
   │  └─ kh/*Model.js
   └─ shared/
      ├─ constants/                # mã trạng thái, giới hạn upload, hằng số nghiệp vụ
      ├─ errors/
      │  ├─ AppError.js
      │  └─ codes.js               # bảng mã lỗi chuẩn toàn hệ thống
      ├─ http/
      │  └─ respond.js             # ok(), created(), noContent()
      ├─ services/
      │  ├─ notificationService.js # [TỐI ƯU MỚI] gom chung gửi thông báo + file/ảnh cho KDL, KH, Sàn & batch followers
      │  └─ ownershipGuard.js      # [TỐI ƯU MỚI] kiểm tra chéo tài nguyên thuộc đúng kdl_ma / kh_ma
      └─ utils/
         ├─ codeGenerator.js       # sinh mã (*_ma) an toàn bằng advisory lock / FOR UPDATE trong transaction
         ├─ money.js               # [TỐI ƯU MỚI] nhân/cộng/phân bổ tiền chính xác tuyệt đối trên số nguyên (không float)
         ├─ paging.js              # parsePageParams(query) + buildMeta(page, pageSize, total)
         └─ tx.js                  # [TỐI ƯU MỚI] helper withTransaction(async (client) => ...) tự COMMIT/ROLLBACK/release
```

### 1.2. Frontend (`React 19 · Vite · React Router · Tailwind CSS · Axios`)

```text
frontend/
├─ vite.config.js
├─ tailwind.config.js              # mở rộng screens 3xl (1920px), 4xl (2560px), maxWidth.reading (72ch)
├─ eslint.config.js
├─ .env.example                    # VITE_API_URL=http://localhost:8080/api
└─ src/
   ├─ main.jsx                     # mount + BrowserRouter
   ├─ App.jsx                      # AuthProvider + ToastProvider + AppRoutes
   ├─ config/
   │  ├─ axiosClient.js            # 1 instance duy nhất, gắn Bearer token, tự điều hướng đúng trang login theo role khi 401
   │  └─ http.js                   # unwrap(), unwrapPage(), toApiError()
   ├─ constants/
   │  └─ routes.js                 # hằng số đường dẫn ROUTES (cấm hard-code rải rác)
   ├─ services/                    # ≤ 60 dòng/file: CHỈ gọi HTTP + unwrap, named export, cấm import React
   │  ├─ common/*Service.js
   │  ├─ san/*Service.js
   │  ├─ kdl/*Service.js
   │  └─ kh/*Service.js
   ├─ hooks/                       # ≤ 120 dòng/file: state + useCallback + chống race condition phân trang
   │  └─ use*.js
   ├─ contexts/                    # CHỈ chứa state toàn cục thật: AuthContext, ToastContext
   ├─ components/                  # ≤ 150 dòng/file: thuần UI qua props, cấm gọi axios/service
   │  ├─ common/                   # CrudToolbar, CrudDataTable, CenterModal, Pagination, EmptyState, PageSkeleton, ConfirmDialog, EntityNewTabLink
   │  ├─ san/
   │  ├─ kdl/
   │  └─ kh/
   ├─ pages/                       # ≤ 300 dòng/file: lắp hook + component, xử lý đủ Loading / Empty / Error
   │  ├─ admin/*.jsx
   │  ├─ kdl/*.jsx
   │  ├─ kh/*.jsx
   │  └─ auth/*.jsx
   ├─ routes/                      # bắt buộc React.lazy + Suspense + ProtectedRoute theo role
   │  ├─ AppRoutes.jsx
   │  ├─ AdminRoutes.jsx
   │  ├─ KdlRoutes.jsx
   │  ├─ KhRoutes.jsx
   │  └─ ProtectedRoute.jsx
   ├─ layouts/                     # DashboardLayout (w-full co giãn), CustomerLayout (+ MobileBottomNav), Sidebar, Header
   └─ utils/                       # format tiền vi-VN, ngày giờ Asia/Ho_Chi_Minh (không cắt ngày bằng toISOString)
```

---

## 2. Bản đồ phụ thuộc một chiều & Quy tắc đặt tên

### 2.1. Ranh giới gọi lớp (Vi phạm = Sai kiến trúc)

| Tầng | Được phép import / gọi | BỊ CẤM TUYỆT ĐỐI |
|---|---|---|
| BE `routes/*` | `controllers`, `middlewares`, `validators` | `services`, `models`, `config/db`, `pg` |
| BE `controllers/*` | `services`, `shared/http/respond`, `shared/errors` | `models`, `config/db`, `pg`, viết câu SQL |
| BE `services/*` | `models`, `shared/*`, `services` cùng nghiệp vụ | `express`, `req`, `res`, viết chuỗi SQL thô |
| BE `models/*` | `config/db` | `services`, `controllers`, `throw AppError` |
| BE `validators/*` | `shared/errors/AppError` | `models`, `services`, truy vấn DB |
| FE `pages/*` | `hooks`, `components`, `contexts`, `utils`, `constants` | `axiosClient`, `services/*` trực tiếp |
| FE `hooks/*` | `services`, `config/http`, React hooks | JSX, CSS |
| FE `services/*` | `config/axiosClient`, `config/http` | `react`, `pages`, `components`, `localStorage` |
| FE `components/*` | `components/common/*`, `utils` | `services/*`, `axiosClient`, `components` của actor khác |

> Ngoại lệ duy nhất ở FE: `AuthContext` được gọi `authService` và đọc/ghi `localStorage`.

### 2.2. Đặt tên chuẩn
- **Backend:** CommonJS (`require` / `module.exports`). Tên file `<domain>Model.js`, `<domain>Service.js`, `<domain>Controller.js`, `<domain>Routes.js`, `<domain>Validator.js` (vd: `khungGioPhucVuService.js`).
- **Frontend:** ESM (`import` / `export`). Service luôn **named export** (`export const dichVuKdlService = { getAll, getById, create, update, remove }`). Component/Page viết `PascalCase.jsx` (`KhungGioPhucVuCRUD.jsx`), Hook viết `use<Domain>.js`.
- **API Path:** `/api/<nhánh>/<danh-từ-kebab-case>` (vd: `/api/kdl/khung-gio-phuc-vu`, `/api/kh/lich-trinh`, `/api/san/nganh-dich-vu`), không nhét động từ kiểu `/getDichVu`.

---

## 3. Hợp đồng Dữ liệu & Mã lỗi thống nhất

### 3.1. JSON Thành công & Phân trang
```json
// Đơn lẻ hoặc mutation (200 / 201)
{
  "data": { "kgpvkdl_ten": "Ca sáng", "kgpvkdl_batdau": "07:30:00" },
  "message": "Tạo khung giờ phục vụ thành công"
}

// Danh sách có phân trang (200)
{
  "data": [ ... ],
  "meta": { "page": 1, "pageSize": 20, "total": 54, "totalPages": 3 }
}
```
- `data` luôn tồn tại (danh sách rỗng trả `[]`, không trả `null`).
- **Ẩn khóa mã trên UI — ngoại lệ cho Mã vé điện tử & Mã nội dung SePay:** Trên giao diện tuyệt đối không hiển thị hoặc cho phép sửa bất kỳ cột `*_ma` nào (FE chỉ dùng `*_ma` ngầm làm `key` / tham số nội bộ, và tuyệt đối không bao giờ trả cột hash mật khẩu) — **ngoại trừ `ve_dv_kdl_ma`, `ve_dtq_kdl_ma`** (hiển thị kèm QR làm *Mã vé điện tử*) và **các mã nội dung chuyển khoản VietQR để SePay tự động bóc tách** (`hdtkdl_madoisoat`, `pttps_ma`, `pttg_ma`, `ht_kdl_ma`).
- Tiền trả về dạng chuỗi thập phân từ `NUMERIC(14,2)` (vd `"150000.00"`), FE format hiển thị `vi-VN`.

### 3.2. JSON Lỗi & Bảng mã chuẩn (`shared/errors/codes.js`)
```json
{
  "code": "VALIDATION_ERROR",
  "message": "Dữ liệu đầu vào không hợp lệ",
  "errors": [{ "field": "kgpvkdl_ten", "message": "Tên khung giờ không được để trống" }]
}
```

| `code` | HTTP | Tình huống sử dụng |
|---|---:|---|
| `VALIDATION_ERROR` | `422` | Sai định dạng, thiếu trường bắt buộc, chọn ngành không phải nút lá |
| `INVALID_FILE` | `422` | File tải lên vượt dung lượng hoặc sai MIME |
| `UNAUTHORIZED` | `401` | Chưa đăng nhập hoặc JWT hết hạn/không hợp lệ |
| `FORBIDDEN` | `403` | Sai vai trò (`SAN`/`KDL`/`KH`) hoặc truy cập tài nguyên của KDL/KH khác |
| `NOT_FOUND` | `404` | Không tìm thấy bản ghi (hoặc mục chưa `DA_DUYET` trên trang khách) |
| `DUPLICATE_RESOURCE` | `409` | Trùng SĐT khách hàng, trùng email KDL, đánh giá trùng |
| `FK_CONSTRAINT` | `409` | Xóa bản ghi đang được tham chiếu (`pg error 23503`) |
| `CONFLICT` | `409` | Hết tồn vé theo khung giờ, mã giảm giá hết lượt, sửa lịch trình đã `lt_dadat = TRUE` |
| `RATE_LIMITED` | `429` | Đăng nhập sai quá ngưỡng cho phép |
| `INTERNAL_ERROR` | `500` | Lỗi hệ thống không lường trước (ẩn chi tiết SQL, chỉ log phía server) |

---

## 4. Bảy tối ưu kiến trúc đặc thù cho Sàn Du lịch Cụm Điểm Tham Quan

Đây là 7 cơ chế thiết kế riêng cho cấu trúc 74 bảng của dự án nhằm triệt tiêu lỗi dữ liệu, deadlock, trùng giao dịch SePay và lặp code:

### 4.1. Helper Transaction chuẩn & Mọi Model đều nhận `client = db`
- Viết 1 hàm duy nhất `withTransaction(fn)` tại `shared/utils/tx.js` (tự `connect()`, `BEGIN`, `COMMIT`, `ROLLBACK` và `client.release()` trong `finally`).
- Mọi hàm ghi/khóa ở `models/*` đều có chữ ký `(data, client = db)` để dùng được cả đơn lẻ lẫn bên trong transaction lớn.
- Tuyệt đối không thực hiện I/O ngoài (gửi mail, xử lý file nặng) bên trong khối `BEGIN ... COMMIT`.

### 4.2. Thứ tự khóa chống Deadlock khi Đặt đơn Lịch trình Đa KDL
Một `lichtrinh` chứa nhiều `chitietlichtrinh_dvkdl` và `chitietlichtrinh_dtq` của nhiều KDL khác nhau. Khi nhiều khách đặt vé đồng thời:
1. **Bắt buộc sắp xếp (sort) danh sách khóa tăng dần** theo chuỗi định danh trước khi gọi `SELECT ... FOR UPDATE`:
   - Tồn điểm tham quan: sort theo `(dtq_ma, kgpvkdl_ma, dtv_ma, dtqton_ngay)`
   - Tồn dịch vụ: sort theo `(dvkdl_ma, kgpvkdl_ma, dtv_ma, dvkdlton_ngay)`
   - Mã giảm giá KDL: sort theo `mgg_kdl_ma`, sau đó khóa `mgg_san_ma` (nếu có).
2. Nhờ thứ tự khóa toàn cục cố định, PostgreSQL **không bao giờ bị deadlock** dù 2 lịch trình chứa chéo cùng tập dịch vụ theo thứ tự ngược nhau.

### 4.3. Tính tiền chính xác tuyệt đối (`shared/utils/money.js`)
- Không dùng phép nhân số thực JS (`0.1 + 0.2 !== 0.3`).
- Chuyển tiền sang đơn vị xu nguyên (`BigInt`, nhân `100`) để tính `thanhtien`, chiết khấu `pcks_phantram`, giảm giá KDL (có trần `mgg_kdl_sotiengiamtoidamoilan`), phân bổ giảm giá sàn và `hdtkdl_tienkdlthucnhan`, đảm bảo `SUM(hoadonkdltheokdl)` khớp 100% đến từng xu với `hoadonkhudulich`.

### 4.4. Dịch vụ Thông báo hợp nhất (`shared/services/notificationService.js`)
Ba cụm (`thongbao_kdl*`, `thongbao_kh*`, `thongbao_san*`) có cấu trúc đối xứng 100%. Gom vào 1 service nội bộ duy nhất:
- `notifyKdl({ kdl_ma, ten, noidung, files, images }, client)`
- `notifyKh({ kh_ma, ten, noidung, files, images }, client)`
- `notifySan({ stmdtdl_ma, ten, noidung, files, images }, client)`
- `notifyKdlFollowers({ kdl_ma, filter, ten, noidung, files, images }, client)` — dùng **1 câu lệnh batch `INSERT INTO thongbao_kh ... SELECT ...`** thay vì vòng lặp N câu query khi KDL có hàng nghìn người theo dõi!

### 4.5. Chốt chặn cô lập Tenant KDL gián tiếp (`shared/services/ownershipGuard.js`)
Trong schema, `dichvu_kdl` không có trực tiếp cột `kdl_ma` (mà đi qua `danhmucdv_kdl.kdl_ma`), tương tự `diem_tham_quan` đi qua `danhmucdiemthamquan.kdl_ma`.
- Cung cấp hàm dùng chung `assertDichVuOwnedByKdl(dvkdlMa, kdlMa, client)` và `assertDtqOwnedByKdl(dtqMa, kdlMa, client)`, đồng thời kiểm tra mọi `kdv_ma`, `kgpvkdl_ma`, `dmdvkdl_ma`, `dmdtq_ma`, `mgg_kdl_ma` gửi lên đều thuộc đúng `req.auth.kdl_ma` (vi phạm → ném `403 FORBIDDEN` hoặc `404 NOT_FOUND`).

### 4.6. Mẫu truy vấn bảng lịch sử theo mốc thời gian & Tự dọn file Upload rác
- **Bảng hiệu lực theo thời điểm** (`gia_dvkdl`, `giathamquan`, `phichieckhausan`, `phuphihuydonkdl`) và **bảng trạng thái mới nhất** (`chitiet_tt_duyet_dvkdl`, `chitiet_ttd_dtq`, `chitiettrangthai_hdkdl`): dùng `DISTINCT ON (...) ... WHERE thoidiem <= $asOf ORDER BY ..., thoidiem DESC` hoặc `LEFT JOIN LATERAL (... LIMIT 1)` — **cấm** chạy vòng lặp query từng dòng (N+1).
- **Dọn file rác (`upload.js` + `errorHandler.js`):** Multer lưu file với tên `crypto.randomUUID() + ext` vào thư mục `/uploads/<phan_loai>/` ngoài `src/` và đẩy đường dẫn vào `req._uploadedFiles`. Nếu validator ném `422` hoặc transaction rollback, `errorHandler` tự động `fs.unlink` toàn bộ `req._uploadedFiles` để ổ đĩa không bao giờ tồn file mồ côi.

### 4.7. Đối soát tự động SePay Webhook & Chống xử lý trùng Idempotency (`POST /api/public/webhooks/sepay`)
- Xác thực chữ ký/khóa Webhook từ header `Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>` (sai khóa → trả `401 UNAUTHORIZED`).
- Bọc toàn bộ xử lý Webhook trong `withTransaction`: thực hiện `INSERT INTO giaodich_sepay (..., gdsp_sepay_id) VALUES (...) ON CONFLICT (gdsp_sepay_id) DO NOTHING RETURNING gdsp_ma` — nếu không có dòng trả về (SePay gọi retry trùng ID) thì `COMMIT` và trả ngay `200 OK` để đảm bảo **Idempotency tuyệt đối**.
- Tự động phân tuyến theo tiền tố mã bóc tách `gdsp_madoisoat` (`code` / `content`):
  1. `DHKDL*` (`IN` vào STK KDL, `transferAmount >= hdtkdl_tongtienthanhtoan`): chuyển `hoadonkdltheokdl` sang `DA_THANH_TOAN`, sinh tự động toàn bộ vé `ve_dv_kdl` & `ve_dtq_kdl` thuộc KDL đó (và đồng bộ đơn tổng nếu tất cả KDL con đã thanh toán).
  2. `TTPS*` (`IN` vào STK Sàn, `transferAmount >= pttps_tongtien`): bật `phieutattoanphisan.pttps_trangthai = TRUE` (KDL tất toán phí sàn).
  3. `TTTG*` (`IN` vào STK KDL, `transferAmount >= pttg_tongtien`): bật `phieutrogiagiamgiasan.pttg_trangthai = TRUE` (Sàn trả tiền trợ giá giảm giá Sàn cho KDL).
  4. `HTKDL*` (`OUT` từ STK KDL, `transferAmount >= ht_kdl_sotienhoan`): bật `hoantien_kdl.ht_kdl_trangthaihoantien = TRUE` (hoàn tiền sự cố cho khách).

---

## 5. Quy tắc chuẩn cho Frontend & Trải nghiệm Giao diện

### 5.1. Phân trang phía Server bắt buộc (`FE-PAG`)
- Mọi danh sách có thể tăng trưởng theo thời gian (DV, DTQ, KDL, hóa đơn, thông báo, đánh giá, sự cố...) **bắt buộc phân trang từ server** (`?page=1&pageSize=20`, tối đa `100`). Cấm tải cả bảng rồi `.slice()` ở FE.
- Đồng bộ `page`, `pageSize` và bộ lọc lên URL query params để F5 / Back / chia sẻ link không mất trạng thái.
- Đổi từ khóa hoặc bộ lọc → reset `page = 1`. Xóa dòng cuối cùng của trang cuối → tự lùi về `page - 1`.
- Dùng biến đếm request (`const ticket = ++seq.current`) hoặc `AbortController` trong hook để bỏ qua kết quả đến muộn; giữ dữ liệu cũ + lớp phủ mờ khi chuyển trang để không giật layout.

### 5.2. Lazy-load & Tối ưu tải trang (`FE-LZY`)
- Mọi route (trừ trang đăng nhập) bọc bằng `React.lazy(() => import(...))` + `<Suspense fallback={<PageSkeleton />}>`.
- Modal/hộp thoại nặng chỉ mount khi `open === true`. Ảnh danh sách gắn `loading="lazy"` + `aspect-ratio` cố định. Debounce ô tìm kiếm `300ms`.

### 5.3. Responsive toàn dải `320px → 3440px` (`FE-RSP`)
- **Mobile-first**, mở rộng cấu hình Tailwind thêm `'3xl': '1920px'` (màn 27") và `'4xl': '2560px'` (màn 29"/34" ultrawide) + `maxWidth: { reading: '72ch' }`.
- Khung chính dùng `min-h-dvh` và `w-full` + padding ngang co giãn liên tục — **cấm đặt trần cứng `max-w-7xl` (1280px)** gây khoảng trắng chết trên màn lớn; chỉ giới hạn bề rộng đoạn văn mô tả dài bằng `max-w-reading`.
- Không xuất hiện thanh cuộn ngang trang ở mọi kích thước `>= 320px`; bảng nhiều cột bọc `overflow-x-auto` + ghim cột đầu (`sticky left-0`).
- Hộp thoại form (`CenterModal`) nổi chính giữa vùng nội dung, cao theo nội dung với trần `max-h-[80dvh]`, thân `overflow-y-auto`, đóng được bằng phím `Esc`.
- Mọi màn hình dữ liệu phải xử lý đủ **3 trạng thái**: **Đang tải (Skeleton)** · **Rỗng (`EmptyState`)** · **Lỗi (kèm nút Thử lại)**; thông báo dùng `ToastNotification`, xác nhận xóa dùng `ConfirmDialog` (cấm `alert()`).
- **Trải nghiệm Điện thoại chuyên biệt cho Khách hàng (`CustomerLayout` + `MobileBottomNav`):** Trên màn hình di động (`< 768px`), ẩn Sidebar cá nhân và hiển thị **Thanh điều hướng đáy cố định (`MobileBottomNav`, vùng chạm `>= 44×44px`)** gồm 5 mục thao tác nhanh bằng 1 tay (*Khám phá · Lịch trình · Xuất trình vé · Thông báo · Cá nhân*); danh sách đơn hàng, lịch trình, voucher chuyển từ bảng ngang sang **Thẻ dọc (`Card`)**, nút hành động chính ghim dưới đáy (`sticky bottom`), và màn hình **Xuất trình vé** hỗ trợ vuốt ngang từng vé hiển thị QR lớn sắc nét kèm mã vé.

### 5.4. Liên kết mở Tab mới (`EntityNewTabLink`) & Chế độ Preview nội bộ
- Dùng thống nhất component `EntityNewTabLink` ở cả 3 phân hệ (`KH`, `KDL`, `SAN`): mọi nơi hiển thị `kdl_ten`, `dvkdl_ten`, `dtq_ten` đều render thẻ `<a target="_blank" rel="noopener noreferrer">` dẫn tới `/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`.
- Tham số `:slug` kết hợp tên không dấu với token mã hóa hai chiều phía server (`shared/utils/slugToken.js`) để tab mới / F5 / chia sẻ link tự giải mã được bản ghi mà không bao giờ lộ khóa thô `*_ma` lên thanh địa chỉ.
- Endpoint chi tiết công khai nhận `optionalVerifyToken`: khách vãng lai / `KH` chỉ đọc được mục `DA_DUYET` (còn lại trả `404 NOT_FOUND`); riêng **KDL chính chủ (`req.auth.kdl_ma`)** và **Admin Sàn (`role: 'SAN'`)** luôn đọc được bản ghi ở chế độ **Preview nội bộ** kèm trạng thái duyệt hiện tại để kiểm tra giao diện thực tế mà không gặp lỗi `404`.

---

## 6. Mẫu Code Chuẩn (Copy-Paste Chuẩn Hóa)

### 6.1. `backend/src/shared/utils/tx.js`
```js
const db = require('../../config/db');

async function withTransaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
```

### 6.2. `backend/src/shared/errors/AppError.js` & `middlewares/validate.js`
```js
// shared/errors/AppError.js
class AppError extends Error {
  constructor(code, status, message, errors = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.errors = errors;
  }
}
module.exports = { AppError };

// middlewares/validate.js (nhận hàm validator thuần, không cần thư viện ngoài)
function validate(validatorFn) {
  return (req, res, next) => {
    try {
      req.body = validatorFn(req.body || {});
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
module.exports = { validate };
```

### 6.3. `backend/src/shared/utils/codeGenerator.js` (An toàn đồng thời)
```js
const db = require('../../config/db');

// Bảng/cột chỉ truyền từ hằng nội bộ của code, tuyệt đối không truyền từ input người dùng
async function nextCode(prefix, table, column, pad = 6, client = db) {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${table}.${column}`]);
  const { rows } = await client.query(
    `SELECT COALESCE(MAX(SUBSTRING(${column} FROM '\\d+$')::bigint), 0) AS max_num FROM ${table}`
  );
  const nextNum = BigInt(rows[0].max_num) + 1n;
  return `${prefix}${nextNum.toString().padStart(pad, '0')}`;
}

module.exports = { nextCode };
```

### 6.4. `frontend/src/config/http.js`
```js
export const unwrap = (res) => res?.data?.data ?? res?.data;
export const unwrapPage = (res) => ({
  data: res?.data?.data ?? [],
  meta: res?.data?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 },
});

export const toApiError = (error) => ({
  status: error?.response?.status ?? 0,
  code: error?.response?.data?.code ?? 'NETWORK_ERROR',
  message: error?.response?.data?.message ?? 'Không kết nối được máy chủ',
  errors: error?.response?.data?.errors ?? [],
});
```

---

## 7. Checklist Bàn giao Module Mới (`Definition of Done`)

Một module có giao diện chỉ được báo **Hoàn thành** khi đủ **7 mục Backend + 4 mục Frontend**:
1. **Backend:** `(B1)` Migration (nếu đổi DB, chờ chủ dự án chạy) → `(B2)` Model (`client = db`, SQL `$1`, có `LIMIT`) → `(B3)` Service (cô lập `kdl_ma`/`kh_ma`, `AppError`, transaction) → `(B4)` Validator → `(B5)` Controller (`respond`) → `(B6)` Route (`verifyToken`, `requireRole`, `validate`) → `(B7)` Mount vào `routes/index.js` / `server.js` + unit test `node:test`.
2. **Frontend:** `(F1)` Service (`unwrap`, named export) → `(F2)` Hook (`loading/error/reload` + phân trang `seq`) → `(F3)` Page/Component (ẩn mọi `*_ma`, đủ Loading/Empty/Error, responsive `320→3440px`) → `(F4)` Khai báo Route `React.lazy` + gắn Menu Sidebar.
3. **Kiểm chứng thật:** Chạy `node --test` (BE) + `vite build` (FE) không lỗi, rà không còn `console.log` nhạy cảm, báo cáo kèm đề xuất lệnh Git (chưa tự commit).
