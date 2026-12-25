# Playbook Chặng 6 — Đánh giá & Phản hồi, Thông báo Đa phương tiện & Dashboard Thống kê (`6A → 6B`)

> **Bắt buộc đọc trước:** `AGENTS.md` (§3.5, §3.7), `docs/03_seed_enums_formulas.md` (§4.1) và `docs/09_handover_state_and_traps.md` (**Bẫy SQL #1, #11, #12**).
> **Khả năng chạy song song Đa Mô hình:** Gói **`6A`** có thể chạy ngay sau `4D` + `3B` (song song với Chặng 5). Gói **`6B`** chạy chốt cuối sau khi có đủ dữ liệu đơn, hoàn tiền, quyết toán và đánh giá.

---

## Gói `6A` — Đánh giá 3 Bảng (Điểm TB Gộp), Phản hồi KDL & Thông báo Đa phương tiện (`[KH-16..17]`, `[KDL-15..17]`, `[SAN-12..13]`)

### 1. Bảng SQL & Cảnh báo Bẫy Tên Bảng/Cột Đánh giá (**Bẫy #1, #11, #12 — Rất dễ gõ nhầm!**)
- **Đánh giá Dịch vụ:** Bảng tên là **`danhgiakdl`** *(KHÔNG PHẢI `danhgiadichvu`!)*, `PK = (dvkdl_ma, hd_kdl_ma)`, tiền tố cột **`dgdvkdl_`**: `dgdvkdl_thoidiem`, `dgdvkdl_sao` (`1..5`), `dgdvkdl_noidung`, `dgdvkdl_hinhanh`, `dgdvkdl_video`, `dgdvkdl_thoidiemphanhoi`, `dgdvkdl_noidungphanhoi`, `dvkdl_ma`, `hd_kdl_ma`.
- **Đánh giá Điểm tham quan:** Bảng **`danhgiadiemthamquan`**, `PK = (dtq_ma, hd_kdl_ma)`, tiền tố cột **`dgdtq_`**: `dgdtq_thoidiem`, `dgdtq_sao` (`1..5`), `dgdtq_noidung`, `dgdtq_hinhanh`, `dgdtq_video`, `dgdtq_thoidiemphanhoi`, `dgdtq_noidungphanhoi`, `dtq_ma`, `hd_kdl_ma`.
- **Đánh giá Phục vụ chung của KDL:** Bảng **`danhgiaphucvukdl`**, `PK = (hd_kdl_ma, kdl_ma)`, tiền tố cột **`dgpgkdl_`** *(chữ **`pg`**, KHÔNG PHẢI `pv`!)*: **`dgpgkdl_thoidiem`**, **`dgpgkdl_sao`** (`1..5`), **`dgpgkdl_noidung`**, **`dgpgkdl_hinhanh`**, **`dgpgkdl_video`**, **`dgpgkdl_thoidiemphanhoi`**, **`dgpgkdl_noidungphanhoi`**, `hd_kdl_ma`, `kdl_ma`.
- **9 Bảng Thông báo 3 vai trò:**
  - `thongbao_kh` (`tbkh_ma`, `tbkh_ten`, `tbkh_thoidiem`, `tbkh_noidung`, `tbkh_daxem`, `tbkh_thoidiemxem`, `kh_ma`) + `thongbao_kh_file` (`tbkhf_ma`, `tbkhf_link`, `tbkh_ma`) + `thongbao_kh_hinh_anh` (`tbkhh_ma`, `tbkhh_link`, `tbkhh_mota`, `tbkhh_thutu`, `tbkh_ma`)
  - `thongbao_kdl` (`tbkdl_*`, `tbkdl_thoidiemxem`) + `thongbao_kdl_file` (`tbkdlf_*`) + `thongbao_kdl_hinh_anh` (`tbkdlh_*`)
  - `thongbao_san` (`tbs_*`, `tbs_thoidiemxem`) + `thongbao_san_file` (`tbsf_*`) + `thongbao_san_hinh_anh` (`tbsh_*`)

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - Mở rộng `backend/src/middlewares/upload.js`: thêm `createNotificationUploader(subDir)` chấp nhận `images` (JPG/PNG/WEBP/GIF ≤ 5MB) + `files` (PDF/DOC/DOCX/XLS/XLSX/TXT ≤ 10MB) và `createReviewMediaUploader()`.
  - `backend/src/validators/common/reviewNotifyValidator.js`
  - `backend/src/models/common/reviewModel.js` & `ratingSyncModel.js` (tính lại điểm sao trung bình gộp 3 bảng — ≤ 140 dòng/file)
  - `backend/src/models/common/inboxModel.js` (đọc hộp thư kèm mảng `files` & `images`, đếm chưa đọc, đánh dấu đã xem + ghi `*_thoidiemxem = NOW()`, lọc nhóm khách cho `[KDL-17]` & `[SAN-13]` — ≤ 140 dòng)
  - `backend/src/services/common/reviewService.js` & `inboxBroadcastService.js` (≤ 180 dòng/file)
  - Controllers & Routes cho `KH`, `KDL`, `SAN` + endpoint đọc đánh giá công khai `GET /api/public/danh-gia/:type/:slug` để hiển thị trên 3 trang Chi tiết KDL / DV / DTQ.
  - `backend/tests/slice_6A.test.js`
- **Frontend:**
  - `frontend/src/services/common/reviewService.js` & `inboxService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useReviews.js` & `useInbox.js` (≤ 120 dòng/file)
  - `frontend/src/components/common/InboxViewerPanel.jsx` (dùng chung giao diện Hộp thư cho KH, KDL, Sàn: lọc Chưa đọc / Tất cả, xem ảnh đính kèm & tải tệp đính kèm, nút Đánh dấu tất cả đã đọc — ≤ 150 dòng)
  - `frontend/src/components/common/ReviewListSection.jsx` & `frontend/src/components/kh/WriteReviewModal.jsx` (≤ 150 dòng/file)
  - `frontend/src/pages/kh/KhInboxPage.jsx` (`/tai-khoan/thong-bao`)
  - `frontend/src/pages/kdl/KdlReviewsPage.jsx` (`/kdl/danh-gia`), `KdlBroadcastCustomerPage.jsx` (`/kdl/thong-bao-khach`), `KdlInboxPage.jsx` (`/kdl/thong-bao`)
  - `frontend/src/pages/admin/SanInboxPage.jsx` (`/admin/thong-bao`), `SanBroadcastPage.jsx` (`/admin/gui-thong-bao`)
  - Cập nhật `KhRoutes.jsx`, `KdlRoutes.jsx`, `AdminRoutes.jsx` và nhúng `ReviewListSection` vào `KdlDetailPage.jsx`, `DichVuDetailPage.jsx`, `DtqDetailPage.jsx`.

### 3. Quy tắc Đánh giá, Tính Điểm Trung Bình & Cảnh báo Chất lượng Tự động
1. **Điều kiện chặt khi Khách hàng tạo Đánh giá (`AGENTS.md §3.5`):**
   - Hóa đơn `hd_kdl_ma` phải thuộc `req.auth.kh_ma`.
   - Phần đơn con `hoadonkdltheokdl (hd_kdl_ma, kdl_ma)` tương ứng **bắt buộc đã đạt trạng thái `'HOAN_THANH'`**.
   - Với `danhgiakdl` (DV) và `danhgiadiemthamquan` (DTQ): mục DV/DTQ đó phải có trong đơn VÀ có **ít nhất 1 vé đã check-in** (`ve_dv_kdl_thoidiemcheckin IS NOT NULL` / `ve_dtq_kdl_thoidiemcheckin IS NOT NULL`)! Nếu khách không đi vé nào của mục đó → chặn `422 VALIDATION_ERROR`.
   - Mỗi cặp `(dvkdl_ma, hd_kdl_ma)`, `(dtq_ma, hd_kdl_ma)`, `(hd_kdl_ma, kdl_ma)` chỉ đánh giá 1 lần (`PK` chống trùng).
2. **Công thức Đồng bộ Điểm Trung Bình (`docs/03 §4.1` — chạy ngay trong transaction tạo đánh giá):**
   - **`khudulich.kdl_danhgia`:** `COALESCE(ROUND(AVG(sao)::numeric, 2), 0.00)` tính trên `UNION ALL` toàn bộ điểm sao của **cả 3 bảng** thuộc `kdl_ma` đó (`danhgiaphucvukdl.dgpgkdl_sao` + `danhgiakdl.dgdvkdl_sao` nối qua `dichvu_kdl -> danhmucdv_kdl` + `danhgiadiemthamquan.dgdtq_sao` nối qua `diem_tham_quan -> danhmucdiemthamquan`).
   - **`loaidichvukdl.ldvkql_danhgia`:** `COALESCE(ROUND(AVG(dg.dgdvkdl_sao)::numeric, 2), 0.00)` của mọi dịch vụ cùng `ldvkql_ma`.
   - **`loaidiemthamquan.ldtq_danhgia`:** `COALESCE(ROUND(AVG(dg.dgdtq_sao)::numeric, 2), 0.00)` của mọi điểm tham quan cùng `ldtq_ma`.
3. **Cảnh báo tự động khi có đánh giá thấp (`1–2 sao`):** Nếu `sao <= 2`, tự động gửi thông báo cảnh báo vào `thongbao_kdl` (và nếu KDL/sản phẩm có từ `3` đánh giá `<= 2 sao` trở lên thì gửi thêm cảnh báo chất lượng vào `thongbao_san` cho Admin Sàn xem xét kiểm tra/đình chỉ).
4. **Gửi thông báo chủ động (`[KDL-17]` & `[SAN-13]`):**
   - KDL chỉ được gửi thông báo tới nhóm khách hàng **đang theo dõi KDL mình** (`kh_theodoi_kdl`, có thêm bộ lọc: Tất cả người theo dõi / Người theo dõi đã từng đặt đơn tại KDL trong 30 hoặc 90 ngày qua), hỗ trợ đính kèm ảnh & tệp qua `notificationService.notifyKh`.
   - Admin Sàn gửi được tới: 1 KDL cụ thể, Toàn bộ KDL, 1 Khách hàng cụ thể, hoặc Toàn bộ Khách hàng.

---

## Gói `6B` — Dashboard Thống kê, Doanh thu, Đánh giá & Cảnh báo Chất lượng (`[KDL-18]`, `[SAN-14]`)

### 1. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/kdl/kdlStatsModel.js` (≤ 140 dòng)
  - `backend/src/models/san/sanStatsModel.js` (≤ 140 dòng)
  - `backend/src/services/kdl/kdlStatsService.js` & `backend/src/services/san/sanStatsService.js` (≤ 180 dòng/file)
  - `backend/src/controllers/kdl/kdlStatsController.js` & `backend/src/controllers/san/sanStatsController.js` (≤ 70 dòng/file)
  - Nối `GET /api/kdl/thong-ke` vào `khuDuLichRoutes.js` và `GET /api/san/thong-ke` vào `sanRoutes.js`.
  - `backend/tests/slice_6B.test.js`
- **Frontend:**
  - `frontend/src/services/kdl/kdlStatsService.js` & `frontend/src/services/san/sanStatsService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useKdlStats.js` & `useSanStats.js` (≤ 120 dòng/file)
  - `frontend/src/components/common/StatKpiGrid.jsx`, `RevenueBarChartSvg.jsx` (biểu đồ cột/đường SVG thuần nhẹ, mượt, tương thích `320px → 3440px`, có tooltip số tiền VNĐ), `RatingDistributionCard.jsx` (phân bố `1★ → 5★` — ≤ 150 dòng/file)
  - `frontend/src/pages/kdl/KdlStatisticsPage.jsx` (`/kdl/thong-ke`) & `frontend/src/pages/admin/SanStatisticsPage.jsx` (`/admin/thong-ke`) (≤ 300 dòng/file)
  - Nâng cấp `KdlOverviewPage.jsx` (`/kdl`) và `SanOverviewPage.jsx` (`/admin`) để hiển thị KPI nhanh từ dữ liệu thật!
  - Cập nhật `KdlRoutes.jsx` (`thong-ke`) và `AdminRoutes.jsx` (`thong-ke`).

### 2. Chỉ tiêu Thống kê Chính xác & Quy tắc Liên kết Tab Mới Toàn Diện (`AGENTS.md §3.7`)
1. **Bộ lọc thời gian dùng chung:** Hỗ trợ lọc theo `tu_ngay` (`YYYY-MM-DD`), `den_ngay` (`YYYY-MM-DD`) và `nhom_theo` (`'ngay' | 'thang' | 'quy' | 'nam'`).
2. **Thống kê Khu du lịch (`[KDL-18]` — cô lập tuyệt đối theo `req.auth.kdl_ma`):**
   - **KPI Doanh thu & Đơn:** Tổng số đơn (`HOAN_THANH` / `DA_THANH_TOAN` / `DA_HUY`), Tổng thành tiền gốc $G_i$, Tổng giảm giá KDL, Tổng phí chiết khấu Sàn, **Doanh thu ròng thực nhận sau hoàn tiền sự cố** = `SUM(GREATEST(0, hdtkdl_tienkdlthucnhan - COALESCE(hoan_su_co_da_hoan, 0)))` (`docs/03 §3`), Tổng phí sàn chưa tất toán & Tổng tiền trợ giá Voucher Sàn chờ nhận.
   - **KPI Vé & Check-in:** Tổng vé đã phát hành (`ve_dv_kdl` + `ve_dtq_kdl`), Số vé đã check-in, Tỷ lệ khách thực đến check-in (`%`).
   - **KPI Đánh giá & Tương tác:** Điểm `kdl_danhgia` hiện tại, phân bố `1★ → 5★` trên cả 3 bảng đánh giá, số lượt theo dõi `kdl_theodoi`.
   - **Bảng Xếp hạng Top Dịch vụ & Top Điểm tham quan của KDL** (theo doanh thu, số vé bán, lượt thích, điểm sao trung bình; kèm danh sách sản phẩm bị đánh giá thấp cần cải thiện) — **mọi dòng có tên Dịch vụ hoặc tên Điểm tham quan bắt buộc bọc `<EntityNewTabLink />` mở tab mới!**
3. **Thống kê Toàn Sàn (`[SAN-14]` — `role: 'SAN'`):**
   - **KPI Toàn sàn:** Tổng GMV (tổng giá trị giao dịch các đơn `DA_THANH_TOAN` + `HOAN_THANH`), Tổng doanh thu hoa hồng chiết khấu Sàn (`chieckhaudv + chieckhaudtq`), Hoa hồng đã thu qua SePay (`pttps_trangthai = TRUE`) vs Công nợ phí sàn chưa thu, Tổng ngân sách trợ giá Voucher Sàn (`hdtkdl_tongtiengiamsan`) đã quyết toán vs chờ quyết toán, Tổng số KDL / Khách hàng / DV & DTQ đang `DA_DUYET`.
   - **Biểu đồ Xu hướng GMV & Hoa hồng Sàn theo thời gian.**
   - **Bảng Xếp hạng Top Khu du lịch, Top Dịch vụ & Top Điểm tham quan toàn sàn.**
   - **Bảng Cảnh báo Chất lượng KDL & Sản phẩm:** Liệt kê các KDL / DV / DTQ có điểm sao trung bình thấp (`< 3.0`), nhiều sự cố (`yeucauxulysuco_dtq`) hoặc tỷ lệ hủy cao kèm nút mở nhanh sang màn Kiểm duyệt/Đình chỉ — **mọi tên Khu du lịch, tên Dịch vụ, tên Điểm tham quan trong tất cả các bảng xếp hạng & cảnh báo bắt buộc bọc `<EntityNewTabLink />` mở đúng trang chi tiết ở tab mới!**
