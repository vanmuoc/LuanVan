# 09 — Hồ sơ Bàn giao Hiện trạng, Sổ tay Bẫy SQL & Giao thức Phối hợp Đa Mô hình

Tài liệu này là **cầu nối kỹ thuật bắt buộc đọc ngay sau `AGENTS.md`** dành cho mọi mô hình AI (Claude, GPT, Gemini, DeepSeek, Qwen, Cursor...) tham gia phát triển tiếp từ **Chặng 2 → Chặng 6**. Mục tiêu: **0% suy diễn mơ hồ, 0% bịa tên cột SQL, 0% viết trùng code đã có, và cho phép nhiều mô hình cùng code song song không đụng file nhau**.

---

## 1. Bảng Theo dõi Tiến độ Toàn Dự án (`Master Progress Matrix`)

> **Quy tắc cập nhật:** Khi hoàn tất một Gói và chạy PASS 100% cả `npm test` (Backend) lẫn `vite build` (Frontend), mô hình thực thi đổi trạng thái gói đó từ `[PENDING]` sang `[DONE]`.

| Chặng | Mã Gói | Tên Gói Công Việc E2E | Nhánh Actor chính | Phụ thuộc trước | Mã Chức năng (`docs/05..07`) | Trạng thái |
|---|---|---|---|---|---|---|
| **Chặng 1** | **`1`** | Nền tảng, Migration 75 bảng, Seed 5 bảng tĩnh, Auth, Hồ sơ GPS & Ngân hàng/SePay | `common`, `kh`, `kdl`, `san` | — | `KH-01..03`, `KDL-01..02`, `SAN-01` | **`[DONE]`** |
| **Chặng 2** | **`2A`** | Danh mục gốc Admin Sàn (Cây ngành DV & Chiết khấu, Loại DV/DTQ, Đối tượng vé, Ngân hàng) | `san` | `1` | `SAN-02..05` | **`[DONE]`** |
| **Chặng 2** | **`2B`** | Cấu hình nền KDL (Khu dịch vụ, Danh mục riêng, Khung giờ, Phí hủy, Đề xuất danh mục) | `kdl` | `1` | `KDL-03..05`, `KDL-11`, `KDL-13` | **`[DONE]`** |
| **Chặng 2** | **`2C`** | Quản lý Dịch vụ & Điểm tham quan KDL (Media, Giá theo đối tượng/ca, Tồn vé ngày) | `kdl` | `2A`, `2B` | `KDL-06..07`, `KDL-09..10` | **`[DONE]`** |
| **Chặng 2** | **`2D`** | Luồng Gửi duyệt – Kiểm duyệt Sàn & Trang chi tiết KDL/DV/DTQ kèm chế độ `Preview` | `kdl`, `san`, `kh` | `2C` | `KDL-08`, `SAN-06..07`, `KH-05` | **`[DONE]`** |
| **Chặng 3** | **`3A`** | Trang chủ, Khám phá toàn sàn, Khám phá theo KDL & Bản đồ Leaflet GPS | `kh`, `common` | `2D` | `KH-04..05`, `KH-18` | **`[DONE]`** |
| **Chặng 3** | **`3B`** | Tương tác Khách hàng: Yêu thích DV/DTQ & Theo dõi KDL | `kh` | `2D` | `KH-06..07` | `[PENDING]` |
| **Chặng 3** | **`3C`** | Quản lý Mã giảm giá KDL, Mã giảm giá Sàn & Kho săn lưu Voucher Khách hàng | `kdl`, `san`, `kh` | `1` (hoặc `2D`) | `KDL-12`, `SAN-08`, `KH-08` | `[PENDING]` |
| **Chặng 4** | **`4A`** | Giỏ Lịch trình đa KDL (Tối đa 10 LT mở, chi tiết DV/DTQ theo ca & Clone LT) | `kh` | `2D` | `KH-09..10`, `KH-12` | `[PENDING]` |
| **Chặng 4** | **`4B`** | Engine Đặt đơn Đa KDL chống Oversell/Deadlock, Áp Voucher kép & Hóa đơn `0đ` | `kh` | `3C`, `4A` | `KH-11`, `KH-13` | `[PENDING]` |
| **Chặng 4** | **`4C`** | Thanh toán nhiều Thẻ VietQR Realtime, Webhook SePay tiền vào & Giám sát Sàn | `common`, `kh`, `san` | `4B` | `KH-11`, `SAN-09` | `[PENDING]` |
| **Chặng 4** | **`4D`** | Xuất trình vé điện tử Mobile (`KH`) & Camera Quét QR / Check-in vé (`KDL`) | `kh`, `kdl` | `4C` | `KH-19`, `KDL-14` | `[PENDING]` |
| **Chặng 5** | **`5A`** | Hủy đơn (`CHO_THANH_TOAN` & `DA_THANH_TOAN`), Phí hủy, Sinh phiếu hoàn & Clone LT | `kh` | `4D` | `KH-14` | `[PENDING]` |
| **Chặng 5** | **`5B`** | Báo sự cố, Thẩm định Sàn, Minh chứng chuyển hoàn + Khách xác nhận/72h & Tra cứu TK | `kh`, `kdl`, `san` | `5A` | `KH-15`, `KDL-14`, `SAN-10..11` | `[PENDING]` |
| **Chặng 5** | **`5C`** | Quyết toán 2 chiều qua SePay: KDL tất toán phí sàn & Sàn trả trợ giá Voucher Sàn | `kdl`, `san`, `common` | `4D` | `KDL-19`, `SAN-15`, `SAN-09` | `[PENDING]` |
| **Chặng 6** | **`6A`** | Đánh giá 3 bảng (điểm TB gộp) + Phản hồi KDL + Hộp thư & Gửi thông báo đa phương tiện | `kh`, `kdl`, `san` | `4D`, `3B` | `KH-16..17`, `KDL-15..17`, `SAN-12..13` | `[PENDING]` |
| **Chặng 6** | **`6B`** | Dashboard Thống kê, Doanh thu, Check-in, Đánh giá & Cảnh báo chất lượng (`KDL` & `SAN`) | `kdl`, `san` | `5B`, `5C`, `6A` | `KDL-18`, `SAN-14` | `[PENDING]` |

---

## 2. Giao thức Phối hợp Đa Mô hình (Multi-Model Parallel & Sequential Protocol)

### 2.1. Đồ thị phụ thuộc & Các cặp Gói được phép chạy SONG SONG bởi nhiều Model

```mermaid
flowchart LR
  C1["Chặng 1 (DONE)"] --> S2A["2A (DONE)"]
  C1 --> S2B["2B (DONE)"]
  C1 --> S3C["3C (Voucher KDL/SAN/KH)"]
  S2A --> S2C["2C (DONE)"]
  S2B --> S2C
  S2C --> S2D["2D (DONE)"]
  S2D --> S3A["3A (DONE: Khám phá & Bản đồ)"]
  S2D --> S3B["3B (Thích & Theo dõi)"]
  S2D --> S4A["4A (Giỏ Lịch trình)"]
  S3C --> S4B["4B (Đặt đơn Đa KDL)"]
  S4A --> S4B
  S4B --> S4C["4C (SePay Webhook & VietQR)"]
  S4C --> S4D["4D (Xuất trình & Check-in vé)"]
  S4D --> S5A["5A (Hủy đơn & Phí hủy)"]
  S4D --> S5C["5C (Tất toán & Trợ giá SePay)"]
  S5A --> S5B["5B (Sự cố & Hoàn tiền KH)"]
  S4D --> S6A["6A (Đánh giá & Thông báo)"]
  S3B --> S6A
  S5B --> S6B["6B (Thống kê KDL & SAN)"]
  S5C --> S6B
  S6A --> S6B
```

- **Đợt song song 1 (ngay sau Chặng 1):** Model 1 làm **`2A`** (`san/*`) · Model 2 làm **`2B`** (`kdl/*`) — **0 file trùng nhau**! (đã xong)
- **Hiện trạng:** Chặng 2 (`2A`, `2B`, `2C`, `2D`) và Gói `3A` đã `[DONE]` — backend `57/57` test PASS, frontend `vite build` PASS, đã kiểm chứng API/browser thật với dữ liệu mẫu (kể cả mobile 375px, bản đồ Leaflet trên Trang chủ + danh sách KDL). Gói kế tiếp nên làm là **`3B` / `3C`**.
- **Đợt song song 2 (ngay sau `2D`/`3A`):** Model 1 làm **`3B`** · Model 2 làm **`3C`** (hoặc **`4A`**).
- **Đợt song song 3 (ngay sau `4D`):** Model 1 làm **`5A -> 5B`** · Model 2 làm **`5C`** · Model 3 làm **`6A`**.

### 2.2. Năm nguyên tắc cô lập File khi nhiều Model cùng làm việc
1. **Mỗi Gói có file Test riêng biệt:** Đặt tên `backend/tests/slice_<MãGói>.test.js` (ví dụ `slice_2A.test.js`, `slice_2B.test.js`). Trình chạy `node --test` tự động quét mọi `tests/*.test.js`. **CẤM** sửa `chang1.test.js` hoặc `architectureGuard.test.js`.
2. **Không đụng file của Actor khác:** Gói của `san` chỉ tạo file trong `{models,services,controllers,validators,routes}/san/` và `frontend/src/{services,components}/san/`, `pages/admin/`. Gói của `kdl` chỉ tạo trong `*/kdl/`.
3. **Cách nối Route Backend không gây xung đột:** `backend/src/routes/index.js` đã mount sẵn `/api/public/*`, `/api/kh`, `/api/kdl`, `/api/san`. Khi thêm module mới, tạo file route riêng (≤ 40 dòng, vd `backend/src/routes/san/sanCatalogRoutes.js`) rồi chỉ nối 1 dòng `sanProtectedRoutes.use('/...', ...)` vào cuối `sanRoutes.js` (hoặc `khuDuLichRoutes.js` / `khachHangRoutes.js` / `routes/index.js` nếu là `/api/public/...`).
4. **Cách nối Route Frontend không làm mất Menu:** Toàn bộ hằng số `ROUTES` trong `frontend/src/constants/routes.js` và toàn bộ Menu Sidebar trong `KhRoutes.jsx`, `KdlRoutes.jsx`, `AdminRoutes.jsx` **đã được khai báo sẵn 100%**. Các route thuộc Gói `2A`–`2D` và `3A` đã được thay bằng trang thật; các route từ `3B` trở đi vẫn trỏ vào `<MilestonePlaceholderPage />`. Model chỉ việc thêm `const NewPage = lazy(() => import(...))` và thay đúng `<MilestonePlaceholderPage ... />` của route thuộc Gói mình đang làm bằng `<NewPage />`! **CẤM** xóa các route/menu khác.
5. **Bắt buộc chạy Rào chắn Tự động trước khi bàn giao:** Mọi Model trước khi báo xong phải chạy:
   - `npm test --prefix "Cụm Điểm Tham Quan/backend"` (trong đó `architectureGuard.test.js` sẽ tự động kiểm tra trần số dòng, ranh giới kiến trúc 1 chiều, chống bịa tên bảng/cột SQL và chống rò rỉ cột mật khẩu/secret!).
   - `npm run build --prefix "Cụm Điểm Tham Quan/frontend"` (đảm bảo `0` lỗi import/JSX).

---

## 3. Danh mục Hạ tầng & Helper Đã Có Sẵn (Chặng 1 + Chặng 2 + 3A, CẤM VIẾT LẠI — CHỈ IMPORT DÙNG)

### 3.1. Backend (`Cụm Điểm Tham Quan/backend/src/`)

| File có sẵn | Chữ ký export chính xác | Công dụng & Lưu ý bắt buộc |
|---|---|---|
| `config/db.js` | `{ pool, query, connect, end }` | Singleton `pg.Pool`; đã ép kiểu `DATE` (OID `1082`) giữ nguyên chuỗi `'YYYY-MM-DD'`. |
| `shared/utils/tx.js` | `{ withTransaction }` | `await withTransaction(async (client) => { ... })` — tự `BEGIN / COMMIT / ROLLBACK / release`. |
| `shared/utils/codeGenerator.js` | `{ nextCode, ALLOWED_CODE_TARGETS }` | `await nextCode(prefix, table, column, pad = 6, client = db)` — đã khóa `pg_advisory_xact_lock` và whitelist đủ 44 cặp `bảng.cột`. |
| `shared/utils/money.js` | `{ toCents, fromCents, multiplyPercent, maxZero }` | Tính tiền trên `BigInt` đơn vị xu (`toCents('150000.00') -> 15000000n`, `fromCents(...) -> '150000.00'`). **CẤM** dùng phép nhân/chia `Number` float cho tiền! |
| `shared/utils/paging.js` | `{ parsePageParams, buildMeta }` | `const { page, pageSize, limit, offset } = parsePageParams(req.query);` + `buildMeta(page, pageSize, total)`. |
| `shared/utils/slugToken.js` | `{ slugifyVi, encodeEntitySlug, decodeEntitySlug }` | `encodeEntitySlug(ten, ma)` tạo slug `ten-khong-dau~<aes256gcm_token>` không lộ `*_ma`; `decodeEntitySlug(slug)` giải mã ra `*_ma` (sai ném `404 NOT_FOUND`). |
| `shared/utils/rateLimiter.js` | `{ assertNotLocked, recordFailure, resetFailures }` | Khóa 15 phút (`429 RATE_LIMITED`) sau 5 lần sai liên tiếp. |
| `shared/services/ownershipGuard.js` | `{ assertDichVuOwnedByKdl, assertDtqOwnedByKdl }` | Kiểm tra `dvkdl_ma` / `dtq_ma` thuộc đúng `req.auth.kdl_ma` (JOIN qua bảng danh mục cha); sai ném `403 FORBIDDEN`. Có thể bổ sung thêm hàm kiểm tra `kdv_ma`, `kgpvkdl_ma` vào đây. |
| `shared/services/notificationService.js` | `{ notifyKdl, notifyKh, notifySan }` | Ghi `thongbao_*` + đính kèm mảng `files` và `images` ngay trong transaction (`client = db`). |
| `shared/services/reviewSubmitService.js` | `{ submit }` | `await submit('dich-vu' \| 'diem-tham-quan', kdlMa, product)` — 5 chốt gửi duyệt: trạng thái hiện tại (`CHUA_GUI_DUYET`/`DA_TU_CHOI`, ngược lại `409`), SePay mặc định có webhook secret (`422`), chính sách phí hủy (`422`), ngành lá có `phichieckhausan` (`422`), đủ ảnh + khung giờ bật + giá (`422`); sau đó ghi `CHUA_DUYET` + `notifySan`. |
| `shared/utils/dateRange.js` | `{ todayVn, shiftDate, buildDateRange }` | `buildDateRange(tuNgay, denNgay, maxDays = 90)` trả danh sách ngày `YYYY-MM-DD` theo giờ VN cho bảng tồn vé ngày; `todayVn()` lấy ngày hiện tại `Asia/Ho_Chi_Minh` (không dùng `toISOString()`). |
| `shared/http/respond.js` | `{ ok, okPage, created, noContent }` | Chuẩn hóa JSON trả về `{ data }` hoặc `{ data, meta }`. |
| `shared/errors/AppError.js` & `codes.js` | `{ AppError }`, `{ ERROR_CODES }` | `throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Thông điệp', errors)`. |
| `middlewares/auth.js` | `{ verifyToken, optionalVerifyToken, requireRole }` | `req.auth` chứa `{ role: 'KH', kh_ma }` hoặc `{ role: 'KDL', kdl_ma }` hoặc `{ role: 'SAN', stmdtdl_ma }`. Trang công khai có chế độ `Preview` bắt buộc gắn `optionalVerifyToken`! |
| `middlewares/validate.js` | `{ validate }` | `validate(fn)` gán lại `req.body = fn(req.body || {})`. |
| `middlewares/upload.js` | `{ createImageUploader, createKdlMediaUploader }` | Lưu file tên UUID vào `uploads/<subDir>`, tự gắn `file._publicUrl` và `req._uploadedFiles` để `errorHandler` tự xóa file rác nếu request lỗi. (Gói `6A` có thể mở rộng thêm `createAttachmentUploader` cho file PDF/DOCX thông báo). |
| `validators/common/rules.js` | `{ throwIfErrors, reqStr, optStr, validatePhoneVN, validateEmail, validatePassword, validateGps, validateDateISO, normalizeAccountHolder, validateAccountNumber, parseOptionalBoolean }` | Bộ hàm validate thuần dùng chung toàn hệ thống. |
| `models/common/publicExploreModel.js` · `publicKdlExploreModel.js` · `publicDtqExploreModel.js` · `publicExploreShared.js` | Các hàm `listKdl/countKdl/findKdl/mapPins/listKhudichvu/listDanhMucDv/listDanhMucDtq/listKhungGio`, `listDichVu/countDichVu`, `listDiemThamQuan/countDiemThamQuan/listNganhWithDescendants` | Truy vấn Khám phá công khai: KDL nổi bật + ghim `dc_gps`, danh sách DV/DTQ **chỉ lấy lịch sử duyệt mới nhất `DA_DUYET`**, giá thấp nhất hiện hành (`DISTINCT ON` + `gdvkdl_thoidiem`/`gtq_thoidiem`), tồn ngày `*_tonngay`. |
| `services/common/publicExploreService.js` · `controllers/common/publicExploreController.js` · `routes/common/publicExploreRoutes.js` | `{ getHome, listKhuDuLich, listDichVu, listDiemThamQuan, getKdlSanPham }` & 5 handler | API `/api/public/kham-pha/*`: trang chủ, danh sách toàn sàn, `:slug/san-pham`; chuẩn hóa `*_slug` (`encodeEntitySlug`) và giải mã `kdl_slug`; `getKdlSanPham` nhận `kdv_ma`, `dmdvkdl_ma`/`dmdtq_ma`, `kgpvkdl_ma`, `ndv_ma`, `ldvkql_ma`/`ldtq_ma`, `gia_tu`/`gia_den`, `ngay`, `q`; validate `ngay`/`gia_tu`/`gia_den` → `422`. |

### 3.2. Frontend (`Cụm Điểm Tham Quan/frontend/src/`)

| File có sẵn | Export chính xác | Lưu ý bắt buộc |
|---|---|---|
| `config/axiosClient.js` | `default axiosClient` | Đã tự động chọn đúng Bearer token (`cdm_auth_kh`, `cdm_auth_kdl`, `cdm_auth_san`) dựa theo URL API (`/kh/*`, `/kdl/*`, `/san/*` hoặc trang hiện tại khi gọi `/public/*` để hỗ trợ chế độ Preview!). **CẤM sửa hỏng cơ chế 3 khóa phiên này.** |
| `config/http.js` | `{ unwrap, unwrapPage, toApiError }` | Mọi FE service dùng `unwrap(await axiosClient.get(...))` hoặc `unwrapPage(...)`. |
| `constants/routes.js` | `{ ROUTES }` | Đã định nghĩa sẵn toàn bộ đường dẫn `ROUTES.*` của cả 3 vai trò. |
| `utils/formatters.js` | `{ resolveMediaUrl, formatCurrencyVND, formatDateTimeVN, formatDateVN, buildVietQrUrl }` | `resolveMediaUrl(url)` chuẩn hóa link ảnh/video upload (tương đối → URL backend); định dạng tiền VNĐ, ngày giờ `Asia/Ho_Chi_Minh`, và sinh ảnh QR VietQR (`img.vietqr.io`). |
| `contexts/AuthContext.jsx` & `ToastContext.jsx` | `{ useAuth }`, `{ useToast }` | `const toast = useToast(); toast.success('...'); toast.error('...');`. |
| `components/common/EntityNewTabLink.jsx` | `{ EntityNewTabLink }` | `<EntityNewTabLink type="kdl" \| "dich-vu" \| "diem-tham-quan" slug={...} label={...} />` — **bắt buộc dùng ở mọi vị trí hiển thị tên KDL, tên Dịch vụ hoặc tên Điểm tham quan trên toàn hệ thống** để bấm mở tab mới! |
| `components/common/GpsMapPicker.jsx` | `{ GpsMapPicker }` | Bản đồ tương tác **Leaflet / OpenStreetMap** nhận `value="lat,lng"`, `onChange`, `readOnly`. |
| `components/common/CenterModal.jsx` & `ConfirmDialog.jsx` | `{ CenterModal }`, `{ ConfirmDialog }` | Hộp thoại giữa màn hình & hộp thoại xác nhận xóa/thao tác quan trọng. |
| `components/common/PageSkeleton.jsx` & `EmptyState.jsx` | `{ PageSkeleton }`, `{ EmptyState }` | Hiển thị trạng thái đang tải & danh sách rỗng đồng bộ. |
| `components/common/SePayWebhookCard.jsx` | `{ SePayWebhookCard }` | Thẻ cấu hình SePay (`Copy Link` + `WRITE_ONLY` secret). |
| `components/common/CrudTable.jsx` · `CrudSection.jsx` · `CrudFormModal.jsx` | `{ CrudTable }`, `{ CrudSection }`, `{ CrudFormModal }` | Bộ khung CRUD dùng chung cho mọi trang danh mục/cấu hình (bảng + nhóm cột + modal form prop-driven, **không import service**). |
| `components/common/CheckboxMultiSelect.jsx` | `{ CheckboxMultiSelect }` | Chọn nhiều `kdv_ma`/`kgpvkdl_ma`… dạng checkbox, nhận `optionValue`/`optionLabel`. |
| `components/common/BankAccountFieldsCard.jsx` · `BankAccountListCard.jsx` | `{ BankAccountFieldsCard }`, `{ BankAccountListCard }` | Form + danh sách tài khoản nhận tiền (`thongtinnhantien_*`), đã xử lý `WRITE_ONLY` webhook secret. |
| `components/common/MediaGalleryViewer.jsx` | `{ MediaGalleryViewer }` | Gallery ảnh + video kèm lightbox, tự `resolveMediaUrl`/`formatCurrencyVND` — dùng cho mọi trang chi tiết công khai. |
| `components/common/ProductDetailView.jsx` | `{ ProductDetailView }` | Khối chi tiết DV/DTQ dùng chung `kind="dich-vu" \| "diem-tham-quan"` (media, mô tả, khung giờ, bảng giá, lượt xem/thích/mua). |
| `components/common/PreviewModeBanner.jsx` | `{ PreviewModeBanner }` | Banner vàng “Chế độ xem trước nội bộ” + ghi chú lý do/trạng thái duyệt khi KDL chính chủ hoặc Sàn xem DV/DTQ chưa `DA_DUYET`. |
| `components/common/ModerationBoard.jsx` | `{ ModerationBoard }` | Bảng kiểm duyệt dùng chung cho Sàn (`items`, `columns`, `onDecide`, `reload`); tự render modal quyết định + validate lý do ≥ 5 ký tự, **không import service** (page truyền hook vào). |
| `components/kh/KdlCard.jsx` · `ProductCard.jsx` | `{ KdlCard }`, `{ ProductCard }` | Thẻ Khu du lịch & Dịch vụ/Điểm tham quan (`kind="dich-vu" \| "diem-tham-quan"`): ảnh bìa, giá thấp nhất, tên bọc `EntityNewTabLink`, **không import service**. |
| `components/kh/ExploreFilterBar.jsx` · `ExploreFilterFields.jsx` | `{ ExploreFilterBar }`, `{ ExploreFilterFields }` | Thanh lọc Khám phá: inline trên desktop, **ngăn kéo trượt mobile** (mọi ô/nút cao ≥ 44px), nhận `kind`, `filters`, `onChange`, `onReset`, `options`, `wardOptions`. |
| `components/kh/ExplorePagination.jsx` · `KdlClusterMapView.jsx` | `{ ExplorePagination }`, `{ KdlClusterMapView }` | Phân trang (nút chạm ≥ 44px) & bản đồ **Leaflet** nhiều Marker KDL từ `dc_gps` (dùng ở Trang chủ và danh sách `/khu-du-lich`), Popup render `<EntityNewTabLink />`. |
| `hooks/usePublicHome.js` · `usePublicExplore.js` · `useKdlExplore.js` | `{ usePublicHome, useExploreOptions, useXaOptions }`, `{ usePublicExplore }`, `{ useKdlExplore }` | Nạp Trang chủ + danh mục bộ lọc + Xã theo Tỉnh; danh sách khám phá theo `kind`; khám phá theo KDL (lọc `q`, khu dịch vụ, danh mục DV/DTQ, ngành, loại DV/DTQ, khung giờ, khoảng giá, ngày). Có `seqRef` chống race-condition khi đổi bộ lọc/trang nhanh. |

---

## 4. Sổ tay 22 "Bẫy Tên Bảng, Tên Cột & Khóa Ngoại Bất Đối Xứng" (BẮT BUỘC TRA CỨU)

> Đây là các điểm bất đối xứng thực tế trong `001_init_schema.sql` (đã đồng bộ 100% với CDM). **Tuyệt đối không đoán tên cột theo quán tính đối xứng!**

| # | Nghiệp vụ | Tên dễ đoán SAI *(BỊ CẤM)* | Tên THẬT trong PostgreSQL *(BẮT BUỘC DÙNG)* | Ghi chú quan trọng |
|---|---|---|---|---|
| 1 | Khóa chính Loại dịch vụ KDL | `ldvkdl_ma`, `ldvkdl_ten`... | **`ldvkql_ma`**, `ldvkql_ten`, `ldvkql_mota`, `ldvkql_icon`, **`ldvkql_danhgia`** | Bảng tên là `loaidichvukdl`, nhưng tiền tố cột là **`ldvkql_`** (chữ `q`)! Cột FK trong `dichvu_kdl` cũng là **`ldvkql_ma`**. |
| 2 | Cột thứ tự Video Dịch vụ | `vdvkdl_thutu` | **`vdvkdl_thuthu`** | Bảng `videodvkdl` dùng **`vdvkdl_thuthu`** (`thuthu`), trong khi `videodtq` dùng **`vdtq_thutu`** và `videogioithieukdl` dùng **`vgtkdl_thutu`**. |
| 3 | Cột thứ tự Ảnh Điểm tham quan | `hadtq_thutu` | **`hadtq_sothutu`** | Bảng `hinhanhdtq` dùng **`hadtq_sothutu`**, trong khi `hinhanhdvkdl` dùng **`hadvkdl_thutu`** và `hinhanhgioithieukdl` dùng **`hsgtkdl_thutu`**. |
| 4 | Bảng & cột Giá Điểm tham quan | `gia_dtq`, `gdtq_gia` | Bảng **`giathamquan`**, cột **`gtq_thoidiem`**, **`gtq_gia`** | Dịch vụ là bảng `gia_dvkdl` (`gdvkdl_thoidiem`, `gdvkdl_gia`); Điểm tham quan là bảng **`giathamquan`** (`gtq_thoidiem`, `gtq_gia`). |
| 5 | Cột Số vé tối đa của Tồn ngày | `dtqton_sovetoidatrongngay` | **`dtqton_sovetoida`** (ở `dtq_tonngay`) vs **`dvkdlton_sovetoidatrongngay`** (ở `dvkdl_tonngay`) | Hai bảng tồn ngày có độ dài tên cột giới hạn vé khác nhau! Ngoài ra `dichvu_kdl` có `dvkdl_sovetoidatrongngay` và `diem_tham_quan` có `dtq_sovetoidatrongngay`. |
| 6 | Thứ tự PK bảng Tồn ngày & Giá | Cùng thứ tự | `dvkdl_tonngay` / `gia_dvkdl`: **`(dtv_ma, dvkdl_ma, kgpvkdl_ma, ...)`** · `dtq_tonngay` / `giathamquan`: **`(dtq_ma, dtv_ma, kgpvkdl_ma, ...)`** | Chú ý thứ tự khóa khi `ORDER BY` trước `SELECT ... FOR UPDATE` chống deadlock! |
| 7 | Bảng & cột Lịch sử Duyệt DV vs DTQ | `chitiet_tt_duyet_dtq` | DV: **`chitiet_tt_duyet_dvkdl`** (`ct_tt_duyet_dvkdl_thoidiem`, `ct_tt_duyet_dvkdl_noidung`) · DTQ: **`chitiet_ttd_dtq`** (`ctd_dtq_thoidiem`, `ctd_dtq_noidung`) | Tên bảng và tiền tố cột của lịch sử duyệt DV và DTQ viết tắt khác hẳn nhau. |
| 8 | Mã trạng thái Chờ Admin duyệt | `CHO_DUYET` | **`CHUA_DUYET`** | 5 mã cố định của `trangthaiduyet` là: `CHUA_GUI_DUYET`, **`CHUA_DUYET`**, `DA_DUYET`, `DA_TU_CHOI`, `DINH_CHI` (không có mã `CHO_DUYET`!). |
| 9 | Liên kết Khu dịch vụ (`khudichvu`) | `dichvu_kdl.kdv_ma` hoặc `khudichvu.kdv_gps` | `dichvu_kdl` nối `khudichvu` qua bảng n-n **`kdv_dichvu (dvkdl_ma, kdv_ma)`** (`>= 1` khu); còn `diem_tham_quan` có cột FK trực tiếp **`diem_tham_quan.kdv_ma`** (`1` khu) | Lưu ý bảng `khudichvu` **chỉ có 4 cột** `(kdv_ma, kdv_ten, kdv_mota, kdl_ma)` — **không có cột GPS** (tọa độ GPS nằm ở `dia_chi.dc_gps` của KDL và `tinh.th_gps`, `xa.xa_gps`). |
| 10 | Sở hữu `kdl_ma` trên DV & DTQ | `dichvu_kdl.kdl_ma`, `diem_tham_quan.kdl_ma` | **Không có cột `kdl_ma` trực tiếp!** Phải `JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma` (hoặc `JOIN danhmucdiemthamquan`) để lấy **`dm.kdl_ma`** | Dùng sẵn `assertDichVuOwnedByKdl` / `assertDtqOwnedByKdl` trong `ownershipGuard.js`. |
| 11 | Bảng & cột Đánh giá Dịch vụ | `danhgiadichvu` | Bảng **`danhgiakdl`**, cột **`dgdvkdl_thoidiem`**, **`dgdvkdl_sao`**, `dgdvkdl_noidung`, `dgdvkdl_hinhanh`, `dgdvkdl_video`, `dgdvkdl_thoidiemphanhoi`, `dgdvkdl_noidungphanhoi`, `dvkdl_ma`, `hd_kdl_ma` | Tên bảng là `danhgiakdl` nhưng thực chất là bảng **Đánh giá Dịch vụ KDL** (`PK = [dvkdl_ma, hd_kdl_ma]`). |
| 12 | Cột Đánh giá Phục vụ KDL | `dgpvkdl_sao` | Bảng `danhgiaphucvukdl`, tiền tố cột là **`dgpgkdl_*`** (**`dgpgkdl_sao`**, `dgpgkdl_thoidiem`, `dgpgkdl_noidung`...) | Chữ viết tắt là **`dgpgkdl_`** (`pg`, không phải `pv`)! |
| 13 | Cột Mã giảm giá Sàn vs KDL | Cùng tên cột thời gian & `%` | Sàn (`magiamgiasan`): **`mgg_san_thoidiembatdau`**, **`mgg_san_thoidiemketthuc`**, **`mgg_san_phantramgiam`**, `mgg_san_giatridontoithieu` · KDL (`magiamgiakhudulich`): **`mgg_kdl_thoigianbatdau`**, **`mgg_kdl_thoigianketthuc`**, **`mgg_kdl_phantram`**, `mgg_kdl_tongthoigian`, `mgg_kdl_sotiengiamtoidamoilan` | Sàn dùng `thoidiem...` + `phantramgiam` + `giatridontoithieu`; KDL dùng `thoigian...` + `phantram` + `sotiengiamtoidamoilan` + `tongthoigian` (số nguyên giờ). |
| 14 | Cột thời điểm Kho lưu Voucher | `kmggs_thoidiem` | `kho_mggs_kh`: **`kmggkh_thoidiem`** · `kho_mggkdl_kh`: **`kmggkdl_thoidiem`** | Kiểm tra kỹ tiền tố `kmggkh_` vs `kmggkdl_`. |
| 15 | Cột thời điểm Thích vs Theo dõi | `thich_dvkdl_thoidiem` | `thich_dvkdl` & `thich_dtq`: cột **`thoi_diem`** · `kh_theodoi_kdl`: cột **`kh_theodoi_kdl_thoidiem`** | Hai bảng `thich_*` dùng tên cột ngắn gọn `thoi_diem`. |
| 16 | Tên chủ TK Ngân hàng 3 vai trò | `ttnt_stmdtdl_tenchutaikhoan` | Sàn: **`ttnt_stmdtdl_tentaikhoan`** · KDL: **`ttnt_kdl_tenchutaikhoan`** · KH: **`ttnt_kh_tenchutaikhoan`** | Bảng của Sàn không có chữ `chu` ở giữa! |
| 17 | Mật khẩu 3 vai trò | `kdl_matkhau` | KH: **`kh_matkhau`** · KDL: **`kdl_hashpass`** · Sàn: **`stmdtdl_hashpass`** | Cấm bao giờ trả 3 cột này ra JSON API. |
| 18 | Chi tiết lịch trình DTQ vs DV | Cùng thứ tự 5 cột PK | `chitietlichtrinh_dtq` PK: **`(dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien)`** · `chitietlichtrinh_dvkdl` PK: **`(dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien)`** | Bảng `ve_dtq_kdl` và `ve_dv_kdl` tham chiếu FK ghép đúng đủ 5 cột này! |
| 19 | Tên cột Chiết khấu trên Hóa đơn | `..._chietkhau...` | **`hd_kdl_tongtienchieckhaudv`**, **`hd_kdl_tongtienchieckhaudtq`**, **`hdtkdl_tongtienchieckhaudv`**, **`hdtkdl_tongtienchieckhaudtq`**, **`ctlt_*_tongtienchieckhau`**, bảng **`phichieckhausan`** | Toàn bộ schema viết là **`chieckhau`** (`c` ở cuối âm `chiec`), tuyệt đối không gõ `chietkhau` (`t`)! |
| 20 | Hóa đơn tổng vs Hóa đơn theo KDL | `hd_kdl_tienkdlthucnhan` | Chỉ bảng con **`hoadonkdltheokdl`** mới có **`hdtkdl_madoisoat`**, **`hdtkdl_tienkdlthucnhan`**, **`mgg_kdl_ma`**, **`pttps_ma`**, **`pttg_ma`** | Bảng cha `hoadonkhudulich` giữ `lt_ma` (`UNIQUE`), `kh_ma`, `mgg_san_ma`, `pttt_ma = 'THANH_TOAN_QR'`. |
| 21 | Hoàn tiền KH (`hoantien_kdl`) | Chỉ có 1 cột trạng thái | Có **2 cột trạng thái đi cặp**: **`ht_kdl_trangthai`** (`'CHO_CHUYEN_TIEN' \| 'CHO_KHACH_XAC_NHAN' \| 'KHIEU_NAI_CHUA_NHAN' \| 'DA_HOAN_TIEN'`) và **`ht_kdl_trangthaihoantien`** (`BOOLEAN`) | Quy ước bất biến: `ht_kdl_trangthaihoantien = TRUE` **khi và chỉ khi** `ht_kdl_trangthai = 'DA_HOAN_TIEN'` (các trạng thái khác là `FALSE`). |
| 22 | 5 Bảng dữ liệu tĩnh (`STATIC_SEED`) | Tạo màn hình/API CRUD trên Admin | **`tinh`, `xa`, `trangthaiduyet`, `trangthaidon`, `phuongthucthanhtoan`** | **CẤM TUYỆT ĐỐI** tạo API hay giao diện thêm/sửa/xóa cho 5 bảng này! |

---

## 5. Khuôn mẫu Prompt Giao việc Chuẩn (Copy-Paste cho mọi Model)

### 5.1. Mẫu giao 1 Gói cho bất kỳ Model nào (Tuần tự hoặc Song song)
> Copy đoạn dưới đây, thay `[MÃ_GÓI]` (ví dụ `2A`) và `[TÊN_FILE_PLAYBOOK]` (ví dụ `chang_2.md`):

```text
Hãy đóng vai Senior Full-Stack Engineer của dự án "Sàn TMĐT Du lịch — Cụm Điểm Tham Quan".
Trước khi viết bất kỳ dòng code nào, BẮT BUỘC đọc kỹ theo thứ tự:
1. Cụm Điểm Tham Quan/Tài Liệu/AGENTS.md
2. Cụm Điểm Tham Quan/Tài Liệu/docs/09_handover_state_and_traps.md
3. Phần đặc tả của Gói [MÃ_GÓI] trong Cụm Điểm Tham Quan/Tài Liệu/docs/playbooks/[TÊN_FILE_PLAYBOOK]

Yêu cầu thực thi:
- Chỉ triển khai đúng phạm vi E2E (Backend + Frontend + Unit/Integration Test) của Gói [MÃ_GÓI], không làm lấn sang gói khác và không sửa hỏng các module dùng chung đã có.
- Tuân thủ tuyệt đối tên bảng/cột trong 001_init_schema.sql (chú ý bảng 22 bẫy SQL ở docs/09 §4), ẩn mọi khóa *_ma trên UI (trừ ngoại lệ mã vé & mã SePay), bọc <EntityNewTabLink /> ở mọi nơi hiển thị tên KDL / Dịch vụ / Điểm tham quan, và giữ mọi file nằm dưới trần số dòng của docs/08 §1.
- CẤM tự ý chạy DDL lên PostgreSQL, CẤM sửa file .env, CẤM chạy git add / git commit / git push.
- Viết bài test riêng tại backend/tests/slice_[MÃ_GÓI].test.js.
- Sau khi code xong, BẮT BUỘC chạy thật 2 lệnh kiểm chứng:
  1) npm test --prefix "Cụm Điểm Tham Quan/backend"
  2) npm run build --prefix "Cụm Điểm Tham Quan/frontend"
  Nếu có bất kỳ lỗi nào (kể cả lỗi trần số dòng hoặc lỗi rào chắn kiến trúc trong architectureGuard.test.js), phải sửa sạch đến khi PASS 100%, sau đó cập nhật trạng thái Gói [MÃ_GÓI] thành [DONE] trong docs/09_handover_state_and_traps.md rồi mới báo cáo kết quả.
```

### 5.2. Mẫu giao cho một Model khác làm Reviewer / Kiểm toán Chéo
```text
Hãy đóng vai Kiến trúc sư Kiểm toán (Code Auditor) cho dự án "Sàn TMĐT Du lịch — Cụm Điểm Tham Quan".
Đọc AGENTS.md, docs/09_handover_state_and_traps.md và đặc tả Gói [MÃ_GÓI] trong docs/playbooks/[TÊN_FILE_PLAYBOOK].
Kiểm tra toàn bộ code vừa được viết cho Gói [MÃ_GÓI], chạy thật `npm test` ở backend và `npm run build` ở frontend, đối chiếu từng điều kiện biên, phân quyền JWT, chống lộ *_ma, liên kết mở tab mới <EntityNewTabLink /> và báo cáo mọi sai lệch (nếu có) kèm bản vá triệt để.
```
