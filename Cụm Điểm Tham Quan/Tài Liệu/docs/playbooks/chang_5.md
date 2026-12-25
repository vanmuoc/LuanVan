# Playbook Chặng 5 — Hủy đơn, Sự cố, Hoàn tiền Khách hàng (Minh chứng + Xác nhận) & Quyết toán SePay 2 Chiều (`5A → 5C`)

> **Bắt buộc đọc trước:** `AGENTS.md` (§3.8), `docs/02_business_flows.md` (Luồng 4, 5, 7), `docs/03_seed_enums_formulas.md` (§1, §3) và `docs/09_handover_state_and_traps.md` (**Bẫy SQL #19, #20, #21**).
> **Khả năng chạy song song Đa Mô hình:** Ngay sau `4D`, một mô hình làm **`5A → 5B`** trong khi mô hình thứ hai làm **`5C`** song song!

---

## Gói `5A` — Hủy đơn (`CHO_THANH_TOAN` & `DA_THANH_TOAN`), Phí hủy, Sinh Phiếu hoàn & Clone Lịch trình (`[KH-14]`)

### 1. Bảng SQL tham gia
- `phuphi_hdkdl`: `pphdkdl_ma` (`'PPHDK'`), `pphdkdl_ten`, `pphdkdl_mota`, `pphdkdl_sotien` (`NUMERIC(14,2)`), `hd_kdl_ma`, `kdl_ma`
- `hoantien_kdl`: khởi tạo tự động khi hủy đơn `DA_THANH_TOAN` có tiền thừa phải trả lại khách (`ycxlsc_kdl_ma = NULL`, `ht_kdl_trangthai = 'CHO_CHUYEN_TIEN'`, **`ht_kdl_trangthaihoantien = FALSE`** — **Bẫy #21**!)
- Cập nhật hoàn tồn trên `dvkdl_tonngay`, `dtq_tonngay`, `magiamgiakhudulich`, `magiamgiasan`; cập nhật `hoadonkdltheokdl` & `hoadonkhudulich`; ghi `'DA_HUY'` vào `chitiettrangthai_hdkdl_theokdl` & `chitiettrangthai_hdkdl`; xóa các vé chưa dùng `ve_dv_kdl` / `ve_dtq_kdl` của đơn đã hủy (hoặc vô hiệu hóa vì đơn đã `DA_HUY`).

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/kh/khCancelOrderValidator.js`
  - `backend/src/models/kh/khCancelOrderModel.js` (≤ 140 dòng)
  - `backend/src/services/kh/khCancelOrderService.js` (bao gồm cả `cancelOrderByCustomer` và `autoCancelExpiredUnpaidOrders` cho đơn `CHO_THANH_TOAN` quá `24 giờ` — ≤ 180 dòng)
  - Nối endpoint `GET /api/kh/don-hang/:hdToken/xem-truoc-phi-huy` & `POST /api/kh/don-hang/:hdToken/huy` vào `khOrderController.js` / `khOrderRoutes.js`
  - `backend/tests/slice_5A.test.js`
- **Frontend:**
  - `frontend/src/components/kh/CancelOrderModal.jsx` (tự động gọi xem trước phí hủy từng KDL, hiển thị rõ số tiền phạt + số tiền thừa được hoàn; nếu đơn đang `DA_THANH_TOAN` và có tiền hoàn > `0đ` thì bắt buộc chọn 1 tài khoản `thongtinnhantien_kh` — có nút mở nhanh thêm tài khoản ngân hàng ngay tại chỗ! — ≤ 150 dòng)
  - Tích hợp nút & hộp thoại Hủy đơn vào `KhOrdersPage.jsx`.

### 3. Hai Kịch bản Hủy đơn & Công thức Phí hủy Chuẩn `BigInt` (`docs/03 §3`)
1. **Trường hợp 1 — Đơn tổng đang `'CHO_THANH_TOAN'` *(chưa có KDL con nào thanh toán, hoặc khách hủy khi toàn đơn chưa trả tiền)*:**
   - Lưu ý: Nếu là đơn đa KDL mà **1 KDL con đã `DA_THANH_TOAN` còn KDL con kia đang `CHO_THANH_TOAN`**, thì phần KDL đã thanh toán phải áp dụng kiểm tra 3 điều kiện & tính phí hủy của `DA_THANH_TOAN`, phần KDL chưa thanh toán thì phí hủy = `0đ`!
   - Với phần KDL đang `'CHO_THANH_TOAN'`: phí hủy = `0đ`, hoàn lại tồn vé `*_tonngay` và lượt voucher, ghi `'DA_HUY'`.
   - Tác vụ tự động `autoCancelExpiredUnpaidOrders`: đơn ở `'CHO_THANH_TOAN'` quá `24 giờ` kể từ `hd_kdl_thoidiemlap` mà chưa thanh toán được tự động hủy và hoàn tồn.
2. **Trường hợp 2 — Phần đơn KDL đang `'DA_THANH_TOAN'`:**
   - **Bắt buộc thỏa đủ 3 điều kiện cứng** (vi phạm 1 trong 3 → chặn `409 CONFLICT` nêu rõ lý do):
     - `(a)` **0 vé nào** trong toàn đơn đã được check-in (`ve_*_thoidiemcheckin IS NOT NULL`).
     - `(b)` `NOW() <= thoidiem_da_thanh_toan + pphd_kdl_thoigiandoi * 1 giờ` trên mọi KDL đã thanh toán trong đơn.
     - `(c)` `NOW() < MIN(ctlt_*_thoidiemdukien)` của toàn đơn.
   - **Công thức tính phí hủy cho từng KDL đã thanh toán (`BigInt` xu):**
     - Lấy 1 bản ghi `phuphihuydonkdl` của `kdl_ma` có `pphd_kdl_thoigian <= NOW()` gần nhất.
     - `pphdkdl_sotien = MIN(hdtkdl_tongtienthanhtoan, multiplyPercent(G_i, pphd_kdl_phantram))` (với $G_i = \text{tongtiendichvu}_i + \text{tongtiendiemthamquan}_i$).
     - `INSERT` vào `phuphi_hdkdl`.
     - Cập nhật `hoadonkdltheokdl`: **giữ nguyên `hdtkdl_tongtienthanhtoan` ban đầu** để lưu vết đối soát SePay; đặt `hdtkdl_tongtienphuphi = pphdkdl_sotien`; tính tỷ lệ chiết khấu bình quân của KDL đó trong đơn (hoặc `%` chiết khấu trên phí hủy) để cập nhật phí chiết khấu sàn trên phí hủy và `hdtkdl_tienkdlthucnhan = pphdkdl_sotien - chiec_khau_tren_phi_huy`; đặt `hdtkdl_tongtiengiamsan = 0` (đơn hủy không trả trợ giá Voucher Sàn). Cập nhật tổng `hd_kdl_tongtienphuphi` trên đơn cha.
     - Nếu tiền dư phải trả lại khách `tien_hoan = hdtkdl_tongtienthanhtoan - pphdkdl_sotien > 0`: bắt buộc khách đã chọn `(nhg_ma, ttnt_kh_sotaikhoan)` thuộc `thongtinnhantien_kh` của mình → tự động `INSERT` 1 phiếu `hoantien_kdl` (`ycxlsc_kdl_ma = NULL`, `ht_kdl_sotienhoan = tien_hoan`, `ht_kdl_nguoichuyen = 'KDL'`, `ht_kdl_trangthai = 'CHO_CHUYEN_TIEN'`, `ht_kdl_trangthaihoantien = FALSE`).
   - Hoàn tồn vé `*_tonngay`, xóa các vé `ve_*` chưa check-in của đơn hủy, ghi `'DA_HUY'`, gửi `notifyKh` & `notifyKdl`.
3. **Tự động Clone sẵn 1 Lịch trình nháp mới khi KH chủ động hủy:**
   - Giữ nguyên `lt_dadat = TRUE` trên lịch trình gốc của hóa đơn đã hủy; nếu khách hiện có `< 10` lịch trình mở thì tự động nhân bản toàn bộ chi tiết của đơn vừa hủy sang 1 `lichtrinh` mới (`lt_dadat = FALSE`, tên `"Đặt lại - <lt_ten>"`) để khách chỉnh sửa và đặt lại ngay!

---

## Gói `5B` — Báo Sự cố, Minh chứng Hoàn tiền Khách hàng + Khách Xác nhận / 72h & Tra cứu Tài khoản (`[KH-15]`, `[KDL-14]`, `[SAN-10..11]`)

### 1. Bảng SQL & Quy tắc Cặp Cột Trạng thái `hoantien_kdl` (**Bẫy #21**)
- `yeucauxulysuco_dtq`: `ycxlsc_kdl_ma` (`'YCSC'`), `ycxlsc_kdl_ten`, `ycxlsc_kdl_mota`, `ycxlsc_kdl_thoidiemlap`, `ycxlsc_kdl_trangthaixuly` (`BOOLEAN`), `ycxlsc_kdl_thoidiemxuly`, `hd_kdl_ma`, `kdl_ma`
- `minhchungsuco_ha_kdl`: `mcsc_kdl_ma` (`'MCSC'`), `mcsc_kdl_ten`, `mcsc_kdl_hinhanh`, `mcsc_kdl_mota`, `mcsc_kdl_thoidiem`, `ycxlsc_kdl_ma`
- `hoantien_kdl`: `ht_kdl_ma` (`'HTKDL'`), `ht_kdl_ten`, `ht_kdl_mota`, `ht_kdl_sotienhoan`, `ht_kdl_nguoichuyen` (`'KDL' | 'SAN'`), `ht_kdl_hinhanh`, `ht_kdl_ghichuchuyen`, `ht_kdl_thoidiemlap`, `ht_kdl_thoidiemchuyen`, `ht_kdl_thoidiemhoantien`, **`ht_kdl_trangthai`**, **`ht_kdl_trangthaihoantien`**, `ht_kdl_lydokhieunai`, `hd_kdl_ma`, `kdl_ma`, `kh_ma`, `nhg_ma`, `ttnt_kh_sotaikhoan`, `ycxlsc_kdl_ma`
  - **Bất biến:** Hoàn tiền khách hàng **TUYỆT ĐỐI KHÔNG dùng SePay**! Luôn đồng bộ `ht_kdl_trangthaihoantien = (ht_kdl_trangthai === 'DA_HOAN_TIEN')`.

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/common/incidentRefundValidator.js`
  - `backend/src/models/common/incidentModel.js` & `refundModel.js` (≤ 140 dòng/file)
  - `backend/src/models/san/sanAccountLookupModel.js` (`[SAN-11]` tra cứu KH & KDL — ≤ 120 dòng)
  - `backend/src/services/common/incidentRefundService.js` (bao gồm cả hàm `autoConfirmRefundsAfter72Hours` — ≤ 180 dòng)
  - `backend/src/services/san/sanAccountLookupService.js` (≤ 120 dòng)
  - Controllers & Routes cho 3 nhánh:
    - `KH` (`/api/kh/su-co`, `/api/kh/hoan-tien/:htToken/xac-nhan`, `/api/kh/hoan-tien/:htToken/khieu-nai`)
    - `KDL` (`/api/kdl/hoan-tien`, `POST /api/kdl/hoan-tien/:htMa/minh-chung` kèm upload ảnh biên lai)
    - `SAN` (`/api/san/su-co`, `/api/san/hoan-tien`, `POST /api/san/hoan-tien/:htMa/minh-chung`, `POST /api/san/hoan-tien/:htMa/phan-xu`, và `/api/san/tai-khoan` cho `[SAN-11]`)
  - `backend/tests/slice_5B.test.js`
- **Frontend:**
  - `frontend/src/services/kh/khIncidentRefundService.js`, `frontend/src/services/san/sanIncidentService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useIncidentRefund.js` & `useSanAccounts.js` (≤ 120 dòng/file)
  - `frontend/src/components/common/RefundVietQrProofModal.jsx` (dùng chung cho KDL & Admin Sàn: tự động dựng ảnh **VietQR** từ `thongtinnhantien_kh` của khách với số tiền `ht_kdl_sotienhoan` để người chuyển quét bằng app ngân hàng, sau đó tải lên ảnh biên lai `ht_kdl_hinhanh` + nhập ghi chú/mã giao dịch `ht_kdl_ghichuchuyen` — ≤ 150 dòng)
  - `frontend/src/components/kh/CustomerRefundConfirmCard.jsx` (hiển thị ảnh minh chứng chuyển tiền cho khách xem rõ + 2 nút: **"Xác nhận đã nhận tiền"** màu xanh lá & **"Khiếu nại chưa nhận được tiền"** màu cam/đỏ — ≤ 150 dòng)
  - `frontend/src/components/kh/ReportIncidentModal.jsx` (≤ 150 dòng)
  - `frontend/src/pages/admin/SanSuCoHoanTienPage.jsx` (`/admin/su-co-hoan-tien`) & `SanTaiKhoanLookupPage.jsx` (`/admin/tai-khoan`) (≤ 300 dòng/file)
  - Cập nhật `AdminRoutes.jsx` (`su-co-hoan-tien`, `tai-khoan`), nhúng tab/khối Phiếu hoàn tiền vào `KdlOrdersCheckinPage.jsx` và `KhOrdersPage.jsx`.

### 3. Máy Trạng thái 4 Bước của `hoantien_kdl` (Không được thiếu bước nào)
1. **Khởi tạo (`'CHO_CHUYEN_TIEN'`, `trangthaihoantien = FALSE`):**
   - Do hủy đơn `DA_THANH_TOAN` có tiền thừa ở Gói `5A` (`ycxlsc_kdl_ma = NULL`), **hoặc** do KH gửi báo cáo sự cố trên phần đơn KDL đang `'DA_THANH_TOAN'` hoặc `'HOAN_THANH'` (kèm `>= 1` ảnh `minhchungsuco_ha_kdl` và tài khoản nhận tiền `thongtinnhantien_kh`) và được Admin Sàn duyệt chấp thuận mức tiền hoàn `0 < ht_kdl_sotienhoan <= hdtkdl_tongtienthanhtoan`.
2. **Người chuyển lưu minh chứng (`'CHO_CHUYEN_TIEN'` hoặc `'KHIEU_NAI_CHUA_NHAN'` → `'CHO_KHACH_XAC_NHAN'`):**
   - KDL (`ht_kdl_nguoichuyen = 'KDL'`) hoặc Admin Sàn chuyển thay (`ht_kdl_nguoichuyen = 'SAN'`) tải ảnh biên lai `ht_kdl_hinhanh` (bắt buộc có file ảnh!) + `ht_kdl_ghichuchuyen`, ghi `ht_kdl_thoidiemchuyen = NOW()` → bắn `notifyKh`.
3. **Khách hàng phản hồi (hoặc Tự chốt sau 72 giờ):**
   - Khách bấm **"Xác nhận đã nhận tiền"** → `ht_kdl_trangthai = 'DA_HOAN_TIEN'`, `ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()`, bắn `notifyKdl` & `notifySan`.
   - Khách bấm **"Khiếu nại chưa nhận được tiền"** (bắt buộc nhập `ht_kdl_lydokhieunai`) → `ht_kdl_trangthai = 'KHIEU_NAI_CHUA_NHAN'`, bắn `notifySan` & `notifyKdl`.
   - Hàm `autoConfirmRefundsAfter72Hours`: mọi phiếu đang ở `'CHO_KHACH_XAC_NHAN'` mà `NOW() >= ht_kdl_thoidiemchuyen + INTERVAL '72 hours'` tự động chuyển sang `'DA_HOAN_TIEN'` (`ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()`).
4. **Admin Sàn phân xử khiếu nại (`'KHIEU_NAI_CHUA_NHAN'`):**
   - Hoặc yêu cầu KDL chuyển lại / cập nhật lại ảnh biên lai mới (về `'CHO_KHACH_XAC_NHAN'`), hoặc nếu biên lai ngân hàng hợp lệ 100% thì Sàn chốt `'DA_HOAN_TIEN'`.

---

## Gói `5C` — Quyết toán 2 Chiều Tự động qua SePay (`[KDL-19]`, `[SAN-15]`, `[SAN-09]`)

### 1. Bảng SQL & Quy ước Ngoại lệ Hiển thị Mã Nội dung SePay (`AGENTS.md §3.1`)
- `phieutattoanphisan`: **`pttps_ma`** (`'PTTPS'` — **ĐƯỢC HIỂN THỊ LÀM MÃ NỘI DUNG VIETQR SEPAY!**), `pttps_thoidiemtao`, `pttps_tongtien`, `pttps_trangthai` (`BOOLEAN DEFAULT FALSE`), `pttps_thoidiemthanhtoan`, `pttps_ghichu`, `kdl_ma`, `nhg_ma`, `stmdtdl_ma`, `ttnt_stmdtdl_sotaikhoan`
- `phieutrogiagiamgiasan`: **`pttg_ma`** (`'PTTG'` — **ĐƯỢC HIỂN THỊ LÀM MÃ NỘI DUNG VIETQR SEPAY!**), `pttg_thoidiemtao`, `pttg_tongtien`, `pttg_trangthai` (`BOOLEAN DEFAULT FALSE`), `pttg_thoidiemthanhtoan`, `pttg_ghichu`, `stmdtdl_ma`, `kdl_ma`, `nhg_ma`, `ttnt_kdl_sotaikhoan`
- Gắn FK `hoadonkdltheokdl.pttps_ma` và `hoadonkdltheokdl.pttg_ma` cho các dòng hóa đơn con được gom vào phiếu!

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/common/settlementModel.js` (≤ 140 dòng)
  - `backend/src/services/common/settlementService.js` (≤ 180 dòng)
  - Hoàn thiện 2 nhánh khớp mã `PTTPS...` và `PTTG...` trong `backend/src/services/common/sepayWebhookService.js` (đã tạo ở Gói `4C`) + hỗ trợ nút giả lập SePay Dev cho `PTTPS` & `PTTG` khi `NODE_ENV !== 'production'`.
  - Controllers & Routes: `/api/kdl/tat-toan-phi-san` (`KDL`) và `/api/san/tro-gia-kdl` (`SAN`).
  - `backend/tests/slice_5C.test.js`
- **Frontend:**
  - `frontend/src/services/kdl/kdlSettlementService.js` & `frontend/src/services/san/sanSubsidyService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useKdlSettlement.js` & `useSanSubsidy.js` (≤ 120 dòng/file)
  - `frontend/src/pages/kdl/KdlTatToanPhiSanPage.jsx` (`/kdl/tat-toan-phi-san`) & `frontend/src/pages/admin/SanTroGiaKdlPage.jsx` (`/admin/tro-gia-kdl`) (≤ 300 dòng/file)
  - Cập nhật `KdlRoutes.jsx` (`tat-toan-phi-san`) và `AdminRoutes.jsx` (`tro-gia-kdl`).

### 3. Quy tắc Gom Đơn & Đối soát SePay 2 Chiều
1. **Chiều 1 — KDL tất toán phí chiết khấu Sàn cho Sàn (`phieutattoanphisan`):**
   - Điều kiện dòng `hoadonkdltheokdl` đủ điều kiện đưa vào phiếu: thuộc `req.auth.kdl_ma`, `pttps_ma IS NULL`, tổng phí chiết khấu `(hdtkdl_tongtienchieckhaudv + hdtkdl_tongtienchieckhaudtq) > 0`, trạng thái đơn KDL đã đạt `'HOAN_THANH'` (hoặc `'DA_HUY'` có thu phí hủy), và không còn sự cố nào chưa xử lý (`ycxlsc_kdl_trangthaixuly = FALSE`).
   - Lấy tài khoản nhận tiền SePay mặc định của Sàn (`thongtinnhantien_stmdtdl` có `ttnt_stmdtdl_macdinh = TRUE AND ttnt_stmdtdl_webhook_secret IS NOT NULL`).
   - Tạo `phieutattoanphisan` với `pttps_tongtien = SUM(chieckhau)` (`BigInt` xu), cập nhật `hoadonkdltheokdl.pttps_ma = pttps_ma`, hiển thị **VietQR** chuyển vào STK Sàn kèm nội dung `pttps_ma`.
   - Khi SePay bắn Webhook tiền vào STK Sàn khớp `pttps_ma` và `sotien >= pttps_tongtien` → tự động cập nhật `pttps_trangthai = TRUE`, `pttps_thoidiemthanhtoan = NOW()`, bắn `notifyKdl` & `notifySan`.
2. **Chiều 2 — Admin Sàn chuyển trả tiền trợ giá Voucher Sàn cho KDL (`phieutrogiagiamgiasan`):**
   - Điều kiện dòng `hoadonkdltheokdl`: thuộc cùng 1 `kdl_ma` được chọn, `pttg_ma IS NULL`, `hdtkdl_tongtiengiamsan > 0`, trạng thái đơn KDL đã đạt **`'HOAN_THANH'`**.
   - Lấy tài khoản nhận tiền SePay mặc định của KDL đó (`thongtinnhantien_kdl` có `ttnt_kdl_macdinh = TRUE`).
   - Tạo `phieutrogiagiamgiasan` với `pttg_tongtien = SUM(hdtkdl_tongtiengiamsan)`, cập nhật `hoadonkdltheokdl.pttg_ma = pttg_ma`, hiển thị **VietQR** chuyển vào STK KDL kèm nội dung `pttg_ma`.
   - Khi SePay bắn Webhook tiền vào STK KDL khớp `pttg_ma` và `sotien >= pttg_tongtien` → tự động cập nhật `pttg_trangthai = TRUE`, `pttg_thoidiemthanhtoan = NOW()`, bắn `notifyKdl` & `notifySan`.
