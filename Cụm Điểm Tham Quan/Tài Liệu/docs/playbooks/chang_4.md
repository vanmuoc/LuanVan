# Playbook Chặng 4 — Lịch trình, Đặt đơn Đa KDL, Thanh toán VietQR Realtime (SePay) & Vé Check-in (`4A → 4D`)

> **Bắt buộc đọc trước:** `AGENTS.md`, `docs/03_seed_enums_formulas.md` (§2–§3) và `docs/09_handover_state_and_traps.md` (đặc biệt **Bẫy SQL #6, #18, #19, #20**).
> **Thứ tự phụ thuộc:** `4A` có thể làm ngay sau `2D` (song song với Chặng 3). Sau đó làm tuần tự `4B → 4C → 4D`.

---

## Gói `4A` — Giỏ Lịch trình Đa KDL & Nhân bản Lịch trình (`[KH-09]`, `[KH-10]`, `[KH-12]`)

### 1. Bảng SQL & Cảnh báo Bẫy Khóa Ghép 5 Cột (**Bẫy #18**)
- `lichtrinh`: `lt_ma` (`'LT'`), `lt_ten`, `lt_mota`, `lt_ngaybatdau` (`DATE`), `lt_ngayketthuc` (`DATE`), `lt_thoidiemtao`, `lt_thoidiemcapnhat`, `lt_dadat` (`BOOLEAN DEFAULT FALSE`), `kh_ma`
- `chitietlichtrinh_dtq`:
  - **`PK = (dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien)`** *(chú ý `dtq_ma` đứng trước `dtv_ma`!)*
  - Cột: `ctlt_dtq_soluong` (`INT > 0`), `ctlt_dtq_dongia`, `ctlt_dtq_thanhtien`, `ctlt_dtq_tongtienchieckhau`, `ctlt_dtq_ghichu`, `ctlt_dtq_thoidiemdukien` (`TIMESTAMPTZ`), `dtq_ma`, `dtv_ma`, `lt_ma`, `kgpvkdl_ma`
- `chitietlichtrinh_dvkdl`:
  - **`PK = (dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien)`** *(chú ý `dtv_ma` đứng trước `dvkdl_ma`!)*
  - Cột: `ctlt_dvkdl_soluong` (`INT > 0`), `ctlt_dvkdl_dongia`, `ctlt_dvkdl_ghichu`, `ctlt_dvkdl_thanhtien`, `ctlt_dvkdl_tongtienchieckhau`, `ctlt_dvkdl_thoidiemdukien` (`TIMESTAMPTZ`), `dtv_ma`, `dvkdl_ma`, `lt_ma`, `kgpvkdl_ma`

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/kh/khItineraryValidator.js`
  - `backend/src/models/kh/lichTrinhModel.js` & `chiTietLichTrinhModel.js` (≤ 140 dòng/file)
  - `backend/src/services/kh/lichTrinhService.js` (≤ 180 dòng; nếu thêm phần clone dài thì tách `lichTrinhCloneService.js`)
  - `backend/src/controllers/kh/lichTrinhController.js` (≤ 70 dòng)
  - `backend/src/routes/kh/khItineraryRoutes.js` (≤ 40 dòng) → nối vào `khProtectedRoutes` (`/api/kh/lich-trinh`)
  - `backend/tests/slice_4A.test.js`
- **Frontend:**
  - `frontend/src/services/kh/khItineraryService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useKhItinerary.js` (≤ 120 dòng)
  - `frontend/src/components/kh/AddToItineraryModal.jsx` (nhúng vào `DichVuDetailPage.jsx` & `DtqDetailPage.jsx`), `ItineraryGroupByKdlCard.jsx` (gom các mục trong lịch trình theo từng Khu du lịch, tên KDL/DV/DTQ bọc `<EntityNewTabLink />` — ≤ 150 dòng/file)
  - `frontend/src/pages/kh/KhItineraryPage.jsx` (`/lich-trinh` — ≤ 300 dòng)
  - Cập nhật `KhRoutes.jsx` thay `/lich-trinh`.

### 3. Quy tắc Nghiệp vụ & Biên Bắt buộc
1. **Giới hạn 10 lịch trình mở:** Mỗi `kh_ma` chỉ được có tối đa **10** bản ghi `lichtrinh` có `lt_dadat = FALSE`. Vượt 10 → `422 VALIDATION_ERROR`.
2. **Khóa bất biến khi `lt_dadat = TRUE` (`AGENTS.md §3.5`):** Mọi thao tác sửa/xóa `lichtrinh` hoặc thêm/sửa/xóa `chitietlichtrinh_*` trên lịch trình có `lt_dadat = TRUE` bắt buộc bị chặn `409 CONFLICT`.
3. **6 Kiểm tra khi Thêm/Sửa chi tiết vào lịch trình nháp:**
   - Sản phẩm đang ở trạng thái duyệt `'DA_DUYET'`.
   - Cặp `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_dvkdl`/`khunggio_dtq` và `kgpvkdl_trangthai = TRUE`.
   - Giờ của `thoidiemdukien` (tính theo múi giờ `Asia/Ho_Chi_Minh`) phải nằm trong đoạn `[kgpvkdl_batdau, kgpvkdl_ketthuc]` và `thoidiemdukien > NOW()`.
   - Ngày `ngay = DATE(thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')` phải đã được KDL mở dòng `dvkdl_tonngay` / `dtq_tonngay` cho `(dtv_ma, kgpvkdl_ma, ngay)` với `soluongton >= soluong` (kiểm tra tồn sơ bộ sớm, lúc này **chưa trừ tồn** và **chưa sinh vé**!).
   - Tính tạm bằng `money.js`: lấy đơn giá mới nhất từ `gia_dvkdl` / `giathamquan` (`ORDER BY *_thoidiem DESC LIMIT 1`), `%` chiết khấu mới nhất từ `phichieckhausan` của ngành lá `ndv_ma` → tính `thanhtien = soluong * dongia` và `tongtienchieckhau = multiplyPercent(thanhtien, pcks_phantram)`.
   - Sau mỗi thay đổi chi tiết: tự động cập nhật `lt_ngaybatdau = MIN(ngay)`, `lt_ngayketthuc = MAX(ngay)`, `lt_thoidiemcapnhat = NOW()` trên `lichtrinh`.
4. **Nhân bản (Clone) lịch trình cũ (`POST /api/kh/lich-trinh/:ltToken/nhan-ban` — `[KH-12]`):**
   - Cho phép clone từ một lịch trình cũ (`lt_dadat = TRUE` hoặc `FALSE`) sang 1 lịch trình mở mới (`lt_dadat = FALSE`), tịnh tiến ngày dự kiến theo `ngay_bat_dau_moi` do khách chọn (chỉ giữ lại các mục còn `DA_DUYET` và có giá; trả danh sách mục nào bị bỏ qua do ngừng bán/chưa mở tồn để thông báo rõ cho khách).

---

## Gói `4B` — Engine Đặt đơn Đa KDL Chống Oversell/Deadlock & Áp Voucher Kép (`[KH-11]`, `[KH-13]`)

### 1. Bảng SQL & Công thức Tiền Chuẩn `BigInt` (`docs/03 §3`)
- Bảng ghi: `hoadonkhudulich`, `hoadonkdltheokdl`, `chitiettrangthai_hdkdl`, `chitiettrangthai_hdkdl_theokdl`, cập nhật `dvkdl_tonngay`, `dtq_tonngay`, `magiamgiakhudulich`, `magiamgiasan`, `dichvu_kdl.dvkdl_luotmua`, `diem_tham_quan.dtq_luotmua`, `lichtrinh.lt_dadat = TRUE`, và (riêng trường hợp phần KDL có `tongtienthanhtoan = 0`) sinh ngay `ve_dv_kdl` / `ve_dtq_kdl`!
- **Chú ý chính tả cột chiết khấu (**Bẫy #19**):** `hd_kdl_tongtienchieckhaudv`, `hd_kdl_tongtienchieckhaudtq`, `hdtkdl_tongtienchieckhaudv`, `hdtkdl_tongtienchieckhaudtq`.

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/kh/khCheckoutValidator.js`
  - `backend/src/models/kh/checkoutLockModel.js` (chuyên thực hiện `SELECT ... FOR UPDATE` đúng thứ tự khóa tăng dần & trừ tồn — ≤ 140 dòng)
  - `backend/src/models/kh/hoaDonKhModel.js` (tạo & truy vấn `hoadonkhudulich`, `hoadonkdltheokdl`, lịch sử trạng thái, vé — ≤ 140 dòng)
  - `backend/src/services/kh/orderPricingHelper.js` (thuần hàm tính tiền `BigInt` tách riêng để unit test độc lập 100% không cần DB! — ≤ 120 dòng)
  - `backend/src/services/kh/ticketIssueHelper.js` (hàm dùng chung sinh `ctlt_*_soluong` vé vào `ve_dv_kdl` & `ve_dtq_kdl` cho 1 `(hd_kdl_ma, kdl_ma)` — dùng ở cả đơn `0đ` Gói `4B` và SePay Webhook Gói `4C`! — ≤ 90 dòng)
  - `backend/src/services/kh/khCheckoutService.js` (transaction đặt đơn — ≤ 180 dòng)
  - `backend/src/controllers/kh/khOrderController.js` (≤ 70 dòng)
  - `backend/src/routes/kh/khOrderRoutes.js` (≤ 40 dòng) → nối vào `khProtectedRoutes` (`/api/kh/don-hang`)
  - `backend/tests/slice_4B.test.js`
- **Frontend:**
  - `frontend/src/services/kh/khOrderService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useKhCheckout.js` & `useKhOrders.js` (≤ 120 dòng/file)
  - `frontend/src/components/kh/CheckoutVoucherSummaryModal.jsx` & `OrderSubKdlCard.jsx` (≤ 150 dòng/file)
  - `frontend/src/pages/kh/KhOrdersPage.jsx` (`/tai-khoan/don-hang` — danh sách & chi tiết đơn hàng của KH — ≤ 300 dòng)
  - Cập nhật `KhRoutes.jsx` thay `/tai-khoan/don-hang` và nối nút **"Xem trước ưu đãi & Đặt đơn"** trên `KhItineraryPage.jsx`.

### 3. Thuật toán Transaction Đặt đơn 9 Bước (Bắt buộc đúng thứ tự)
Chạy trọn trong `withTransaction(async (client) => { ... })`:
1. **Khóa lịch trình & Chặn đơn treo:** `SELECT * FROM lichtrinh WHERE lt_ma = $1 AND kh_ma = $2 FOR UPDATE`. Kiểm tra `lt_dadat === false`, tổng số chi tiết `>= 1`. Kiểm tra khách **không có** `hoadonkhudulich` nào khác có trạng thái mới nhất trong `('CHO_THANH_TOAN', 'DA_THANH_TOAN')` (nếu có → `409 CONFLICT`: *"Bạn đang có đơn hàng chưa hoàn tất, vui lòng hoàn thành hoặc hủy đơn cũ trước khi đặt đơn mới"*).
2. **Kiểm tra tài khoản nhận tiền SePay mặc định của mọi KDL trong giỏ:** Mỗi `kdl_ma` xuất hiện trong lịch trình phải có `thongtinnhantien_kdl` (`ttnt_kdl_macdinh = TRUE AND ttnt_kdl_webhook_secret IS NOT NULL`).
3. **Khóa dòng Tồn vé theo thứ tự tăng dần chống Deadlock (`AGENTS.md §3.6`):**
   - Sắp xếp danh sách khóa DTQ tăng dần theo `${dtq_ma}|${dtv_ma}|${kgpvkdl_ma}|${ngay}` rồi `SELECT ... FROM dtq_tonngay ... FOR UPDATE`.
   - Sắp xếp danh sách khóa DV tăng dần theo `${dtv_ma}|${dvkdl_ma}|${kgpvkdl_ma}|${ngay}` rồi `SELECT ... FROM dvkdl_tonngay ... FOR UPDATE`.
   - Cộng gộp số lượng nếu cùng khóa xuất hiện ở nhiều thời điểm trong cùng ngày; nếu `soluongton < tong_soluong_can` → ném `409 CONFLICT` báo rõ tên sản phẩm & ngày hết vé.
4. **Khóa dòng Voucher theo thứ tự tăng dần:**
   - Sắp xếp các `mgg_kdl_ma` (tối đa 1 mã/KDL) tăng dần → `SELECT ... FROM magiamgiakhudulich WHERE mgg_kdl_ma = $1 FOR UPDATE` (kiểm tra thuộc đúng `kdl_ma`, `mgg_kdl_trangthai = TRUE`, trong hạn `thoigianbatdau..thoigianketthuc`, `mgg_kdl_soluongconlai > 0`).
   - Nếu có `mgg_san_ma` → `SELECT ... FROM magiamgiasan WHERE mgg_san_ma = $1 FOR UPDATE` (kiểm tra `trangthai = TRUE`, trong hạn, `soluongconlai > 0`, `G_tong >= COALESCE(mgg_san_giatridontoithieu, 0)`).
5. **Chốt Snapshot Giá & Tính tiền bằng `orderPricingHelper.js` (`BigInt` xu):**
   - Cập nhật lại `dongia`, `thanhtien`, `tongtienchieckhau` mới nhất vào `chitietlichtrinh_dtq` & `chitietlichtrinh_dvkdl`.
   - Với từng KDL $i$: $G_i = \text{tongtiendichvu}_i + \text{tongtiendiemthamquan}_i$.
   - `giam_kdl_i = MIN(G_i, multiplyPercent(G_i, mgg_kdl_phantram), sotiengiamtoidamoilan ?? G_i)`.
   - Phân bổ Giảm Sàn: tổng giảm sàn chuẩn $S_{\text{chuẩn}} = \text{multiplyPercent}(G_{\text{tổng}}, \text{mgg\_san\_phantramgiam})$. Với từng KDL $i$ (trừ KDL cuối): $s_i = \min(G_i - \text{giam\_kdl}_i, \text{multiplyPercent}(G_i, \text{mgg\_san\_phantramgiam}))$; dòng KDL cuối nhận phần còn lại $\min(G_{\text{cuối}} - \text{giam\_kdl}_{\text{cuối}}, S_{\text{chuẩn}} - \sum_{j < \text{cuối}} s_j)$ để không lệch 1 xu làm tròn!
   - `hdtkdl_tongtienthanhtoan = maxZero(G_i - giam_kdl_i - giam_san_i)`.
   - `hdtkdl_tienkdlthucnhan = maxZero(G_i - giam_kdl_i - (chieckhaudv_i + chieckhaudtq_i))` *(Sàn chịu chi phí Voucher Sàn!)*.
6. **Ghi Hóa đơn cha & Hóa đơn con theo từng KDL:**
   - Sinh `hd_kdl_ma = nextCode('HD', 'hoadonkhudulich', 'hd_kdl_ma')`, `pttt_ma = 'THANH_TOAN_QR'`, các cột tổng bằng `SUM(...)` các KDL con.
   - Với mỗi KDL con: sinh mã đối soát duy nhất **`hdtkdl_madoisoat = nextCode('HDKDL', 'hoadonkdltheokdl', 'hdtkdl_madoisoat', 6, client)`** (chuỗi chữ+số không dấu cách, ví dụ `HDKDL000001` — SePay quét nội dung chuyển khoản cực nhạy!).
7. **Trừ tồn vé, trừ `soluongconlai` voucher, cộng `*_luotmua`, khóa `lichtrinh.lt_dadat = TRUE`.**
8. **Ghi trạng thái khởi tạo & Xử lý tự động đơn `0đ`:**
   - Với KDL con có `hdtkdl_tongtienthanhtoan > 0`: ghi `'CHO_THANH_TOAN'` vào `chitiettrangthai_hdkdl_theokdl` (**chưa sinh vé**).
   - Với KDL con có `hdtkdl_tongtienthanhtoan === 0` (voucher giảm 100%): ghi `'CHO_THANH_TOAN'` rồi ghi tiếp **`'DA_THANH_TOAN'`** (`thoidiem + 1ms`) và gọi ngay `ticketIssueHelper.issueTicketsForSubOrder(hd_kdl_ma, kdl_ma, client)` để phát hành vé ngay lập tức!
   - Nếu **tất cả** KDL con đều đã `'DA_THANH_TOAN'` (toàn đơn `0đ`) → ghi `'CHO_THANH_TOAN'` rồi `'DA_THANH_TOAN'` cho `chitiettrangthai_hdkdl`; ngược lại ghi `'CHO_THANH_TOAN'`.
9. **Gửi `notifyKh` và `notifyKdl` cho từng KDL trong đơn.**

---

## Gói `4C` — Thanh toán Nhiều Thẻ VietQR Realtime, SePay Webhook Tiền vào & Giám sát Sàn (`[KH-11]`, `[SAN-09]`)

### 1. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/common/sepayWebhookModel.js` (`giaodich_sepay` + tra cứu tài khoản nhận tiền theo `:webhookToken` trên cả `thongtinnhantien_kdl` và `thongtinnhantien_stmdtdl` — ≤ 140 dòng)
  - `backend/src/services/common/sepayWebhookService.js` (xử lý chung 3 luồng tiền vào `'IN'`: khớp `HDKDL...` của khách trả KDL, và chừa sẵn nhánh khớp `PTTPS...` cho Gói `5C` tất toán phí sàn & `PTTG...` cho Gói `5C` trả trợ giá Sàn! — ≤ 180 dòng)
  - `backend/src/controllers/common/sepayWebhookController.js` (≤ 70 dòng)
  - `backend/src/routes/common/sepayWebhookRoutes.js` (≤ 40 dòng) → mount công khai tại `/api/public/webhooks/sepay` trong `backend/src/routes/index.js` + endpoint giả lập `POST /api/kh/don-hang/dev-simulate-sepay` (chỉ mở khi `env.NODE_ENV !== 'production'`!)
  - `backend/src/models/san/sanInvoiceMonitorModel.js`, `sanInvoiceMonitorService.js`, `sanInvoiceMonitorController.js` → nối vào `sanRoutes.js` (`/api/san/hoa-don`) cho màn `[SAN-09]`
  - `backend/tests/slice_4C.test.js`
- **Frontend:**
  - `frontend/src/components/kh/MultiKdlVietQrPaymentModal.jsx` (hiển thị đồng thời từng Thẻ QR VietQR cho từng KDL đang `CHO_THANH_TOAN`, tự động polling mỗi `4 giây` trạng thái đơn + nút **"Giả lập SePay xác nhận thanh toán (Dev)"** khi môi trường dev — ≤ 150 dòng)
  - `frontend/src/pages/admin/SanHoaDonSePayPage.jsx` (`/admin/hoa-don` — 2 tab: Giám sát Hóa đơn toàn sàn & Nhật ký đối soát `giaodich_sepay` — ≤ 300 dòng)
  - Cập nhật `AdminRoutes.jsx` thay `hoa-don`.

### 2. Quy tắc Xác thực & Chống Trùng SePay Webhook (`POST /api/public/webhooks/sepay/:webhookToken`)
1. **Xác thực Secret riêng của từng tài khoản:**
   - Tra `:webhookToken` trong `thongtinnhantien_kdl` (`ttnt_kdl_webhook_token`) hoặc `thongtinnhantien_stmdtdl` (`ttnt_stmdtdl_webhook_token`). Không thấy → `404`.
   - Đọc header `Authorization` (SePay gửi định dạng `Apikey <SECRET>` hoặc `Bearer <SECRET>`). So sánh hằng thời gian (`crypto.timingSafeEqual`) với `*_webhook_secret` đã lưu của đúng tài khoản đó. Sai hoặc chưa lưu secret → `401 UNAUTHORIZED`.
2. **Idempotency tuyệt đối trên `gdsp_sepay_id`:**
   - Lấy `sepayId = String(payload.id)`. Nếu đã tồn tại trong `giaodich_sepay.gdsp_sepay_id` → trả ngay `200 OK { duplicated: true }` (không xử lý lại!).
3. **Bóc tách mã đối soát & Khớp tiền:**
   - Chỉ đối soát khi `transferType?.toUpperCase() === 'IN'`.
   - Dùng Regex `/\b(HDKDL\d{6,}|PTTPS\d{6,}|PTTG\d{6,})\b/i` quét trên `payload.content` (hoặc `payload.code`).
   - Ghi bản ghi `giaodich_sepay` trước/trong transaction; nếu khớp mã `HDKDL...` thuộc đúng `kdl_ma` & số tài khoản của `:webhookToken`, đơn KDL đang `'CHO_THANH_TOAN'` và `toCents(transferAmount) >= toCents(hdtkdl_tongtienthanhtoan)`:
     - Ghi `'DA_THANH_TOAN'` vào `chitiettrangthai_hdkdl_theokdl`.
     - Gọi `ticketIssueHelper.issueTicketsForSubOrder(hd_kdl_ma, kdl_ma, client)` sinh đủ vé điện tử `ve_dv_kdl` & `ve_dtq_kdl`!
     - Kiểm tra nếu toàn bộ KDL con của `hd_kdl_ma` đều đã `'DA_THANH_TOAN'` → ghi `'DA_THANH_TOAN'` lên `chitiettrangthai_hdkdl`.
     - Đánh dấu `gdsp_dakhop = TRUE`, gửi `notifyKh` & `notifyKdl`.
   - **Ngoại lệ hiển thị mã trên UI (`AGENTS.md §3.1`):** `hdtkdl_madoisoat` **ĐƯỢC PHÉP HIỂN THỊ RÕ** kèm nút `Copy` trên Thẻ thanh toán VietQR và màn đối soát để khách chuyển khoản chính xác.

---

## Gói `4D` — Xuất trình Vé Điện tử Mobile & Soát Vé Check-in KDL (`[KH-19]`, `[KDL-14]`)

### 1. Bảng SQL & Quy ước Ngoại lệ Hiển thị Mã Vé (`AGENTS.md §3.1`)
- `ve_dv_kdl`: **`ve_dv_kdl_ma`** *(ĐƯỢC HIỂN THỊ + TẠO QR TRÊN UI!)*, `ve_dv_kdl_thoidiemcheckin`, `ve_dv_kdl_ghichucheckin`, `dtv_ma`, `dvkdl_ma`, `lt_ma`, `kgpvkdl_ma`, `ctlt_dvkdl_thoidiemdukien`
- `ve_dtq_kdl`: **`ve_dtq_kdl_ma`** *(ĐƯỢC HIỂN THỊ + TẠO QR TRÊN UI!)*, `ve_dtq_kdl_thoidiemcheckin`, `ve_dtq_kdl_ghichucheckin`, `dtq_ma`, `dtv_ma`, `lt_ma`, `kgpvkdl_ma`, `ctlt_dtq_thoidiemdukien`

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/kdl/kdlOrderCheckinModel.js` (danh sách đơn thuộc KDL, danh sách vé theo đơn, tra cứu vé theo mã `ve_*_ma`, cập nhật check-in / hoàn tác check-in — ≤ 140 dòng)
  - `backend/src/services/kdl/kdlOrderCheckinService.js` (bao gồm cả hàm tự động chốt `'HOAN_THANH'` khi 100% vé đã check-in VÀ hàm quét tự chốt `'HOAN_THANH'` cho các đơn đã qua giờ kết thúc ca phục vụ cuối cùng của KDL! — ≤ 180 dòng)
  - `backend/src/controllers/kdl/kdlOrderCheckinController.js` (≤ 70 dòng)
  - `backend/src/routes/kdl/kdlOrderRoutes.js` (≤ 40 dòng) → nối vào `khuDuLichRoutes.js` (`/api/kdl/don-hang`)
  - Mở thêm `GET /api/kh/ve-cua-toi` trong `khOrderController.js` / `khOrderRoutes.js` trả danh sách vé sắp đi / hôm nay / đã sử dụng của khách hàng.
  - `backend/tests/slice_4D.test.js`
- **Frontend:**
  - *Lưu ý thư viện tạo/quét QR:* Không cần cài package nặng dễ lỗi sandbox — tạo ảnh/SVG QR ngay ở client hoặc thẻ `<canvas>` / Web API `BarcodeDetector` kết hợp fallback nhập/dán mã vé nhanh (hoặc nếu cài thư viện nhẹ thì kiểm tra `package.json` trước).
  - `frontend/src/services/kdl/kdlOrderService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useKhTickets.js` & `useKdlOrders.js` (≤ 120 dòng/file)
  - `frontend/src/components/kh/MobileTicketPassCard.jsx` (thẻ vé điện tử tối ưu màn hình điện thoại độ sáng cao, chữ mã vé `VEDV...` / `VEDTQ...` rõ nét, vuốt ngang chuyển từng vé trong đoàn — ≤ 150 dòng)
  - `frontend/src/components/kdl/QrCameraScannerModal.jsx` & `KdlTicketCheckinTable.jsx` (quét Camera trình duyệt + ô nhập mã vé tức thì + tích chọn nhiều vé check-in 1 lượt kèm ghi chú — ≤ 150 dòng/file)
  - `frontend/src/pages/kh/KhMyTicketsPage.jsx` (`/tai-khoan/ve-cua-toi`) & `frontend/src/pages/kdl/KdlOrdersCheckinPage.jsx` (`/kdl/don-hang`) (≤ 300 dòng/file)
  - Cập nhật `KhRoutes.jsx` (`/tai-khoan/ve-cua-toi`) và `KdlRoutes.jsx` (`don-hang`).

### 3. Quy tắc Check-in & Tự động Kích hoạt `HOAN_THANH` (`docs/02` Luồng 3.5)
1. **Điều kiện được phép Check-in vé:**
   - Vé phải thuộc đúng `kdl_ma = req.auth.kdl_ma` (kiểm tra chéo qua `chitietlichtrinh_*` → `dichvu_kdl`/`diem_tham_quan` → danh mục cha → `kdl_ma`; sai ném `403 FORBIDDEN`).
   - Trạng thái hiện tại của `hoadonkdltheokdl` phải là **`'DA_THANH_TOAN'`**.
   - Đúng ngày sử dụng: `CURRENT_DATE (Asia/Ho_Chi_Minh) === DATE(ctlt_*_thoidiemdukien AT TIME ZONE 'Asia/Ho_Chi_Minh')` (cho phép đến lệch ca/khung giờ trong cùng ngày đó và ghi vào `ve_*_ghichucheckin`, nhưng khác ngày thì chặn `422 VALIDATION_ERROR`).
2. **Check-in lẻ, Check-in hàng loạt & Hoàn tác bấm nhầm:**
   - Hỗ trợ mảng `ve_ma_list: string[]` trong 1 transaction.
   - Cho phép **Hoàn tác check-in** (`ve_*_thoidiemcheckin = NULL`) nếu nhân viên KDL bấm nhầm **chỉ khi** phần đơn KDL đó vẫn đang ở `'DA_THANH_TOAN'` (chưa chuyển sang `'HOAN_THANH'`).
3. **Hai điều kiện tự động chốt `'HOAN_THANH'`:**
   - **Điều kiện 1 (Tức thì lúc check-in chiếc vé cuối cùng):** Ngay sau khi cập nhật `ve_*_thoidiemcheckin = NOW()`, đếm tổng số vé chưa check-in (`ve_*_thoidiemcheckin IS NULL`) của cả 2 bảng `ve_dv_kdl` và `ve_dtq_kdl` thuộc `(hd_kdl_ma, kdl_ma)`. Nếu **`con_lai === 0`** → tự động `INSERT` **`'HOAN_THANH'`** vào `chitiettrangthai_hdkdl_theokdl`!
   - **Điều kiện 2 (Đoàn đi thiếu người / quá giờ kết thúc ca cuối cùng):** Viết hàm `autoCompleteExpiredPaidSubOrders(client)` (gọi tự động khi tải danh sách đơn hoặc qua timer định kỳ mỗi 5 phút trong `server.js` khi không ở `NODE_ENV === 'test'`): với mọi `hoadonkdltheokdl` đang `'DA_THANH_TOAN'` mà `NOW() > MAX(DATE(thoidiemdukien) + kgpvkdl_ketthuc)` (theo múi giờ VN) của KDL đó trong đơn → tự động chuyển sang **`'HOAN_THANH'`** (giữ `NULL` trên các vé khách không đi).
   - **Đồng bộ lên đơn tổng:** Mỗi khi 1 `hoadonkdltheokdl` chuyển sang `'HOAN_THANH'`, kiểm tra nếu **100% KDL con** của `hd_kdl_ma` đều đã `'HOAN_THANH'` → tự động `INSERT` **`'HOAN_THANH'`** vào `chitiettrangthai_hdkdl` và gọi `notifyKh` mời khách đánh giá chuyến đi!
