# Playbook Chặng 3 — Trang chủ, Khám phá Mobile-first, Bản đồ Leaflet, Tương tác & Kho Voucher (`3A → 3C`)

> **Bắt buộc đọc trước:** `AGENTS.md` và `docs/09_handover_state_and_traps.md` (đặc biệt mục **Bẫy SQL #13, #14, #15**).
> **Khả năng chạy song song Đa Mô hình:** Sau khi hoàn tất `2D`, cả 3 gói **`3A`**, **`3B`**, **`3C`** có thể giao cho **3 mô hình khác nhau chạy song song** (riêng `3C` thậm chí có thể chạy sớm ngay sau Chặng 1).

---

## Gói `3A` — Trang chủ, Khám phá Toàn sàn, Khám phá theo KDL & Bản đồ GPS Leaflet (`[KH-04]`, `[KH-18]`)

### 1. Bảng SQL tham gia (Chỉ đọc các DV/DTQ có trạng thái duyệt mới nhất = `'DA_DUYET'`)
- `khudulich` JOIN `dia_chi` JOIN `xa` JOIN `tinh`, kèm ảnh bìa từ `hinhanhgioithieukdl` (`ORDER BY hsgtkdl_thutu ASC LIMIT 1`).
- `dichvu_kdl` JOIN `danhmucdv_kdl` JOIN `khudulich` JOIN `loaidichvukdl` (`ldvkql_ma`) JOIN `nganhdichvu`, kèm ảnh bìa `hinhanhdvkdl` (`hadvkdl_thutu ASC`), giá thấp nhất hiện hành từ `gia_dvkdl` (`DISTINCT ON (dtv_ma, kgpvkdl_ma) ... ORDER BY gdvkdl_thoidiem DESC`), và tồn vé theo ngày từ `dvkdl_tonngay`.
- `diem_tham_quan` JOIN `danhmucdiemthamquan` JOIN `khudichvu` (`kdv_ma`) JOIN `khudulich` JOIN `loaidiemthamquan` JOIN `nganhdichvu`, kèm ảnh bìa `hinhanhdtq` (`hadtq_sothutu ASC`), giá thấp nhất hiện hành từ **`giathamquan`** (`gtq_gia`), và tồn vé từ `dtq_tonngay`.

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/common/publicExploreModel.js` (truy vấn phân trang KDL, DV, DTQ + bộ lọc nâng cao + khám phá riêng theo 1 KDL — ≤ 140 dòng; nếu dài tách `publicKdlExploreModel.js`)
  - `backend/src/services/common/publicExploreService.js` (≤ 180 dòng)
  - `backend/src/controllers/common/publicExploreController.js` (≤ 70 dòng)
  - `backend/src/routes/common/publicExploreRoutes.js` (≤ 40 dòng) → mount tại `/api/public/kham-pha` trong `backend/src/routes/index.js`
  - `backend/tests/slice_3A.test.js`
- **Frontend:**
  - Mở rộng `frontend/src/services/common/publicCatalogService.js` (≤ 60 dòng)
  - `frontend/src/hooks/usePublicExplore.js` & `useKdlExplore.js` (có biến đếm `seqRef` chống race-condition khi đổi bộ lọc/trang nhanh — ≤ 120 dòng/file)
  - `frontend/src/components/kh/KdlCard.jsx`, `ProductCard.jsx`, `ExploreFilterBar.jsx`, `KdlClusterMapView.jsx` (hiển thị nhiều Marker KDL từ `dc_gps` trên bản đồ Leaflet kèm Popup bấm mở `<EntityNewTabLink />` — ≤ 150 dòng/file)
  - Nâng cấp `frontend/src/pages/kh/KhHomePage.jsx` (dữ liệu thật từ API: KDL nổi bật, Dịch vụ phổ biến, Điểm tham quan yêu thích, Bản đồ cụm điểm tham quan)
  - Tạo mới `frontend/src/pages/kh/KdlListPage.jsx` (`/khu-du-lich`), `KdlExploreByAreaPage.jsx` (`/khu-du-lich/:slug/kham-pha` — **`[KH-18]`**), `DichVuListPage.jsx` (`/dich-vu`), `DtqListPage.jsx` (`/diem-tham-quan`) (≤ 300 dòng/file)
  - Cập nhật `frontend/src/routes/KhRoutes.jsx`: thay 4 `<MilestonePlaceholderPage />` tương ứng.

### 3. Hợp đồng API & Quy tắc Nghiệp vụ
- `GET /api/public/kham-pha/trang-chu`: Trả `{ top_kdl, popular_dich_vu, popular_dtq, map_pins }` (mỗi mục đều có `*_slug`, tuyệt đối không cần trả `*_ma` ra UI; hoặc nếu có trường nội bộ thì UI cấm hiển thị).
- `GET /api/public/kham-pha/khu-du-lich`:
  - Query: `q`, `th_ma`, `xa_ma`, `sort` (`danh_gia` \| `theo_doi` \| `moi_nhat`), `page`, `pageSize`.
- `GET /api/public/kham-pha/dich-vu` & `GET /api/public/kham-pha/diem-tham-quan`:
  - **Điều kiện lọc cứng:** Chỉ lấy mục có trạng thái mới nhất trong `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq` là **`'DA_DUYET'`**.
  - Query: `q`, `th_ma`, `xa_ma`, `kdl_slug`, `ndv_ma`, `loai_ma` (`ldvkql_ma` hoặc `ldtq_ma`), `gia_tu`, `gia_den`, `ngay` (`YYYY-MM-DD`: nếu truyền `ngay`, chỉ lấy mục có dòng `*_tonngay` ở ngày đó với `soluongton > 0`), `sort` (`pho_bien` = `*_luotmua DESC`, `danh_gia` = `kdl_danhgia DESC`, `gia_tang`, `gia_giam`, `yeu_thich` = `*_luotthich DESC`), `page`, `pageSize`.
- `GET /api/public/kham-pha/khu-du-lich/:slug/san-pham` (`[KH-18]` — Màn hình xem Dịch vụ & Điểm tham quan theo Khu du lịch):
  - Giải mã `kdl_ma = decodeEntitySlug(slug)`.
  - Trả thông tin tóm tắt KDL + danh sách `khudichvu`, `danhmucdv_kdl`, `danhmucdiemthamquan`, `khunggiophucvu` đang bật của KDL đó + danh sách Dịch vụ & Điểm tham quan đã `DA_DUYET` thuộc KDL đó (hỗ trợ lọc theo `kdv_ma`, `dmdvkdl_ma`/`dmdtq_ma`, `kgpvkdl_ma`, `ngay`, `q`).
- **Yêu cầu Mobile-first & Mở Tab mới:**
  - Trên điện thoại (`320px → 767px`): Thanh lọc thu gọn thành ngăn kéo trượt (Filter Drawer/Sheet), thẻ sản phẩm 1–2 cột, vùng chạm `>= 44px`, không tràn ngang.
  - Từ trang Chi tiết KDL (`/khu-du-lich/:slug`) có nút nổi bật **"Xem toàn bộ Dịch vụ & Điểm tham quan của KDL"** dẫn sang `/khu-du-lich/:slug/kham-pha`. Mọi tên KDL, tên DV, tên DTQ đều bọc `<EntityNewTabLink />`.

---

## Gói `3B` — Tương tác Khách hàng: Yêu thích DV/DTQ & Theo dõi KDL (`[KH-06..07]`)

### 1. Bảng SQL & Cảnh báo Bẫy Cột (**Bẫy #15**)
- `thich_dvkdl`: `PK = (dvkdl_ma, kh_ma)`, cột thời gian là **`thoi_diem`** (`TIMESTAMPTZ DEFAULT NOW()`) + đồng bộ cột `dichvu_kdl.dvkdl_luotthich`.
- `thich_dtq`: `PK = (dtq_ma, kh_ma)`, cột thời gian là **`thoi_diem`** (`TIMESTAMPTZ DEFAULT NOW()`) + đồng bộ cột `diem_tham_quan.dtq_luotthich`.
- `kh_theodoi_kdl`: `PK = (kdl_ma, kh_ma)`, cột thời gian là **`kh_theodoi_kdl_thoidiem`** (`TIMESTAMPTZ DEFAULT NOW()`) + đồng bộ cột `khudulich.kdl_theodoi`.

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/kh/khSocialModel.js` (≤ 140 dòng)
  - `backend/src/services/kh/khSocialService.js` (≤ 180 dòng)
  - `backend/src/controllers/kh/khSocialController.js` (≤ 70 dòng)
  - `backend/src/routes/kh/khSocialRoutes.js` (≤ 40 dòng) → nối vào `khProtectedRoutes` trong `khachHangRoutes.js`
  - `backend/tests/slice_3B.test.js`
- **Frontend:**
  - `frontend/src/services/kh/khSocialService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useKhFavorites.js` (≤ 120 dòng)
  - `frontend/src/components/kh/FavoriteToggleButton.jsx` & `FollowKdlButton.jsx` (nếu chưa đăng nhập KH mà bấm thì điều hướng nhẹ nhàng tới `/dang-nhap` — ≤ 150 dòng/file)
  - `frontend/src/pages/kh/KhFavoritesPage.jsx` (3 tab: Dịch vụ đã thích · Điểm tham quan đã thích · KDL đang theo dõi — ≤ 300 dòng)
  - Cập nhật `KhRoutes.jsx` thay `/tai-khoan/yeu-thich`, và nhúng nút Thích / Theo dõi vào `KdlDetailPage.jsx`, `DichVuDetailPage.jsx`, `DtqDetailPage.jsx`.

### 3. Hợp đồng API & Quy tắc Đồng bộ Bộ đếm An toàn
- `GET /api/kh/tuong-tac`: Trả `{ dich_vu: [...], diem_tham_quan: [...], khu_du_lich: [...] }` (kèm `*_slug` cho `<EntityNewTabLink />`).
- `GET /api/kh/tuong-tac/trang-thai?type=kdl|dich-vu|diem-tham-quan&slug=...`: Trả `{ active: boolean, count: number }`.
- `POST /api/kh/tuong-tac/dich-vu/:slug` (Thích) & `DELETE /api/kh/tuong-tac/dich-vu/:slug` (Bỏ thích) — tương tự cho `/diem-tham-quan/:slug` và `/khu-du-lich/:slug`:
  - Giải mã `ma = decodeEntitySlug(slug)`, lấy `kh_ma = req.auth.kh_ma`.
  - Bọc trong `withTransaction`: dùng `INSERT ... ON CONFLICT DO NOTHING` (khi bật) hoặc `DELETE ...` (khi tắt), sau đó chạy ngay **`UPDATE ... SET *_luotthich = (SELECT COUNT(*)::int FROM thich_* WHERE ... = $1)`** (hoặc `kdl_theodoi`) để bộ đếm luôn khớp 100% thực tế, không bao giờ âm hoặc cộng đúp khi bấm liên tiếp!

---

## Gói `3C` — Mã Giảm Giá KDL, Mã Giảm Giá Sàn & Kho Săn Lưu Voucher (`[KDL-12]`, `[SAN-08]`, `[KH-08]`)

### 1. Bảng SQL & Cảnh báo Bẫy Cột (**Bẫy #13 & #14 — Khác tên cột giữa Sàn và KDL!**)
- `magiamgiakhudulich`:
  - `mgg_kdl_ma` (`PK`, prefix `'MGGKDL'`), `mgg_kdl_ten`, `mgg_kdl_trangthai` (`BOOLEAN`), `mgg_kdl_hinhanh`, `mgg_kdl_mota`, **`mgg_kdl_thoigianbatdau`**, **`mgg_kdl_thoigianketthuc`**, `mgg_kdl_soluongconlai` (`INT >= 0`), **`mgg_kdl_tongthoigian`** (`INT` — số **GIỜ** tự tính ở BE), **`mgg_kdl_sotiengiamtoidamoilan`** (`NUMERIC(14,2)` nullable), **`mgg_kdl_phantram`** (`NUMERIC(5,2)` `0 < pct <= 100`), `kdl_ma`.
- `magiamgiasan`:
  - `mgg_san_ma` (`PK`, prefix `'MGGSAN'`), `mgg_san_ten`, `mgg_san_mota`, `mgg_san_hinhanh`, `mgg_san_video`, `mgg_san_trangthai` (`BOOLEAN`), **`mgg_san_thoidiembatdau`**, **`mgg_san_thoidiemketthuc`**, **`mgg_san_giatridontoithieu`** (`NUMERIC(14,2)` nullable), `mgg_san_soluongconlai` (`INT >= 0`), **`mgg_san_phantramgiam`** (`NUMERIC(5,2)` `0 < pct <= 100`), `stmdtdl_ma`.
- `kho_mggkdl_kh`: `PK = (kh_ma, mgg_kdl_ma)`, cột **`kmggkdl_thoidiem`** (`TIMESTAMPTZ DEFAULT NOW()`).
- `kho_mggs_kh`: `PK = (kh_ma, mgg_san_ma)`, cột **`kmggkh_thoidiem`** (`TIMESTAMPTZ DEFAULT NOW()`).

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/common/voucherValidator.js` (2 hàm `validateKdlVoucher`, `validateSanVoucher`)
  - `backend/src/models/kdl/kdlVoucherModel.js`, `backend/src/models/san/sanVoucherModel.js`, `backend/src/models/kh/khVoucherWalletModel.js` (≤ 140 dòng/file)
  - `backend/src/services/kdl/kdlVoucherService.js`, `backend/src/services/san/sanVoucherService.js`, `backend/src/services/kh/khVoucherWalletService.js` (≤ 180 dòng/file)
  - `backend/src/controllers/kdl/kdlVoucherController.js`, `backend/src/controllers/san/sanVoucherController.js`, `backend/src/controllers/kh/khVoucherWalletController.js` (≤ 70 dòng/file)
  - Routes: nối `/ma-giam-gia` vào `khuDuLichRoutes.js` (`KDL`) và `sanRoutes.js` (`SAN`); tạo route công khai `GET /api/public/ma-giam-gia` (`optionalVerifyToken`) và route bảo vệ `/api/kh/kho-ma` (`KH`).
  - `backend/tests/slice_3C.test.js`
- **Frontend:**
  - `frontend/src/services/kdl/kdlVoucherService.js`, `frontend/src/services/san/sanVoucherService.js`, `frontend/src/services/kh/khVoucherService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useKdlVouchers.js`, `useSanVouchers.js`, `useKhVouchers.js` (≤ 120 dòng/file)
  - `frontend/src/components/common/VoucherTicketCard.jsx` (thẻ voucher giao diện cuống vé hiện `%` giảm, hạn dùng, số lượng còn lại, tên KDL bọc `<EntityNewTabLink />`, **ẩn hoàn toàn `mgg_*_ma`** — ≤ 150 dòng)
  - `frontend/src/pages/kdl/KdlVoucherPage.jsx`, `frontend/src/pages/admin/SanVoucherPage.jsx`, `frontend/src/pages/kh/KhVoucherCenterPage.jsx` (`/ma-giam-gia`), `frontend/src/pages/kh/KhSavedVouchersPage.jsx` (`/tai-khoan/kho-ma`) (≤ 300 dòng/file)
  - Cập nhật `KdlRoutes.jsx` (`ma-giam-gia`), `AdminRoutes.jsx` (`ma-giam-gia`), `KhRoutes.jsx` (`/ma-giam-gia` và `/tai-khoan/kho-ma`).

### 3. Quy tắc Nghiệp vụ & Thông báo Tự động (`docs/02` Bảng tổng hợp)
1. **Tính tự động `mgg_kdl_tongthoigian`:** Khi tạo/sửa `magiamgiakhudulich`, kiểm tra `ketthuc > batdau`, tự tính `mgg_kdl_tongthoigian = Math.max(1, Math.round((new Date(ketthuc) - new Date(batdau)) / 3600000))` (số giờ nguyên).
2. **Thông báo tự động khi phát hành / tắt mã:**
   - Khi KDL tạo mới mã giảm giá đang bật (`mgg_kdl_trangthai = TRUE`): truy vấn danh sách `kh_ma` từ `kh_theodoi_kdl WHERE kdl_ma = $1` và gọi `notifyKh` gửi thông báo có mã ưu đãi mới từ KDL đang theo dõi.
   - Khi Admin Sàn tạo mới `magiamgiasan` kèm cờ `thong_bao_toan_san === true`: gửi `notifyKh` tới danh sách `khachhang`.
   - Khi KDL hoặc Sàn chuyển `trangthai` từ `TRUE` sang `FALSE` (ngừng mã sớm): gửi `notifyKh` cho những khách đang lưu mã đó trong `kho_mggkdl_kh` / `kho_mggs_kh`.
3. **Săn lưu Voucher vào kho (`POST /api/kh/kho-ma/luu`):**
   - Dùng `voucher_token = encodeEntitySlug(ten, mgg_ma)` truyền qua API để không lộ mã `MGG...` trên giao diện.
   - Kiểm tra voucher còn khả dụng (`trangthai = TRUE AND NOW() <= ketthuc AND soluongconlai > 0`); lưu vào `kho_mggs_kh` hoặc `kho_mggkdl_kh` (`ON CONFLICT DO NOTHING` — lưu lúc này chưa trừ `soluongconlai`, chỉ trừ thật khi Đặt đơn ở Gói `4B`!).
