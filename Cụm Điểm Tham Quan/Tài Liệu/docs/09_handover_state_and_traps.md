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
| **Chặng 3** | **`3B`** | Tương tác Khách hàng: Yêu thích DV/DTQ & Theo dõi KDL | `kh` | `2D` | `KH-06..07` | **`[DONE]`** |
| **Chặng 3** | **`3C`** | Quản lý Mã giảm giá KDL, Mã giảm giá Sàn & Kho săn lưu Voucher Khách hàng | `kdl`, `san`, `kh` | `1` (hoặc `2D`) | `KDL-12`, `SAN-08`, `KH-08` | **`[DONE]`** |
| **Chặng 4** | **`4A`** | Giỏ Lịch trình đa KDL (Tối đa 10 LT mở, chi tiết DV/DTQ theo ca & Clone LT) | `kh` | `2D` | `KH-09..10`, `KH-12` | `[DONE]` |
| **Chặng 4** | **`4B`** | Engine Đặt đơn Đa KDL chống Oversell/Deadlock, Áp Voucher kép & Hóa đơn `0đ` | `kh` | `3C`, `4A` | `KH-11`, `KH-13` | `[DONE]` |
| **Chặng 4** | **`4C`** | Thanh toán nhiều Thẻ VietQR Realtime, Webhook SePay tiền vào & Giám sát Sàn | `common`, `kh`, `san` | `4B` | `KH-11`, `SAN-09` | `[DONE]` |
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
- **Hiện trạng:** Chặng 2 (`2A`, `2B`, `2C`, `2D`), Gói `3A`, `3B`, `3C`, `4A`, `4B` và `4C` đã `[DONE]` — backend `129/129` test PASS (gồm `slice_4A.test.js` 15 test, `slice_4B.test.js` 14 test và `slice_4C.test.js` 11 test), frontend `vite build` PASS. Gói kế tiếp nên làm là **`4D`**.
- **Đợt song song 2 (ngay sau `2D`/`3A`):** Model 1 làm **`3B`** · Model 2 làm **`3C`** (hoặc **`4A`**) — đã xong cả `3B`, `3C` và `4A`.
- **Đợt song song 3 (ngay sau `4D`):** Model 1 làm **`5A -> 5B`** · Model 2 làm **`5C`** · Model 3 làm **`6A`**.

### 2.2. Năm nguyên tắc cô lập File khi nhiều Model cùng làm việc
1. **Mỗi Gói có file Test riêng biệt:** Đặt tên `backend/tests/slice_<MãGói>.test.js` (ví dụ `slice_2A.test.js`, `slice_2B.test.js`). Trình chạy `node --test` tự động quét mọi `tests/*.test.js`. **CẤM** sửa `chang1.test.js` hoặc `architectureGuard.test.js`.
2. **Không đụng file của Actor khác:** Gói của `san` chỉ tạo file trong `{models,services,controllers,validators,routes}/san/` và `frontend/src/{services,components}/san/`, `pages/admin/`. Gói của `kdl` chỉ tạo trong `*/kdl/`.
3. **Cách nối Route Backend không gây xung đột:** `backend/src/routes/index.js` đã mount sẵn `/api/public/*`, `/api/kh`, `/api/kdl`, `/api/san`. Khi thêm module mới, tạo file route riêng (≤ 40 dòng, vd `backend/src/routes/san/sanCatalogRoutes.js`) rồi chỉ nối 1 dòng `sanProtectedRoutes.use('/...', ...)` vào cuối `sanRoutes.js` (hoặc `khuDuLichRoutes.js` / `khachHangRoutes.js` / `routes/index.js` nếu là `/api/public/...`).
4. **Cách nối Route Frontend không làm mất Menu:** Toàn bộ hằng số `ROUTES` trong `frontend/src/constants/routes.js` và toàn bộ Menu Sidebar trong `KhRoutes.jsx`, `KdlRoutes.jsx`, `AdminRoutes.jsx` **đã được khai báo sẵn 100%**. Các route thuộc Gói `2A`–`2D`, `3A`, `3B`, `3C`, `4A`, `4B` (`/tai-khoan/don-hang`) và `4C` (`/admin/hoa-don`) đã được thay bằng trang thật; các route từ `4D` trở đi vẫn trỏ vào `<MilestonePlaceholderPage />`. Model chỉ việc thêm `const NewPage = lazy(() => import(...))` và thay đúng `<MilestonePlaceholderPage ... />` của route thuộc Gói mình đang làm bằng `<NewPage />`! **CẤM** xóa các route/menu khác.
5. **Bắt buộc chạy Rào chắn Tự động trước khi bàn giao:** Mọi Model trước khi báo xong phải chạy:
   - `npm test --prefix "Cụm Điểm Tham Quan/backend"` (trong đó `architectureGuard.test.js` sẽ tự động kiểm tra trần số dòng, ranh giới kiến trúc 1 chiều, chống bịa tên bảng/cột SQL và chống rò rỉ cột mật khẩu/secret!).
   - `npm run build --prefix "Cụm Điểm Tham Quan/frontend"` (đảm bảo `0` lỗi import/JSX).

---

## 3. Danh mục Hạ tầng & Helper Đã Có Sẵn (Chặng 1 + Chặng 2 + 3A + 3B, CẤM VIẾT LẠI — CHỈ IMPORT DÙNG)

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
| `models/kh/khSocialModel.js` · `services/kh/khSocialService.js` · `controllers/kh/khSocialController.js` · `routes/kh/khSocialRoutes.js` | Model: `findDichVu/findDiemThamQuan/findKhuDuLich`, `toggle*`, `sync*`, `listLikedDichVu/listLikedDiemThamQuan/listFollowedKhuDuLich` · Service: `{ getInteractions, getStatus, setInteraction }` · Route mount tại `/api/kh/tuong-tac` | Gói `3B` (KH-06/KH-07): `POST|DELETE /api/kh/tuong-tac/:type/:slug` (type `dich-vu` \| `diem-tham-quan` \| `khu-du-lich`, alias `kdl`), `GET /api/kh/tuong-tac` (3 nhóm) và `GET /api/kh/tuong-tac/trang-thai?type=&slug=`. Chỉ DV/DTQ có lịch sử duyệt mới nhất `DA_DUYET` mới được thích/trả trong danh sách; `kh_ma` chỉ lấy từ `req.auth`. Mỗi lần thêm/bỏ chạy trong `withTransaction` và **đếm lại bằng `UPDATE ... SET = (SELECT COUNT(*)::int ...)`** trên `dichvu_kdl.dvkdl_luotthich`, `diem_tham_quan.dtq_luotthich`, `khudulich.kdl_theodoi`. |
| `validators/common/voucherValidator.js` | `{ validateKdlVoucher, validateSanVoucher }` | Gói `3C`: chuẩn hóa `datetime-local` → `+07:00` → ISO UTC (`reqDateTime`), bắt `0 < % <= 100`, số lượng `INT >= 0`, `ketthuc > batdau`; `mgg_san_mota` **bắt buộc** (cột `TEXT NOT NULL`), `mgg_kdl_mota` cho phép rỗng. **Không** tính `mgg_kdl_tongthoigian` ở validator. |
| `models/kdl/kdlVoucherModel.js` · `models/san/sanVoucherModel.js` · `models/kh/khVoucherWalletModel.js` | `{ listByKdl, findOwned, insert, update, remove, followerKh, saverKh, deleteSavers }` · `{ listBySan, findOwned, insert, update, remove, allKh, saverKh, deleteSavers }` · `{ listActiveSan/Kdl, findActiveSan/Kdl, savedSanIds/KdlIds, listSavedSan/Kdl, saveSan/Kdl, unsaveSan/Kdl, listInvalidSan/Kdl, deleteInvalidSan/Kdl }` | Gói `3C`: CRUD mã KDL/Sàn + trang công khai + kho voucher KH. `insert/update` của KDL/Sàn nhận `client = db` để chạy trong `withTransaction`; **`client` là tham số thứ 2 của `db.query(sql, params)` — không có tham số thứ 3** (đã từng gây `TypeError: callback is not a function`). Lượt lưu đếm bằng `COUNT(*)` trên `kho_mggs_kh`/`kho_mggkdl_kh`. |
| `services/kdl/kdlVoucherService.js` · `services/san/sanVoucherService.js` · `services/kh/khVoucherWalletService.js` → 3 controller → `routes/kdl/kdlVoucherRoutes.js`, `routes/san/sanVoucherRoutes.js`, `routes/kh/khVoucherRoutes.js`, `routes/common/publicVoucherRoutes.js` | Service KDL/Sàn `{ listVouchers, createVoucher, updateVoucher, deleteVoucher }` · Service KH `{ listPublic, listWallet, save, unsave }` · Controller KDL/Sàn `{ list, create, update, remove }` · Controller KH `{ listPublic, listWallet, save, unsave }` | Gói `3C` (KDL-12, SAN-08, KH-08): `GET /api/public/ma-giam-gia` (+`optionalVerifyToken` để đánh dấu `da_luu`), `GET|POST|DELETE /api/kh/kho-ma`, `GET|POST|PUT|DELETE /api/kdl/ma-giam-gia`, `GET|POST|PUT|DELETE /api/san/ma-giam-gia`. Voucher truyền qua API bằng `voucher_token = encodeEntitySlug(ten, mgg_*_ma)` + `loai` (`san` \| `kdl`), **response không chứa `mgg_*_ma`/`kdl_ma`/`stmdtdl_ma`**. Service tự tính `mgg_kdl_tongthoigian = max(1, round((ketthuc - batdau)/3600000))`; tự gửi thông báo: KDL bật mã mới → follower, tắt mã → người đã lưu, Sàn tạo mã có cờ `thong_bao_toan_san` → toàn bộ KH, mở kho → dọn mã hết hiệu lực + báo KH. |

| `services/kh/orderPricingHelper.js` · `services/kh/ticketIssueHelper.js` | `{ computeOrder, groupByKdl }` · `{ issueTicketsForSubOrder }` | Gói `4B`: `computeOrder(items, { sanPercent, kdlVouchers })` là **hàm thuần BigInt** (nhận `thanhtienCents`/`chieckhauCents`), trả `{ suborders, totals, gTotal }`; `giam_kdl_i = MIN(G_i, %G_i, giảm tối đa)`, giảm Sàn phân bổ tuần tự và KDL cuối nhận phần dư để không lệch 1 xu. `issueTicketsForSubOrder(hdMa, kdlMa, client)` sinh vé `ve_dv_kdl`/`ve_dtq_kdl` theo `ctlt_*_soluong` — **dùng lại ở `4C` khi SePay Webhook xác nhận tiền vào**. |
| `models/kh/checkoutLockModel.js` · `models/kh/checkoutVoucherModel.js` · `models/kh/hoaDonKhModel.js` · `models/kh/khOrderReadModel.js` · `models/kh/khTicketReadModel.js` | Lock: `findItinerary/hasPendingOrder/missingPayeeKdls/lockDtqStock/lockDvStock/update*Snapshot/decrement*Stock/increment*Purchase/markItineraryOrdered` · Voucher: `lockVoucherKdl/lockVoucherSan/decrementVoucherKdl/decrementVoucherSan/listSanVouchers/listKdlVouchers` · Ghi hóa đơn: `insertParent/insertSub/insertParentStatus/insertSubStatus/listIssueLines/insertVeDv/insertVeDtq` · Đọc: `loadOrderLines/countByCustomer/listByCustomer/findOwnedOrder/listSubOrders/listParentStatuses/listSubStatuses/listBankInfos` · `listOrderTickets` | Gói `4B`: mọi hàm ghi nhận `client` (transaction). Khóa tồn theo **đúng thứ tự PK ghép** (`dvkdl_tonngay`: `dvkdl_ma|dtv_ma|kgpvkdl_ma|ngày`; `dtq_tonngay`: `dtq_ma|dtv_ma|kgpvkdl_ma|ngày`) và sắp xếp tăng dần trước khi `FOR UPDATE`. Giá/phí mới nhất dùng `LATERAL ... ORDER BY ... DESC LIMIT 1` (**không lọc `<= NOW()`**). |
| `services/kh/khPreviewService.js` · `services/kh/khCheckoutService.js` · `services/kh/khOrderQueryService.js` · `services/kh/checkoutShared.js` · `services/kh/checkoutGuardHelper.js` → `controllers/kh/khOrderController.js` → `routes/kh/khOrderRoutes.js` (mount `/api/kh/don-hang`) | `{ preview }` · `{ checkout }` · `{ list, detail }` · `{ fail, decodeOrFail, priceLine, decodeSelections, itemDto, previewDto, kdlVoucherDto, sanVoucherDto }` · `{ lockStock, lockVouchers }` | Gói `4B` (KH-11, KH-13): `POST /xem-truoc` (server tính bảng tiền + voucher khả dụng), `POST /` (đặt đơn trong 1 transaction 9 bước), `GET /` (lọc `trangthai`, phân trang), `GET /:hdToken`. `pttt_ma` luôn `'THANH_TOAN_QR'`; mỗi KDL con sinh `hdtkdl_madoisoat` bằng `nextCode('HDKDL', ...)`; **response chỉ trả `*_token`/slug, không lộ `*_ma`** (ngoại lệ `hdtkdl_madoisoat` khi xem chi tiết để chuyển khoản). |
| `models/common/sepayWebhookModel.js` · `services/common/sepayWebhookService.js` · `controllers/common/sepayWebhookController.js` · `routes/common/sepayWebhookRoutes.js` | Model: `findPayeeByToken/findDefaultPayeeByKdl/findInvoiceByMadoisoat/findOwnedSubOrder/insertTransaction/updateResult/insertSubStatus/insertParentStatus/listLatestSubStatuses/findLatestSubStatus/findLatestParentStatus` · Service: `{ handle, simulateForOrder, verifySecret, parseAmount, parseTransactionDate }` · Controller `{ handle }` | Gói `4C` (KH-11): webhook công khai `POST /api/public/webhooks/sepay/:webhookToken` (mount trong `routes/index.js`, **không cần JWT**). Tra payee ở **2 bảng** `thongtinnhantien_kdl` và `thongtinnhantien_stmdtdl` theo token; token lạ → `404`; so `Apikey`/`Bearer` bằng `crypto.timingSafeEqual` → sai/thiếu `401`. Ghi log `giaodich_sepay` bằng `INSERT ... ON CONFLICT (gdsp_sepay_id) DO NOTHING` (trùng ⇒ `{ duplicated: true }`, **không** chốt lại đơn). Chỉ xử lý `transferType = 'IN'`; bóc mã bằng `/\b(HDKDL\d{6,}|PTTPS\d{6,}|PTTG\d{6,})\b/i` (`PTTPS`/`PTTG` để Gói `5C`). Khớp `HDKDL` phải đúng KDL của token, đúng `accountNumber`, đơn con còn `CHO_THANH_TOAN` và `sotien >= hdtkdl_tongtienthanhtoan`; sau đó ghi trạng thái con `DA_THANH_TOAN` + `issueTicketsForSubOrder` + chốt cha khi **mọi** KDL con `DA_THANH_TOAN|HOAN_THANH` + báo `thongbao_kh`/`thongbao_kdl`. `simulateForOrder` chỉ phục vụ endpoint dev `POST /api/kh/don-hang/dev-simulate-sepay` (mount khi `NODE_ENV !== 'production'`). |
| `models/san/sanInvoiceMonitorModel.js` · `services/san/sanInvoiceMonitorService.js` · `controllers/san/sanInvoiceMonitorController.js` · `routes/san/sanInvoiceMonitorRoutes.js` | Model: `listInvoices/countInvoices/findInvoice/listSubOrderRows/listTicketsByLt/listKdlOptions/listTransactions/countTransactions` · Service: `{ listInvoices, invoiceDetail, listSepay, filterOptions }` · Controller `{ list, detail, sepay, options }` | Gói `4C` (SAN-09): `GET /api/san/hoa-don` (lọc trạng thái/KDL/phí sàn/trợ giá + khoảng ngày), `GET /api/san/hoa-don/:hdToken`, `GET /api/san/hoa-don/sepay` (nhật ký `giaodich_sepay`, lọc loại/khớp). **Route tĩnh phải khai báo TRƯỚC `/:hdToken`**; response không lộ `*_ma` (giữ `hdtkdl_madoisoat`), mỗi KDL con gắn `ve_tong`/`ve_da_checkin`. |

> **Lưu ý `encodeEntitySlug` (bắt buộc khi viết test & so khớp slug):** token AES-GCM dùng IV ngẫu nhiên nên **hai lần mã hóa cùng một `*_ma` cho ra hai slug khác nhau**, nhưng mọi slug đều giải mã về đúng một mã gốc. **CẤM so sánh slug bằng `===`** để kiểm tra danh tính thực thể — phải `decodeEntitySlug(slug)` rồi so `*_ma` (hoặc so với mã gốc). Vì vậy API có thể trả slug mới mỗi lần gọi mà không ảnh hưởng dữ liệu đã lưu.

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
| `services/kh/khSocialService.js` · `hooks/useKhFavorites.js` · `hooks/useKhInteraction.js` | `{ getInteractions, getStatus, add, remove }`, `{ useKhFavorites }`, `{ useKhInteraction }` | Gói `3B`: nạp 3 nhóm Yêu thích/Theo dõi và bỏ nhanh 1 mục; hook trạng thái nút theo `(type, slug)` trả `{ active, count, busy, toggle }`, khi chưa có phiên KH thì `toggle()` trả `{ needsLogin: true }`. Page chỉ dùng hook, **cấm import `axiosClient`/`services/*`**. |
| `components/kh/FavoriteToggleButton.jsx` · `FollowKdlButton.jsx` · `pages/kh/KhFavoritesPage.jsx` | `{ FavoriteToggleButton }`, `{ FollowKdlButton }`, default `KhFavoritesPage` | Nút Thích (DV/DTQ) / Theo dõi (KDL) dùng chung logic, `aria-pressed`, vùng chạm ≥ 44px, chưa đăng nhập KH thì báo nhẹ rồi điều hướng `ROUTES.KH_LOGIN`; trang `/tai-khoan/yeu-thich` gồm 3 tab dùng lại `ProductCard`/`KdlCard` + nút bỏ yêu thích/theo dõi. |
| `services/kdl/kdlVoucherService.js` · `services/san/sanVoucherService.js` · `services/kh/khVoucherService.js` | `{ list, create, update, remove }` · `{ listPublic, listWallet, save, unsave }` | Gói `3C`: `DELETE /kh/kho-ma/luu` gửi body qua `axiosClient.delete(url, { data })`; mọi hàm `.then(unwrap)`. |
| `hooks/useKdlVouchers.js` · `hooks/useSanVouchers.js` · `hooks/useKhVouchers.js` | `{ useKdlVouchers }`, `{ useSanVouchers }`, `{ useKhVouchers, useKhWallet }` | Gói `3C`: hook CRUD bọc `useResourceList` + `reload({ silent: true })`; `useKhVouchers` nạp công khai 2 nhóm `san`/`kdl`, `toggleSave(item)` trả `{ needsLogin: true }` khi chưa có `khSession`, `busyKey` chống bấm lặp; `useKhWallet` nạp kho + bỏ lưu tại chỗ. **So khớp item theo `loai` + `voucher_token`, không theo `*_ma`.** |
| `components/common/VoucherTicketCard.jsx` | `{ VoucherTicketCard }` | Gói `3C`: thẻ voucher kiểu cuống vé (`voucher`, `children` là nút hành động), hiện `%`, hạn, số lượt, đơn tối thiểu/giảm tối đa; tên KDL bọc `EntityNewTabLink`; **tuyệt đối không render mã gốc**. |
| `pages/kdl/KdlVoucherPage.jsx` · `pages/admin/SanVoucherPage.jsx` · `pages/kh/KhVoucherCenterPage.jsx` · `pages/kh/KhSavedVouchersPage.jsx` | default export | Gói `3C`: 2 trang CRUD dùng `CrudSection` (thêm `FIELDS` với `type: 'checkbox'`, `datetime-local` + `fromItem: toLocalInput` để sửa đúng múi giờ VN); trang `/ma-giam-gia` là public + banner đăng nhập, chưa đăng nhập bấm Lưu mã thì `navigate(ROUTES.KH_LOGIN, { state: { from: location } })`; `/tai-khoan/kho-ma` chỉ hiện nhóm còn hiệu lực (BE tự dọn) + nút Bỏ lưu. |

| `services/kh/khOrderService.js` · `hooks/useKhCheckout.js` · `hooks/useKhOrders.js` · `utils/voucherOption.js` | `{ preview, checkout, list, detail }` · `{ useKhCheckout }` · `{ useKhOrders }` · `{ voucherKey, selectedToken, buildCheckoutPayload }` | Gói `4B`: `useKhCheckout({ onSuccess })` giữ lựa chọn voucher bằng **khóa nghiệp vụ** (`selection.san`, `selection.kdl[chỉ số nhóm KDL]`) — `buildCheckoutPayload` quy đổi khóa → `mgg_san_token`/`mgg_kdl_tokens` từ bảng xem trước hiện tại; mỗi lần đổi mã gọi lại `POST /xem-truoc` (server là nguồn tính tiền duy nhất), `confirm()` gọi `POST /kh/don-hang`; `useKhOrders` nạp danh sách theo `trangthai` + chi tiết theo `hd_token`. |
| `components/kh/CheckoutVoucherSummaryModal.jsx` · `CheckoutVoucherFields.jsx` · `OrderSubKdlCard.jsx` · `pages/kh/KhOrdersPage.jsx` · `utils/orderStatus.js` | `{ CheckoutVoucherSummaryModal }` · `{ VoucherSelect, SummaryRow }` · `{ OrderSubKdlCard }` · default `KhOrdersPage` · `{ ORDER_STATUS_LABEL, ORDER_STATUS_STYLE, ORDER_STATUS_TABS, orderStatusLabel }` | Gói `4B`: modal xem trước ưu đãi + chọn voucher Sàn/KDL (tên KDL bọc `EntityNewTabLink`); trang `/tai-khoan/don-hang` hiện danh sách + chi tiết, mỗi KDL con có bảng tiền, QR VietQR tĩnh (`buildVietQrUrl` với `ngan_hang.bin`, `so_tai_khoan`, `thanh_toan`, `add_info = ma_doi_soat`) khi còn `CHO_THANH_TOAN`, danh sách vé điện tử và lịch sử trạng thái. Gói `4C` thay khối QR tĩnh bằng nút mở modal thanh toán nhiều KDL (bên dưới). |
| `services/san/sanInvoiceMonitorService.js` · `hooks/useSanInvoiceMonitor.js` · `pages/admin/SanHoaDonSePayPage.jsx` | `{ sanInvoiceMonitorService }` = `{ options, detail, listInvoices, listSepay }` · `{ useSanInvoiceMonitor }` · default `SanHoaDonSePayPage` | Gói `4C` (SAN-09): trang `/admin/hoa-don` gồm 2 tab "Hóa đơn toàn sàn" (lọc trạng thái/KDL/phí sàn/trợ giá, phân trang, mở chi tiết: `hdtkdl_madoisoat`, khách TT, KDL thực nhận, giảm KDL/Sàn, vé check-in) và "Nhật ký SePay" (lọc IN/OUT + đã khớp). **Chỉ `hdtkdl_madoisoat` được hiện**, tên KDL bọc `EntityNewTabLink`, tiền format bằng `formatCurrencyVND`. |
| `components/kh/MultiKdlVietQrPaymentModal.jsx` · `services/kh/khOrderService.js` · `hooks/useKhOrders.js` | `{ MultiKdlVietQrPaymentModal }` (props `open`, `detail`, `onClose`, `onRefresh`, `onSimulate`) · `{ preview, checkout, list, detail, devSimulateSePay }` · `{ useKhOrders }` (thêm `refreshDetail`, `simulateSePay`) | Gói `4C`: modal "Thanh toán VietQR nhiều KDL" trong chi tiết đơn — mỗi KDL một thẻ QR (`buildVietQrUrl`, `add_info = ma_doi_soat`), **polling 4 giây/lần** gọi `refreshDetail` để tự sang `DA_THANH_TOAN` + hiện vé khi SePay báo tiền vào; nút "Giả lập SePay xác nhận thanh toán (Dev)" gọi `POST /kh/don-hang/dev-simulate-sepay` (chỉ tồn tại ở dev). Polling phải `clearInterval` khi unmount/đóng modal hoặc khi đã thanh toán đủ. |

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

> **Bẫy bổ sung phát hiện ở Gói `3C` (bắt buộc nhớ):**
> 1. **`NOT` + `OR` trong SQL dọn kho:** viết `NOT ${DK} OR v.* IS NULL` sẽ bị hiểu là `(NOT DK) OR ...` và **bỏ sót mã hết hạn** (triệu chứng: mở kho vẫn thấy voucher đã hết hạn). Luôn bọc ngoặc: `NOT (${DK}) OR ...` (đã có test `3C.8` canh).
> 2. **`db.query(sql, params, client)` là SAI:** API `pg` chỉ nhận `(sql, params)`; muốn chạy trong transaction thì gọi `client.query(sql, params)`. Truyền tham số thứ 3 sẽ ném `TypeError: callback is not a function`.
> 3. **`datetime-local` ↔ `TIMESTAMPTZ`:** gửi nguyên chuỗi `YYYY-MM-DDTHH:mm` và BE tự gắn `+07:00`; khi đổ lại form sửa phải format theo `Asia/Ho_Chi_Minh` (hàm `toLocalInput` trong 2 trang voucher), **cấm** `toISOString().slice(0,16)` (lệch 7 giờ).
> 4. **Token voucher là slug mã hóa:** hai lần encode cùng một mã cho ra token khác nhau, nên chỉ được so sánh sau `decodeEntitySlug(token)`; gửi token về BE kèm `loai` (`san` \| `kdl`) vì mã Sàn và mã KDL có thể trùng chuỗi tên.

> **Bẫy bổ sung phát hiện ở Gói `4B` (bắt buộc nhớ):**

> 1. **Sinh mã trong transaction:** `nextCode` đã tự `pg_advisory_xact_lock` + `MAX(SUBSTRING(...)) + 1`; phải `await` tuần tự trên **cùng `client`** (không `Promise.all` song song) để `HD...`, `HDKDL...`, `VEDV...`, `VEDTQ...` không trùng.
> 2. **`hdtkdl_madoisoat` là mã SePay bóc tách từ nội dung chuyển khoản** (dạng `HDKDL000001`, chỉ chữ + số, không dấu cách) — được phép hiện trên UI ở khối QR; mọi `*_ma` khác vẫn cấm hiện.
> 3. **Đơn con `0đ`:** ghi `CHO_THANH_TOAN` rồi ghi tiếp `DA_THANH_TOAN` với `thoidiem + 1ms` (để `ORDER BY thoidiem DESC LIMIT 1` xác định đúng trạng thái mới nhất) và gọi `issueTicketsForSubOrder` ngay trong transaction; đơn tổng chỉ lên `DA_THANH_TOAN` khi **tất cả** đơn con đều `0đ`.
> 4. **`hoadonkhudulich.lt_ma` là `UNIQUE`** (1-1 với lịch trình) nên không thể đặt lại cùng lịch trình; playbook `4B` bước 1 chặn đặt đơn mới khi khách còn hóa đơn có trạng thái mới nhất thuộc `('CHO_THANH_TOAN','DA_THANH_TOAN')` (đúng nguyên văn playbook — Gói `5A` khi mở luồng hủy/đặt tiếp cần rà lại quy tắc này).
> 5. **Chiết khấu tính trên NET từng vé:** `tongtienchieckhau = soluong * round_1d(net * pcks/100)`, còn `dongia` khách thấy = net + phí sàn; `hdtkdl_tienkdlthucnhan = maxZero(G_i - giam_kdl_i - chieckhau_i)` (Sàn chịu chi phí voucher Sàn).
> 6. **API tiền luôn là chuỗi `'123.00'`** (`fromCents`); FE chỉ format bằng `formatCurrencyVND`, cấm tính lại bằng `Number`/float ở bất kỳ đâu.
> 7. **`loadOrderLines` dùng `UNION ALL` DV + DTQ:** phải giữ đúng `loai` (`'dich-vu'` \| `'diem-tham-quan'`) để FE chọn đúng `EntityNewTabLink type`; cột `snapshot_*` dùng cho chi tiết hóa đơn, còn bảng xem trước tính lại từ `gia`/`pcks_phantram` mới nhất.
> 8. **Token voucher đổi ở mỗi lần xem trước:** `sanVoucherDto`/`kdlVoucherDto` dùng `encodeEntitySlug` (IV ngẫu nhiên) nên `token` và cả `kdl_slug` trong `vouchers.*` **khác nhau sau mỗi lần gọi `POST /xem-truoc`**. Vì vậy FE (`utils/voucherOption.js`) lưu lựa chọn bằng **khóa nghiệp vụ** (`ten|phantram|mức giảm`, nhóm KDL theo **chỉ số mảng** vì BE trả theo `kdlMas` đã sort) rồi quy đổi lại token từ đúng bảng xem trước đang hiển thị trước khi gửi. Cấm dùng token cũ làm `value` của `<select>`/state, nếu không UI sẽ tự reset mã trong khi giá vẫn đã giảm.

> **Bẫy bổ sung phát hiện ở Gói `4C` (bắt buộc nhớ):**
> 1. **Idempotency phải nằm ở ràng buộc UNIQUE, không phải `SELECT` trước rồi `INSERT`:** SePay retry cùng `id` rất nhanh; kiểm tra tồn tại bằng `SELECT` vẫn có thể nhân đôi vé. Dùng `INSERT INTO giaodich_sepay (...) VALUES (...) ON CONFLICT (gdsp_sepay_id) DO NOTHING RETURNING gdsp_ma`; **không có dòng trả về ⇒ `{ duplicated: true }` và thoát ngay**, không chốt đơn, không phát hành vé, không gửi thông báo.
> 2. **So Webhook Secret bằng `crypto.timingSafeEqual` + kiểm tra độ dài trước** (hàm này ném lỗi nếu 2 buffer khác độ dài). Nhận cả `Apikey <secret>` và `Bearer <secret>`; thiếu secret/tài khoản chưa lưu secret ⇒ `401`, còn `:webhookToken` không tồn tại ⇒ `404` (phân biệt để đọc log SePay).
> 3. **Thứ tự khai báo route lồng nhau:** `GET /api/san/hoa-don/sepay` (và mọi route tĩnh) phải đứng **trước** `GET /api/san/hoa-don/:hdToken`; nếu không `:hdToken` sẽ nuốt `sepay`/`bo-loc` rồi trả `404` do giải mã slug thất bại.
> 4. **`accountNumber` trong payload SePay là số tài khoản nhận tiền** — phải so với `owner.sotaikhoan` của đúng token đang gọi. Khớp mã `HDKDL` nhưng sai tài khoản ⇒ chỉ ghi log `gdsp_dakhop = FALSE` kèm lý do, **tuyệt đối không** chốt đơn.
> 5. **Chống phát hành vé lần 2:** trước khi chốt phải đọc trạng thái con mới nhất (`ORDER BY cttt_hdkdl_kdl_thoidiem DESC LIMIT 1`); nếu không còn `CHO_THANH_TOAN` ⇒ ghi log "Phần đơn không ở trạng thái chờ thanh toán" và dừng. Đây là lưới an toàn khi SePay bắn 2 webhook **khác `id`** cho cùng một đơn (idempotency không bắt được).
> 6. **Ngoại lệ hiển thị mã:** `hdtkdl_madoisoat` được phép hiện (nội dung chuyển khoản + cột "Mã đối soát" ở trang Sàn); mọi `*_ma` khác (`gdsp_ma`, `hd_kdl_ma`, `kdl_ma`, `stmdtdl_ma`) vẫn cấm lộ trong response.
> 7. **Endpoint giả lập SePay chỉ mount ở dev:** chặn bằng `NODE_ENV !== 'production'` ngay trong `routes/kh/khOrderRoutes.js`; payload giả lập phải dựng từ **đơn con thật** của khách (đúng `hdtkdl_madoisoat`, `accountNumber`, `hdtkdl_tongtienthanhtoan`) để đi đúng nhánh xử lý của webhook thật.
> 8. **Polling FE 4 giây đặt trong `useEffect` + `setInterval`:** phải `clearInterval` khi unmount/đóng modal và khi đơn đã thanh toán đủ; lỗi mạng lúc polling chỉ báo nhẹ, không được xóa trạng thái đơn đang hiển thị và không bắn chồng nhiều interval.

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
