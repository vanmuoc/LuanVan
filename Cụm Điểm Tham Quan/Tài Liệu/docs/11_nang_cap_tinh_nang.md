# 11 — Nhật ký nâng cấp & đặc tả tính năng mới

> **Mục đích:** ghi lại các tính năng nâng cấp phát sinh **sau mốc 6B**, không viết lại toàn bộ docs 01–10.
> Mỗi tính năng là một mục `NC-xx`; tài liệu gốc chỉ sửa đúng phần bị ảnh hưởng.
> **Ngày lập:** 27/12/2026 · **Người lập:** AI Agent (theo yêu cầu chủ dự án)

---

## 0. Quy ước

### 0.1. Quan hệ với docs 01–10
- `docs/01 → 10` là **nguồn sự thật hiện hành** về nghiệp vụ, kiến trúc và danh mục chức năng.
- File 11 là **delta (phần chênh lệch)**: chỉ mô tả cái mới/cái thay đổi so với mốc `6B`.
- Khi một nâng cấp được triển khai xong, phải **đồng bộ ngược** các mục liên quan trong docs 01–10 (xem §2.11).

### 0.2. Trạng thái tính năng
| Trạng thái | Ý nghĩa |
|---|---|
| `DRAFT` | Đang bàn, chưa chốt nghiệp vụ |
| `AGREED` | Đã chốt nghiệp vụ, chưa code |
| `IN_PROGRESS` | Đang triển khai |
| `DONE` | Đã code + test + đồng bộ tài liệu |
| `PARKED` | Tạm hoãn, giữ lại đặc tả |

### 0.3. Cách đánh mã
- `NC-xx` cho tính năng nâng cấp.
- `BR-xx` cho quy tắc nghiệp vụ (business rule) — mỗi quy tắc phải **kiểm thử được**.
- `T-xx` cho kịch bản kiểm thử.
- Luôn ghi kèm mã chức năng gốc (`SAN-xx`, `KDL-xx`, `KH-xx`) để truy vết.

### 0.4. Nguyên tắc không phá vỡ hợp đồng cũ
1. Không đổi tên bảng/cột đã có trong `schema_postgresql.sql` nếu không có migration đánh số.
2. Không đổi shape response cũ theo kiểu phá vỡ (breaking change); chỉ **thêm field**.
3. Không tính lại dữ liệu tài chính lịch sử (hóa đơn, quyết toán, phí hủy).
4. Mọi thay đổi có giao diện phải làm trọn mạch `Model → Service → Validator → Controller → Route → FE Service → Hook → Page/Component`.

---

## 1. Bảng tổng hợp nâng cấp

| ID | Tên tính năng | Liên quan | Trạng thái | Ghi chú |
|---|---|---|---|---|
| `NC-01` | Hẹn lịch & thông báo thay đổi phí chiết khấu ngành | `SAN-05`, `phichieckhausan`, `thongbao_kdl` | `DONE` | Đã code + test + đồng bộ docs |
| `NC-02` | Xem biểu phí chiết khấu theo thời điểm | `SAN-05`, `nganhDichVuReadModel`, `SanNganhDichVuPage` | `DONE` | Mặc định hiện tại; chọn mốc bất kỳ để tra cứu (chỉ đọc) |
| `NC-03` | Chế độ xem dạng thẻ cho các trang danh mục | `SAN-02`, `SAN-03`, `KDL-04`, `KDL-12`, `CrudSection` | `DONE` | Công tắc Bảng/Thẻ, ghi nhớ lựa chọn; mặc định dạng bảng |
| `NC-04` | Thanh toán QR tức thì & giữ chỗ 3 phút | `KH-08`, `KH-09`, `KH-14`, `SePay`, `lichtrinh` | `DONE` | Màn QR riêng, giữ chỗ 180s + 60s ân hạn, tự trả lịch trình về giỏ |
| `NC-05` | Đồng bộ Lazy-load & Phân trang chọn số dòng / nhảy trang nhanh toàn hệ thống | `FE-PAG`, `FE-INF`, `FE-LZY`, 19 trang danh sách + `ReviewListSection` | `DONE` | Chọn số dòng `12/24/48`, dãy nút số trang + ô nhảy trang nhanh, `useInfiniteList` & `ExplorePagination` |
| `NC-06` | Tự động mặc định tồn vé = số tối đa & đồng bộ tồn tương lai khi sửa số lượng tối đa | `KDL-06..07`, `KDL-09..10`, `KH-04..05`, `KH-10..11`, `*_tonngay` | `DONE` | Thêm ca/đối tượng vé tự mở tồn = tối đa; sửa số tối đa cập nhật từ ca chưa kết thúc về sau, giữ nguyên tồn cũ & giữ `DA_DUYET` |
| `NC-07` | Chuẩn hóa toàn bộ thuộc tính `*_gps` sang Đường dẫn Google Maps & gỡ bỏ Leaflet | `KDL-01..02`, `KH-04..05`, `KH-18..19`, `SAN-11`, `dia_chi`, `tinh`, `xa` | `DONE` | Thuần Google Maps 100% (`1B–2B–3A–4A–5A–6A`), gỡ Leaflet, validate whitelist URL Google Maps, chỉ đường trên Thẻ KDL / Vé điện tử / Tra cứu Admin |

---

## 2. NC-01 — Hẹn lịch & thông báo thay đổi phí chiết khấu ngành

- **Trạng thái:** `DONE`
- **Liên quan:** `SAN-05` (Lịch sử phí chiết khấu sàn), `phichieckhausan`, `thongbao_kdl`
- **Ngày chốt nghiệp vụ:** 27/12/2026
- **Ưu tiên:** Cao

### 2.1. Bối cảnh & hiện trạng

1. Trang `http://localhost:5173/admin/nganh-dich-vu` cho phép Sàn xem lịch sử và thêm mốc `%` chiết khấu cho **ngành lá**, nhưng **chỉ áp dụng ngay**.
   - `backend/src/models/san/sanNganhChietKhauModel.js` luôn ghi `pcks_thoidiem = NOW()`.
   - `frontend/src/components/san/ChietKhauHistoryModal.jsx` chỉ có ô `%`, không có ô thời điểm.
2. Bảng `phichieckhausan` **đã đủ** sức chứa mốc tương lai: cột `pcks_thoidiem` là "thời điểm bắt đầu áp dụng" và nằm trong khóa chính `(ndv_ma, stmdtdl_ma, pcks_thoidiem)`.
3. Toàn bộ nơi tra cứu phí đang lấy **dòng mới nhất bất kể tương lai**:
   ```sql
   ORDER BY pcks_thoidiem DESC LIMIT 1   -- thiếu điều kiện <= NOW()
   ```
   Nếu chỉ thêm mốc tương lai mà không sửa các query này, mốc tương lai sẽ **có hiệu lực ngay lập tức** — sai nghiệp vụ.
4. `docs/03_seed_enums_formulas.md` §3 đã quy định lấy `pcks_thoidiem` gần nhất `<= thời điểm xem/đặt`; `docs/09_handover_state_and_traps.md` cũng đã ghi đây là bẫy cần xử lý.
5. Hạ tầng thông báo đã có: `notificationService.notifyKdl()` ghi `thongbao_kdl` kèm file/ảnh.

> **Kết luận:** đây là nâng cấp **đóng khoảng trống giữa tài liệu và code**, không phát minh nghiệp vụ mới và **không cần bảng mới** cho phạm vi MVP.

### 2.2. Mục tiêu / Không mục tiêu

**Mục tiêu**
- Sàn hẹn được mốc `%` chiết khấu mới với **thời điểm bắt đầu áp dụng trong tương lai**.
- Trước thời điểm đó, mọi trang (công khai, KDL, checkout, admin) dùng **mức cũ**.
- Từ đúng thời điểm đó, hệ thống dùng **mức mới**; đơn cũ giữ nguyên số liệu đã lưu.
- Khi thêm/sửa/hủy mốc, gửi **một thông báo cho mỗi KDL** đang có dịch vụ/điểm tham quan thuộc ngành.
- Cho phép sửa/hủy mốc **chưa hiệu lực**; mốc đã hiệu lực là bất biến.

**Không mục tiêu (giai đoạn này)**
- Không gửi thông báo cho Khách hàng.
- Không tính lại hóa đơn, phiếu quyết toán, phí hủy đã phát sinh.
- Không xây scheduler nhắc lại đúng ngày hiệu lực (có thể tách `NC-01b`).
- Không hỗ trợ nhiều Sàn cùng lúc (`stmdtdl_ma` vẫn lấy từ JWT, hệ thống hiện có 1 Sàn).

### 2.3. Mô hình thời gian & định nghĩa

Gọi `R(ndv, t)` là mức phí của ngành `ndv` tại thời điểm `t`:

> `R(ndv, t)` = `pcks_phantram` của dòng có `pcks_thoidiem` **lớn nhất nhưng `<= t`**.
> Nếu không có dòng nào `<= t` ⇒ ngành **chưa có mức phí hiện hành**.

| Khái niệm | Định nghĩa |
|---|---|
| Mức hiện hành | `R(ndv, NOW())` |
| Mức sắp tới | Dòng có `pcks_thoidiem > NOW()` **nhỏ nhất** |
| Mốc đã áp dụng | Dòng có `pcks_thoidiem <= NOW()` |
| Mốc hẹn | Dòng có `pcks_thoidiem > NOW()` |

**Nguyên tắc vàng:** phí dùng để **xem giá và đặt đơn** lấy tại `NOW()` — **không** lấy theo ngày sử dụng dịch vụ. Khách đặt tour tháng sau vẫn thấy mức phí của hôm nay.

### 2.4. Quy tắc nghiệp vụ

| Mã | Quy tắc | Kiểm thử |
|---|---|---|
| **BR-01** | Mức phí tại `t` là dòng có `pcks_thoidiem` lớn nhất mà `<= t`. | `T-02`, `T-03` |
| **BR-02** | Mốc có `pcks_thoidiem <= NOW()` là lịch sử đã áp dụng, **không sửa/xóa** qua API. | `T-14` |
| **BR-03** | Mốc có `pcks_thoidiem > NOW()` là mốc hẹn, chỉ áp dụng từ đúng thời điểm đó. | `T-01` |
| **BR-04** | Mốc hẹn phải cách hiện tại **tối thiểu 24 giờ**. Nút "Áp dụng ngay" ghi `NOW()` và không chịu ràng buộc này. | `T-05`, `T-06` |
| **BR-05** | `pcks_phantram` nằm trong `0..100`, tối đa 2 chữ số thập phân; `stmdtdl_ma` lấy từ JWT, không tin body. | `T-07` |
| **BR-06** | Chỉ **ngành lá** (`so_con = 0`) mới được thêm mốc phí. | `T-08` |
| **BR-07** | Mốc chưa hiệu lực được **sửa `%`/thời điểm** hoặc **hủy**; mốc đã hiệu lực bất biến. | `T-13`, `T-14` |
| **BR-08** | Khi thêm/sửa/hủy mốc, trong **cùng transaction** ghi `thongbao_kdl` cho từng KDL bị ảnh hưởng. | `T-09` |
| **BR-09** | Người nhận = `DISTINCT kdl_ma` từ DV (`dichvu_kdl` → `danhmucdv_kdl`) và DTQ (`diem_tham_quan` → `danhmucdiemthamquan`), **không phân biệt trạng thái duyệt**. | `T-10` |
| **BR-10** | Mỗi KDL nhận **một** thông báo cho mỗi lần thay đổi, liệt kê toàn bộ DV/DTQ của KDL đó thuộc ngành. | `T-11` |
| **BR-11** | Nội dung thông báo nêu mức cũ → mới, thời điểm hiệu lực, danh sách sản phẩm; **không lộ `*_ma`**. | `T-09` |
| **BR-12** | Hóa đơn/phiếu quyết toán/phí hủy đã tạo giữ nguyên số liệu chiết khấu đã lưu; không tính lại. | `T-12` |
| **BR-13** | Giá công khai và checkout dùng `R(ndv, NOW())`; mốc tương lai không được "rò" vào trước hạn. | `T-01`, `T-02` |
| **BR-14** | Ngành chưa có mốc `<= NOW()` thì KDL không được gửi duyệt sản phẩm. | `T-15` |
| **BR-15** | Giờ nhập theo `Asia/Ho_Chi_Minh`, lưu `TIMESTAMPTZ` UTC, hiển thị bằng `formatDateTimeVN`. | `T-16` |
| **BR-16** | Không cho chọn `pcks_thoidiem` trong quá khứ. Muốn sửa lịch sử phải dùng migration, không qua UI. | `T-06` |

### 2.5. Ma trận trạng thái mốc phí

| Trạng thái | Điều kiện | Nhãn UI | Sửa | Hủy |
|---|---|---|---|---|
| Chưa cấu hình | Không có dòng `<= NOW()` | "Chưa cấu hình" | — | — |
| Sắp áp dụng | `pcks_thoidiem > NOW()` | "Sắp áp dụng" | Có | Có |
| Đang áp dụng | `<= NOW()` và là dòng mới nhất `<= NOW()` | "Đang áp dụng" | Không | Không |
| Đã áp dụng | `<= NOW()` và có dòng mới hơn `<= NOW()` | "Đã áp dụng" | Không | Không |

### 2.6. Luồng end-to-end

```text
Admin mở /admin/nganh-dich-vu
  → chọn ngành lá → mở hộp thoại Lịch sử phí
  → xem "Mức hiện hành" + "Mức sắp tới" + số KDL bị ảnh hưởng
  → nhập % và chọn "Áp dụng ngay" hoặc "Hẹn ngày" (datetime-local)
  → xác nhận
  → BE mở transaction:
       1. INSERT phichieckhausan (pcks_thoidiem, pcks_phantram, ndv_ma, stmdtdl_ma)
       2. Gom DISTINCT KDL có DV/DTQ thuộc ndv_ma + tên sản phẩm
       3. Với mỗi KDL: INSERT thongbao_kdl
       4. COMMIT
  → Admin thấy "Đã lưu mốc 12% từ 01/01/2027 và gửi thông báo đến 5 KDL"
  → Trước 01/01/2027: mọi query dùng mức cũ
  → Từ 01/01/2027: query dùng mức mới; đơn cũ vẫn giữ mức cũ
```

### 2.7. Thiết kế dữ liệu

**Không cần migration cho MVP.** Dùng đúng cột hiện có:

| Cột | Vai trò |
|---|---|
| `pcks_thoidiem` | Thời điểm bắt đầu áp dụng (`TIMESTAMPTZ`) |
| `pcks_phantram` | `%` chiết khấu (`NUMERIC(5,2)`, `0..100`) |
| `ndv_ma` | Ngành lá |
| `stmdtdl_ma` | Sàn đang đăng nhập |

- Mốc tương lai = dòng có `pcks_thoidiem > NOW()`.
- Hủy mốc tương lai = `DELETE` dòng đó (chưa hề có hiệu lực nên không ảnh hưởng đối soát).
- Lịch sử đã áp dụng vẫn bất biến.

> Nếu sau này cần lưu vết hủy để audit, tạo migration thêm `pcks_dahuy`, `pcks_lydo`, `pcks_thoidiemhuy` và thêm `AND pcks_dahuy = FALSE` vào mọi lookup. Chưa làm ở `NC-01`.

### 2.8. Thiết kế API

| Method | Endpoint | Body / Query | Mục đích |
|---|---|---|---|
| `GET` | `/api/san/nganh-dich-vu` | — | Trả cây + `pcks_phantram_hien_hanh`/`pcks_thoidiem_hien_hanh` và `pcks_phantram_sap_ap_dung`/`pcks_thoidiem_sap_ap_dung` |
| `GET` | `/api/san/nganh-dich-vu/:ma/chiec-khau` | — | Lịch sử đầy đủ, mỗi dòng kèm `trang_thai` |
| `GET` | `/api/san/nganh-dich-vu/:ma/chiec-khau/tac-dong` | — | Xem trước số KDL/DV/DTQ sẽ nhận thông báo |
| `POST` | `/api/san/nganh-dich-vu/:ma/chiec-khau` | `{ pcks_phantram, pcks_thoidiem? }` | Thêm mốc + gửi thông báo |
| `PUT` | `/api/san/nganh-dich-vu/:ma/chiec-khau?thoidiem=...` | `{ pcks_phantram, pcks_thoidiem? }` | Sửa mốc chưa hiệu lực + gửi thông báo |
| `DELETE` | `/api/san/nganh-dich-vu/:ma/chiec-khau?thoidiem=...` | — | Hủy mốc chưa hiệu lực + gửi thông báo |

Quy ước:
- `pcks_thoidiem` vắng mặt/rỗng ⇒ **áp dụng ngay** (`NOW()`).
- `pcks_thoidiem` có giá trị ⇒ mốc hẹn, phải `>= NOW() + 24h`.
- Response `POST/PUT/DELETE` trả thêm `so_kdl_nhan`, `so_dich_vu`, `so_diem_tham_quan`, `muc_truoc`, `la_tuong_lai`.
- Không trả `ndv_ma`/`stmdtdl_ma` ra UI.

### 2.9. Thiết kế UI

**Hộp thoại `ChietKhauHistoryModal` (tách nhỏ để giữ trần dòng):**
- `ChietKhauForm` — form nhập:
  - Ô `%` (0–100, step 0.01).
  - Hai chế độ: **Áp dụng ngay** / **Hẹn ngày** (`datetime-local`).
  - Khối ảnh hưởng: "Sẽ gửi thông báo đến N KDL · X dịch vụ · Y điểm tham quan" + tên KDL rút gọn.
  - Nếu 0 KDL: "Không có KDL nào đang dùng ngành này; sẽ không gửi thông báo."
  - Nút submit: **"Lưu & gửi thông báo"**; ở chế độ sửa là **"Cập nhật & gửi thông báo"**.
- `ChietKhauTable` — bảng lịch sử:
  - Cột: Thời điểm áp dụng · `%` · Trạng thái · Hành động.
  - Chỉ dòng `SAP_AP_DUNG` có nút **Sửa** / **Hủy**.
- Modal có `ConfirmDialog` xác nhận hủy mốc.

**Trang cây/bảng ngành:**
- Cột `%` hiển thị mức hiện hành.
- Nếu có mốc sắp tới: badge nhỏ `↑ 12.00% từ dd/mm/yyyy`.

### 2.10. Mẫu thông báo

**Tiêu đề** (`tbkdl_ten`, tối đa 100 ký tự):
```text
[Sàn] Đổi phí ngành "Ăn uống" từ 01/01/2027
[Sàn] Hủy mốc phí ngành "Ăn uống" từ 01/01/2027
```

**Nội dung** (`tbkdl_noidung`, văn bản thuần, UI render `whitespace-pre-line`):
```text
Kính gửi Quý Khu du lịch {kdl_ten},

Sàn thông báo điều chỉnh phí chiết khấu ngành "{ndv_ten}":
- Mức đang áp dụng: 10.00%
- Mức mới: 12.00%
- Thời điểm áp dụng: 01/01/2027 00:00 (giờ Việt Nam)

Các sản phẩm của Quý KDL đang chọn ngành này:
- Dịch vụ: A, B, C
- Điểm tham quan: D, E

Lưu ý:
- Phí chiết khấu được cộng vào giá hiển thị cho khách; giá KDL thực nhận không thay đổi.
- Đơn hàng tạo trước thời điểm áp dụng giữ mức phí cũ.
- Đơn hàng tạo từ thời điểm áp dụng tính theo mức mới.
- Quý KDL vui lòng kiểm tra và điều chỉnh sản phẩm (nếu cần) trước thời điểm áp dụng.

Trân trọng,
Sàn TMĐT Du lịch
```

Quy ước nội dung:
- Chưa có mức cũ ⇒ ghi "Chưa có mức phí hiện hành".
- Áp dụng ngay ⇒ ghi "Thời điểm áp dụng: ngay khi lưu".
- Hủy mốc ⇒ bỏ dòng "Mức mới", ghi rõ mốc bị hủy và mức đang áp dụng vẫn giữ nguyên.
- Danh sách sản phẩm tối đa 10 mục mỗi loại, sau đó "và N mục khác".
- Không đưa mã kỹ thuật (`ndv_ma`, `kdl_ma`, `dvkdl_ma`, `dtq_ma`) vào nội dung.

### 2.11. Ảnh hưởng & file dự kiến đụng

**Bắt buộc sửa trước khi cho nhập mốc tương lai** (thêm `pcks_thoidiem <= NOW()`):

| File | Vị trí |
|---|---|
| `backend/src/models/common/publicExploreModel.js` | LATERAL giá DV |
| `backend/src/models/common/publicDtqExploreModel.js` | LATERAL giá DTQ |
| `backend/src/models/common/publicDetailModel.js` | LATERAL phí DV/DTQ |
| `backend/src/models/common/nganhDichVuReadModel.js` *(tách mới)* | Mức hiện hành + mức sắp tới |
| `backend/src/models/kh/khSocialModel.js` | Giá thấp nhất DV/DTQ |
| `backend/src/models/kh/khOrderReadModel.js` | `loadOrderLines` DV/DTQ |
| `backend/src/models/kh/itineraryProductModel.js` | `findDichVuRate`/`findDtqRate` |
| `backend/src/models/kdl/productReviewModel.js` | `countNganhFee` chỉ đếm mốc `<= NOW()` |

**Luồng admin & thông báo:**

| File | Thay đổi |
|---|---|
| `backend/src/models/san/sanNganhChietKhauModel.js` | `listNganh` trả mức hiện hành + sắp tới; delegate ghi phí |
| `backend/src/models/san/sanNganhChietKhauFeeModel.js` *(mới)* | CRUD `phichieckhausan` + trạng thái mốc |
| `backend/src/models/san/sanNganhChietKhauAudienceModel.js` *(mới)* | Query KDL + tên DV/DTQ bị ảnh hưởng |
| `backend/src/services/san/sanNganhChietKhauService.js` | Nghiệp vụ hẹn lịch, sửa/hủy, transaction |
| `backend/src/services/san/sanChietKhauNotifyService.js` *(mới)* | Dựng tiêu đề/nội dung + gửi `thongbao_kdl` |
| `backend/src/controllers/san/sanNganhChietKhauController.js` | Handler mới |
| `backend/src/validators/san/sanCatalogValidator.js` | `pcks_thoidiem` tùy chọn |
| `backend/src/routes/san/sanCatalogRoutes.js` | 4 route mới |
| `frontend/src/components/san/ChietKhauHistoryModal.jsx` | Vỏ modal |
| `frontend/src/components/san/ChietKhauForm.jsx` *(mới)* | Form nhập + khối ảnh hưởng |
| `frontend/src/components/san/ChietKhauTable.jsx` *(mới)* | Bảng lịch sử + hành động |
| `frontend/src/pages/admin/SanNganhDichVuPage.jsx` | Nối sự kiện sửa/hủy |
| `frontend/src/hooks/useSanNganhTree.js` | `previewImpact`, `updateChietKhau`, `removeChietKhau` |
| `frontend/src/services/san/sanCatalogService.js` | 3 API client mới |
| `frontend/src/components/san/NganhMatrixTable.jsx` | Badge mức sắp tới |
| `frontend/src/components/san/NganhTreeItem.jsx` | Badge mức sắp tới |
| `frontend/src/utils/formatters.js` | `formatShortDateVN` |

**Kiểm thử:** `backend/tests/slice_11.test.js`

### 2.12. Kiểm thử & tiêu chí nghiệm thu

| ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| `T-01` | Thêm mốc 12% với `pcks_thoidiem = NOW() + 2 ngày` | Lưu OK; public/admin vẫn hiện mức cũ; lịch sử ghi "Sắp áp dụng" |
| `T-02` | Truy vấn trước mốc | Dùng mức cũ |
| `T-03` | Truy vấn sau mốc (mốc đã về quá khứ) | Dùng mức mới |
| `T-04` | Thêm mốc "áp dụng ngay" | Ghi `NOW()`; public dùng ngay mức mới |
| `T-05` | Hẹn mốc cách hiện tại 1 giờ | `422` |
| `T-06` | Hẹn mốc trong quá khứ | `422` |
| `T-07` | `%` âm hoặc > 100 | `422` |
| `T-08` | Ngành cha (có con) | `422` |
| `T-09` | KDL có DV + DTQ cùng ngành | Nhận **1** thông báo, liệt kê cả hai loại |
| `T-10` | KDL không có sản phẩm nào thuộc ngành | Không nhận thông báo |
| `T-11` | KDL có 2 DV cùng ngành | Nhận 1 thông báo, liệt kê 2 DV |
| `T-12` | Hóa đơn đã tạo trước mốc | Các cột chiết khấu không đổi |
| `T-13` | Sửa mốc chưa hiệu lực | Cập nhật được; mốc đã hiệu lực trả `422` |
| `T-14` | Hủy mốc chưa hiệu lực / mốc đã hiệu lực | Hủy được + báo KDL / `422` |
| `T-15` | Ngành chỉ có mốc tương lai, KDL gửi duyệt sản phẩm | `422` "chưa có phí hiện hành" |
| `T-16` | Nhập `00:00` giờ VN | Lưu đúng UTC; hiển thị lại đúng `00:00` giờ VN |

**Tiêu chí nghiệm thu**
- Không còn query nào lấy mức phí mới nhất mà **thiếu** `pcks_thoidiem <= NOW()` (trừ màn hình lịch sử/admin).
- Mốc tương lai không xuất hiện trên giá công khai, giá KDL, checkout trước hạn.
- Mỗi KDL bị ảnh hưởng nhận đúng **một** thông báo cho mỗi lần thay đổi.
- Hóa đơn cũ không bị tính lại.
- `npm test` backend và `vite build` frontend PASS.

### 2.13. Rủi ro & câu hỏi mở

1. **Rò mốc tương lai:** chỉ cần sót một query `ORDER BY pcks_thoidiem DESC LIMIT 1` là mốc tương lai áp dụng sớm. Phải rà toàn bộ `phichieckhausan`.
2. **Giả định một Sàn:** các query hiện chỉ lọc `ndv_ma`, không lọc `stmdtdl_ma` dù PK có `stmdtdl_ma`. Hệ thống hiện có một Sàn nên tạm ổn; mở rộng nhiều Sàn phải thêm điều kiện.
3. **Thông báo hàng loạt trong một transaction:** `nextCode` gọi advisory lock từng dòng có thể chậm nếu rất nhiều KDL. Quy mô đồ án nhỏ nên chấp nhận.
4. **Không nhắc lại đúng ngày hiệu lực:** thông báo gửi lúc hẹn. Muốn nhắc lại cần scheduler — tách `NC-01b`.
5. **KDL mới tham gia ngành sau khi đã gửi thông báo:** không nhận thông báo cũ. Giảm thiểu bằng cách hiển thị "mức sắp tới" trong form chọn ngành của KDL (gói khuyến nghị).
6. **Sửa mốc tương lai làm đổi `pcks_thoidiem`:** là khóa chính; nếu trùng mốc đã có sẽ nhận `409`.
7. **Sai múi giờ:** `datetime-local` không có timezone; phải chuyển `+07:00` trước khi lưu (giống `voucherValidator.reqDateTime`).

### 2.14. Quyết định thiết kế (ADR)

| Mã | Quyết định | Lý do |
|---|---|---|
| `ADR-01` | Không tạo bảng mới; dùng `phichieckhausan.pcks_thoidiem` | Cấu trúc hiện tại đã đủ; giảm rủi ro migration |
| `ADR-02` | Mọi lookup phí thêm `pcks_thoidiem <= NOW()` | Đúng `docs/03`; tránh mốc tương lai áp dụng sớm |
| `ADR-03` | Cho sửa/hủy mốc **chưa** hiệu lực | Tránh phải thêm mốc đè khi Admin nhập sai; vẫn bảo toàn lịch sử đã áp dụng |
| `ADR-04` | Thông báo gửi **ngay khi hẹn**, một thông báo/KDL | Không cần scheduler; KDL kịp chuẩn bị |
| `ADR-05` | Người nhận: mọi KDL có DV/DTQ thuộc ngành, không phân biệt trạng thái duyệt | Tránh bỏ sót sản phẩm đang chờ duyệt/chuẩn bị bán |
| `ADR-06` | Mốc hẹn tối thiểu **24 giờ** | Đủ thời gian KDL phản ứng; "áp dụng ngay" vẫn linh hoạt |
| `ADR-07` | Hủy mốc tương lai = xóa cứng | Chưa có hiệu lực nên không ảnh hưởng đối soát; giữ schema đơn giản |

### 2.15. Kết quả triển khai (27/12/2026)

**Backend**
- `models/common/nganhDichVuReadModel.js` *(mới)*: cây ngành + mức hiện hành (`<= NOW()`) + mức sắp tới (`> NOW()`).
- `models/san/sanNganhChietKhauFeeModel.js` *(mới)*: đọc/ghi `phichieckhausan`; chỉ `UPDATE`/`DELETE` khi `pcks_thoidiem > NOW()`.
- `models/san/sanNganhChietKhauAudienceModel.js` *(mới)*: gom KDL + tên DV/DTQ bị ảnh hưởng.
- `services/san/sanChietKhauScheduleService.js` *(mới)*: hẹn lịch, sửa/hủy, kiểm tra 24h/trùng mốc, transaction.
- `services/san/sanChietKhauNotifyService.js` *(mới)*: dựng tiêu đề/nội dung + gửi `notifyKdl` (1 thông báo/KDL).
- `sanNganhChietKhauModel/Service/Controller/Routes` + validator + FE đã nối đủ 6 endpoint.
- Toàn bộ lookup giá/đơn thêm `pcks_thoidiem <= NOW()`: `publicExploreModel`, `publicDtqExploreModel`, `publicDetailModel`, `khSocialModel`, `khOrderReadModel`, `itineraryProductModel`, `productReviewModel.countNganhFee`.

**Frontend**
- `ChietKhauForm.jsx` *(mới)*: `%` + chế độ **Áp dụng ngay / Hẹn ngày** + khối phạm vi thông báo.
- `ChietKhauTable.jsx` *(mới)*: trạng thái mốc + nút Sửa/Hủy cho mốc chưa hiệu lực.
- `ChietKhauHistoryModal.jsx`: vỏ modal + xác nhận hủy.
- `useSanNganhTree.js`: `loadImpact`, `updateChietKhau`, `removeChietKhau`.
- `NganhMatrixTable` / `NganhTreeItem`: badge mức sắp áp dụng.

**Kiểm thử thực tế**
- `npm test` (backend): **205/205 PASS** (gồm `slice_11.test.js` 11.1–11.12).
- `npm run build` (frontend): **PASS** (Vite 6.4.6).
- Riêng đơn hàng: `11.9` chứng minh đơn cũ giữ nguyên `chiet_khau_dv/dtq`, `tien_kdl_thuc_nhan` và `snapshot_dongia` dù `pcks_phantram` hiện hành đã đổi; `11.10` chặn mọi query giá/đơn thiếu `<= NOW()`.

---

## 3. NC-02 — Xem biểu phí chiết khấu theo thời điểm
- **Trạng thái:** `DONE` · **Liên quan:** `SAN-05`, `NC-01`, `phichieckhausan` · **Ngày chốt:** 27/12/2026 · **Ưu tiên:** Trung bình
- **Bối cảnh:** Bảng ngành dịch vụ đã hiển thị đúng mức đang áp dụng, nhưng Sàn chưa có cách trả lời câu hỏi “ngày 20/01 thì biểu phí ra sao?” hoặc “tháng trước ngành này bao nhiêu %?”.
- **Mục tiêu:** chọn một mốc ngày–giờ để xem % hiệu lực của **toàn bộ** ngành lá; mặc định là hiện tại; khác hiện tại thì **chỉ đọc**. Không đổi công thức giá, không tính lại đơn cũ, không đổi quy tắc 24h.
- **Không mục tiêu:** dựng biểu đồ tiến trình phí; cho KDL/KH xem mốc quá khứ; sửa dữ liệu trong chế độ xem theo mốc.

### 3.1. Định nghĩa
`phí_hiệu_lực(X, ndv_ma) = MAX(pcks_thoidiem) WHERE ndv_ma = ? AND pcks_thoidiem <= X`; mốc kế tiếp = `MIN(pcks_thoidiem > X)`. `X` rỗng ⇒ `NOW()` của server.

### 3.2. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|---|---|
| `BR-17` | Mặc định không truyền mốc ⇒ dùng `NOW()` của server (không dùng đồng hồ trình duyệt). |
| `BR-18` | `tai_thoi_diem` nhận `datetime-local` (hiểu là giờ VN `+07:00`) hoặc ISO; rỗng ⇒ null; sai định dạng ⇒ `422 VALIDATION_ERROR`. |
| `BR-19` | X trước mọi mốc ⇒ hiển thị “Chưa có phí tại mốc này”, không fallback về mức hiện tại. |
| `BR-20` | X trong tương lai ⇒ hiển thị mốc sẽ có hiệu lực, **màu cam + nhãn “hiệu lực tại mốc xem”** để không nhầm với đang áp dụng. |
| `BR-21` | Khác `NOW()` ⇒ **khóa** thêm/sửa/hủy mốc phí; CRUD ngành dịch vụ vẫn bật. |
| `BR-22` | `trang_thai` của mốc và quyền sửa/hủy **luôn** tính theo `NOW()` thật; `hieu_luc_tai_moc` chỉ là cờ tô sáng. |
| `BR-23` | Xem theo mốc là truy vấn đọc: không ghi DB, không gửi thông báo, không ảnh hưởng giá/đơn hàng. |

### 3.3. API
| Endpoint | Thay đổi |
|---|---|
| `GET /api/san/nganh-dich-vu?tai_thoi_diem=` | Trả `{ nodes, thoi_diem_xem, la_hien_tai }`; SQL dùng `COALESCE($1::timestamptz, NOW())` cho cả mốc hiện hành và mốc kế tiếp. |
| `GET /api/san/nganh-dich-vu/:ma/chiec-khau?tai_thoi_diem=` | Giữ `trang_thai` theo `NOW()` thật; thêm `hieu_luc_tai_moc`. |
| `GET .../chiec-khau/tac-dong`, `POST/PUT/DELETE` | Không đổi (luôn theo hiện tại). |

### 3.4. UI
- `NganhFeeAsOfBar.jsx` *(mới)*: gộp tiêu đề + tìm kiếm + bộ đếm + chuyển chế độ xem + ô `datetime-local` + nút **Hiện tại**; banner vàng khi khác hiện tại.
- `NganhMatrixTable` / `NganhTreeItem`: tiêu đề cột “đang áp dụng” hoặc “tại dd/mm/yyyy”; màu xanh (now) / cam (tương lai) / xanh dương (quá khứ); dòng phụ “Mốc kế tiếp”; ẩn nút đặt phí khi khác hiện tại.
- `ChietKhauTable`: tô sáng dòng `hieu_luc_tai_moc`, ẩn nút Sửa/Hủy và hiện “Về hiện tại để sửa”.
- `ChietKhauHistoryModal`: ẩn form thêm/sửa, hiện ghi chú chế độ chỉ đọc.

### 3.5. File đã đụng
`nganhDichVuReadModel` (tham số hóa + là nguồn SQL duy nhất), `sanNganhChietKhauModel` (bỏ SQL lặp), `sanNganhChietKhauService` (`listTree(asOf)`), `sanChietKhauScheduleService` (`listChietKhau(asOf)` + `hieu_luc_tai_moc`), controller + validator (`parseAsOfQuery`); FE: `NganhFeeAsOfBar` *(mới)*, page, hook, `sanCatalogService`, `NganhMatrixTable`, `NganhTreeItem`, `ChietKhauTable`, `ChietKhauHistoryModal`, `ChietKhauForm`, `formatters` (`toLocalInputVN`).

### 3.6. Kiểm thử
- `slice_12.test.js`: 12.1 (SQL dùng tham số), 12.2 (null ⇒ NOW()), 12.3 (`listTree` meta), 12.4 (validator giờ VN / 422), 12.5 (`trang_thai` theo NOW thật + tô sáng theo mốc), 12.6 (1 nguồn SQL + đơn hàng vẫn `snapshot_*` & `<= NOW()`).
- Kết quả thật: `npm test` **211/211 PASS**; `npm run build` **PASS** (`vite v6.4.6`, exit 0).
- Kiểm chứng DB thật: `Dịch Vụ Phục Vụ` tại now = `12.50`, tại `2026-12-27T00:00Z` = `10.00` với mốc kế tiếp `12.50`.

### 3.7. ADR
| Mã | Quyết định | Lý do |
|---|---|---|
| `ADR-08` | Một bộ chọn ở header, áp cho cả bảng và cây | Tránh 2 nguồn thời điểm gây lệch số |
| `ADR-09` | Không truyền tham số = `NOW()` server | Không lệch giờ client, tương thích ngược |
| `ADR-10` | Khác hiện tại = chỉ đọc | Không thể sửa/hủy mốc đã áp dụng thật |

---

## 4. NC-03 — Chế độ xem dạng thẻ cho các trang danh mục

- **Trạng thái:** `DONE` · **Liên quan:** `SAN-02`, `SAN-03`, `KDL-04`, `KDL-12`, `CrudSection` · **Ngày chốt:** 27/12/2026 · **Ưu tiên:** Thấp
- **Bối cảnh:** 5 trang danh mục (`/admin/doi-tuong-ve`, `/admin/phan-loai`, `/admin/ma-giam-gia`, `/kdl/danh-muc`, `/kdl/ma-giam-gia`) chỉ có dạng bảng, khó quét nhanh khi mỗi bản ghi có ảnh/emoji và mô tả dài.
- **Mục tiêu:** thêm chế độ xem **Thẻ** song song **Bảng** cho đúng 5 trang trên; không đổi API, không đổi dữ liệu, không đụng nghiệp vụ.

### 4.1. Quy tắc
| Mã | Quy tắc |
|---|---|
| `BR-24` | Mặc định mở dạng **Bảng**; lựa chọn ghi nhớ theo `localStorage` khóa `cdtq:view:v2:crud:<idKey>` nên mỗi danh mục nhớ riêng. |
| `BR-25` | Chuyển chế độ chỉ đổi cách hiển thị: dùng chung dữ liệu, modal thêm/sửa và hộp thoại xác nhận xóa với bảng. |
| `BR-26` | Thẻ **không hiển thị khóa `*_ma`**; thao tác vẫn chỉ là Sửa/Xóa như bảng. |
| `BR-27` | Trang không bật `cardView` (ví dụ `/kdl/khung-gio`) giữ nguyên bảng, không xuất hiện công tắc. |

### 4.2. UI
- `ViewModeToggle.jsx` *(mới)*: công tắc `Bảng | Thẻ` (`Table2` / `LayoutGrid`), có `aria-pressed` và tooltip.
- `CrudCardGrid.jsx` *(mới)*: lưới 2/3/4 cột theo breakpoint; thẻ gồm dải màu theo tông, ô icon (ảnh upload / emoji / chữ cái đầu), tên, mô tả 2 dòng, chip trạng thái, khối meta 2 cột, footer Sửa/Xóa; voucher có thêm **ảnh bìa 16:9** và số **% giảm** nổi bật.
- `useViewMode.js` *(mới)*: đọc/ghi `localStorage` có `try/catch` (bị chặn thì chỉ nhớ trong phiên).
- `CrudSection`: thêm prop `cardView` / `card` / `cardTone`; cột khai báo vai trò bằng `card: 'cover' | 'media' | 'hero' | 'badge' | 'desc' | 'wide'`.
- Tông màu: Sàn `brand`, KDL `ocean`, voucher `accent`.

### 4.3. File đã đụng
`CrudSection`, `SanCatalogTab`, `KdlCatalogTab`, `SanPhanLoaiPage`, `KdlDanhMucPage`, `SanVoucherPage`, `KdlVoucherPage` (dùng chung `toLocalInputVN`, bỏ bản sao `toLocalInput`); `SanDoiTuongVePage` không cần sửa vì đi qua `SanCatalogTab`. Hai trang `SanNganHangPage`, `KdlKhuDichVuPage` dùng cùng tab nên cũng có công tắc.

### 4.4. Kiểm thử
- `architectureGuard.test.js` 3/3 PASS (trần dòng: `CrudSection` 148, `CrudCardGrid` 142, trang voucher 157/158, `useViewMode` 33).
- `npm run build` PASS, exit 0.
- Kiểm tra trực quan: render tĩnh chính `CrudCardGrid` + CSS của `dist` với 4 bộ dữ liệu mẫu (đối tượng vé, loại dịch vụ, danh mục KDL, voucher) — không có lỗi console.

---

## 5. NC-04 — Thanh toán QR tức thì & giữ chỗ 3 phút

- **Trạng thái:** `DONE` · **Liên quan:** `KH-08`, `KH-09`, `KH-14`, `SePay`, `lichtrinh` · **Ngày chốt:** 28/12/2026 · **Ưu tiên:** Cao
- **Bối cảnh:** Sau khi bấm **Xác nhận đặt đơn**, khách bị đẩy sang *Đơn hàng của tôi* rồi phải mở modal QR lần nữa. Đơn `CHO_THANH_TOAN` cũ chỉ bị dọn sau 24 giờ, nên lịch trình bị khóa (`lt_dadat = TRUE`) rất lâu và tồn vé bị treo.
- **Mục tiêu:** bấm đặt đơn là **hiện ngay màn VietQR**; đơn được **giữ chỗ 180 giây + ân hạn 60 giây**; quá hạn thì server tự hủy và **trả lịch trình về giỏ** để đặt lại.
- **Không mục tiêu:** thêm cột/trạng thái DB mới; đếm ngược phía client làm nguồn sự thật; dùng `beforeunload`/heartbeat; đổi công thức giá.

### 5.1. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|---|---|
| `BR-28` | Đặt đơn có tiền ⇒ điều hướng ngay `/tai-khoan/thanh-toan/:hdToken`; đơn 0đ tự thanh toán nên bỏ qua màn QR. |
| `BR-29` | Hạn giữ chỗ suy ra từ `hoadonkhudulich.hd_kdl_thoidiemlap` + env, **không thêm cột**: `PAYMENT_HOLD_SECONDS=180`, `PAYMENT_GRACE_SECONDS=60`, `PAYMENT_EXPIRY_SCAN_MS=20000`. |
| `BR-30` | API trả `han_thanh_toan`, `het_an_han`, `so_giay_con_lai`, `so_giay_an_han_con_lai`, `qua_han`, `da_het_an_han`; FE chỉ đếm lùi giữa 2 lần poll, không tin đồng hồ máy khách. |
| `BR-31` | Chỉ tự hủy khi đơn cha `CHO_THANH_TOAN` và **chưa KDL nào** `DA_THANH_TOAN`/`HOAN_THANH`. Đã trả một phần ⇒ dừng đếm ngược, phần còn lại trả tiếp ở *Đơn hàng của tôi*. |
| `BR-32` | "Đóng tab" = quá hạn thì server tự hủy (job 20 giây + hủy lazy trước khi đặt đơn mới). Không dùng `beforeunload`. |
| `BR-33` | Hủy do hết hạn: hoàn tồn + giảm `*_luotmua`, hoàn lượt voucher; **giữ `lt_dadat = TRUE` của lịch trình gốc** (đã gắn hóa đơn, `hoadonkhudulich.lt_ma` `UNIQUE` + `ON DELETE RESTRICT`) và **tạo bản sao lịch trình mới cùng tên** (`lt_dadat = FALSE`) trả về giỏ; **không** tạo tiền tố "Đặt lại - …", **không** báo KDL, chỉ báo khách. |
| `BR-34` | Trong thời gian giữ chỗ, giỏ hiển thị thẻ **"Đang giữ đơn – còn mm:ss"** + nút *Tiếp tục thanh toán*; thẻ chỉ đọc, không sửa/xóa/nhân bản. Lịch trình đang giữ chỗ không tính vào giới hạn 10 lịch trình mở. |
| `BR-35` | Tiền vào sau khi đơn đã hủy: **không phát hành vé**, ghi `giaodich_sepay` ở trạng thái chưa khớp và báo KDL + Sàn phối hợp hoàn tiền thủ công. |
| `BR-36` | Webhook SePay khóa **đơn cha trước** rồi mới khóa dòng con, cùng thứ tự với luồng hủy giữ chỗ ⇒ không deadlock, không thể vừa hủy vừa phát hành vé. |
| `BR-37` | Endpoint hủy giữ chỗ idempotent: trả `200` kèm `da_huy:false` + lý do khi không hủy được, không dùng `409`. |

### 5.2. API
| Endpoint | Thay đổi |
|---|---|
| `POST /api/kh/dat-don` | Hủy lazy đơn quá hạn của khách trước transaction; trả thêm `can_thanh_toan`, `han_thanh_toan`, `so_giay_con_lai`; thông báo khách nêu rõ thời gian giữ chỗ; chỉ báo KDL cho phần 0đ. |
| `GET /api/kh/don-hang/:hdToken` | Trả cửa sổ thanh toán + `dang_giu_cho`, `da_tra_mot_phan`, `co_the_thanh_toan` (cha và từng dòng con). |
| `GET /api/kh/lich-trinh` | Lịch trình `lt_dadat = TRUE` vẫn xuất hiện nếu còn đơn chờ trong hạn, kèm `dang_giu_cho` + `giu_cho.{hd_token, so_giay_con_lai, ...}`. |
| `POST /api/kh/don-hang/:hdToken/huy-giu-cho` | *(mới)* Hủy giữ chỗ idempotent, dùng chung `applyCancel` với cờ `traGio`; trả thêm `lich_trinh_moi` (token lịch trình sao) để khách đặt lại. |

### 5.3. UI
- `KhPaymentPage.jsx` *(mới)* + `useKhPayment.js` *(mới)*: route riêng `/tai-khoan/thanh-toan/:hdToken`; đồng hồ đếm ngược, polling 4 giây, tự gọi hủy khi hết ân hạn, màn thành công có nút **Xem vé điện tử** / **Xem đơn hàng**, không tự nhảy trang.
- `HeldItineraryCard.jsx` *(mới)*, `ItineraryCard`, `ItineraryGroupByKdlCard` (`readOnly`): thẻ giữ chỗ chỉ đọc + đếm ngược + đi tiếp thanh toán; `KhItineraryPage` tự làm mới mỗi 5 giây khi có thẻ giữ chỗ.
- `VietQrPaymentCards.jsx` *(mới)*: tách thẻ QR dùng chung cho trang thanh toán và modal `MultiKdlVietQrPaymentModal`; khóa QR khi quá hạn.
- `KhOrdersPage`: nút thanh toán ẩn/khóa khi `co_the_thanh_toan = false`, hiển thị thời gian giữ chỗ còn lại.
- `formatters.js`: thêm `formatDuration` (mm:ss).

### 5.4. File đã đụng
**BE:** `config/env`, `services/kh/paymentWindow` *(mới)*, `services/kh/khCancelApplyService` *(mới)*, `services/kh/khHoldCancelService` *(mới)*, `services/kh/orderPaymentWindowHelper` *(mới)*, `services/common/sepayLatePaymentHelper` *(mới)*, `khCancelOrderService`, `khCancelOrderCloneService` (thêm `cloneForExpiry`), `khCheckoutService`, `khOrderQueryService`, `lichTrinhQueryService`, `lichTrinhService` (chặn xóa lịch trình đã có hóa đơn), `models/kh/khHoldOrderModel` *(mới)*, `models/kh/khHoldOrderWriteModel` *(mới)*, `models/kh/hoaDonKhModel` (`existsByItinerary`), `khCancelOrderModel`, `khCancelOrderWriteModel`, `checkoutLockModel`, `lichTrinhModel`, `sepayWebhookModel`, `sepayWebhookService`, `khOrderController`, `khOrderRoutes`, `server.js`.
**FE:** `constants/routes`, `KhRoutes`, `pages/kh/KhPaymentPage` *(mới)*, `hooks/useKhPayment` *(mới)*, `hooks/useHoldAutoCancel` *(mới)*, `components/kh/VietQrPaymentCards` *(mới)*, `components/kh/HeldItineraryCard` *(mới)*, `MultiKdlVietQrPaymentModal`, `ItineraryCard`, `ItineraryGroupByKdlCard`, `KhItineraryPage`, `KhOrdersPage`, `services/kh/khOrderService`, `utils/formatters`.

### 5.5. Kiểm thử
- `slice_13.test.js`: 8 ca — cửa sổ thời gian theo env; chi tiết đơn khóa QR/trả một phần; `hasPendingOrder` bỏ qua đơn quá hạn; hủy giữ chỗ hoàn tồn + trả lịch trình về giỏ **bằng bản sao mới** + không báo KDL; idempotent khi đã có tiền; giỏ trả `giu_cho`; webhook trả muộn báo hoàn tiền; HTTP `/huy-giu-cho` đúng vai trò.
- `slice_4A.test.js` (4A.3b) + `slice_4B.test.js` (4B.8): chặn xóa/đặt lại lịch trình đã có hóa đơn với `409 CONFLICT` và thông điệp hướng dẫn nhân bản.
- Kết quả thật: `node --test` **221/221 PASS** (gồm `architectureGuard` 3/3); `npm run build` **PASS** (`vite v6.4.6`, exit 0).

### 5.6. Rủi ro & câu hỏi mở
- Lịch trình gốc sau khi hết hạn giữ `lt_dadat = TRUE` và bị ẩn vĩnh viễn (đúng vai trò mỏ neo hóa đơn/lịch sử); bản sao mới là thứ khách nhìn thấy trong giỏ nên có thể đổi `lt_token` so với link cũ.
- Bản sao chép nguyên snapshot dòng chi tiết tại thời điểm hủy; giá/tồn sẽ được chốt lại khi khách bấm đặt đơn lần nữa.
- Với đơn trả một phần, nút QR ở *Đơn hàng của tôi* vẫn mở không giới hạn thời gian (theo quyết định: chỉ auto-hủy khi chưa KDL nào trả).

---

## 6. NC-05 — Đồng bộ Lazy-load & Phân trang chọn số dòng / nhảy trang nhanh toàn hệ thống

- **Trạng thái:** `DONE` · **Liên quan:** `FE-PAG`, `FE-INF`, `FE-LZY`, 19 trang danh sách thuộc 3 cổng + `ReviewListSection` · **Ngày chốt:** 29/12/2026
- **Mục tiêu:** Mọi trang danh sách nghiệp vụ trên cả 3 cổng đều có lazy-load ảnh (`loading="lazy"`), phân trang từ server, cho phép **chọn số dòng mỗi trang (`12 / 24 / 48`)** và **di chuyển nhanh tới các trang** (nút Đầu/Trước, dãy nút số trang rút gọn `1 … p-1 [p] p+1 … N`, Sau/Cuối và ô nhập trang + nút **Đi**).
- **Cơ chế:**
  - 3 trang Khám phá toàn sàn (`/khu-du-lich`, `/dich-vu`, `/diem-tham-quan`) dùng `ExplorePagination` + `usePublicExplore` đồng bộ `?page=&pageSize=` trên URL để chia sẻ liên kết trang kết quả.
  - 16 trang danh sách nghiệp vụ còn lại cùng `ReviewListSection` dùng `useInfiniteList` + `ListFooter` nâng cấp (`buildPageTokens`), kết hợp cuộn tự tải nối tiếp (`IntersectionObserver`) và nhảy trực tiếp tới trang bất kỳ.
  - Backend bổ sung nhánh phân trang tương thích ngược (không phá vỡ hợp đồng API cũ) cho `/public/ma-giam-gia`, `/public/kham-pha/khu-du-lich/:slug/san-pham`, `/kh/ve-cua-toi`, `/kdl/dich-vu`, `/kdl/diem-tham-quan`, `/kdl/ma-giam-gia`, `/kdl/tat-toan-phi-san?loai=tro-gia`, `/san/ma-giam-gia`, `/san/kiem-duyet/{dich-vu,diem-tham-quan}`.

---

## 7. NC-06 — Tự động mặc định tồn vé = số tối đa & đồng bộ tồn tương lai khi sửa số lượng tối đa

- **Trạng thái:** `DONE` · **Liên quan:** `KDL-06`, `KDL-07`, `KDL-09`, `KDL-10`, `KH-04..05`, `KH-10..11`, `dvkdl_tonngay`, `dtq_tonngay` · **Ngày chốt:** 29/12/2026 · **Ưu tiên:** Cao
- **Bối cảnh:** Trước `NC-06`, khi KDL tạo sản phẩm, thêm khung giờ hoặc nhập giá cho đối tượng vé mới, bảng `*_tonngay` chưa có bản ghi nên trang khách vẫn báo *"Chưa mở bán"* dù đã `DA_DUYET`. Khi KDL sửa `*_sovetoidatrongngay`, các dòng tồn tương lai không được cập nhật theo số mới và sản phẩm đang `DA_DUYET` còn bị đẩy về `CHUA_GUI_DUYET`.

### 7.1. Quy tắc nghiệp vụ đã chốt (`1A – 2A – 3A – 4A – 5A`)
| Mã | Quy tắc |
|---|---|
| `BR-38` | **Thêm đối tượng vé mới (`1A`):** Ngay khi KDL lưu mức giá cho cặp `(sản phẩm, dtv_ma, kgpvkdl_ma)`, tự động khởi tạo `*_tonngay` từ thời điểm hiện tại về sau với `soluongton = sovetoida = *_sovetoidatrongngay` (`ON CONFLICT DO NOTHING` để khi chỉ đổi giá của cặp đang bán thì không reset tồn). |
| `BR-39` | **Thêm khung giờ mới (`1A`):** Khi gán thêm `kgpvkdl_ma` vào DV/DTQ (`POST/PUT .../:ma` hoặc `PUT .../:ma/khung-gio`), tự động khởi tạo `*_tonngay` mặc định `= *_sovetoidatrongngay` cho mọi đối tượng vé của sản phẩm đó (`ON CONFLICT DO NOTHING`). |
| `BR-40` | **Ranh giới thời gian *"từ thời điểm đó về sau"* (`2A`, múi giờ `Asia/Ho_Chi_Minh`):** Là các dòng có `ngay > today_vn` **hoặc** `(ngay = today_vn AND kgpvkdl_ketthuc > now_time_vn)`. Mọi dòng trước ranh giới này (ngày cũ & ca đã kết thúc trong hôm nay) là **tồn cũ bất biến 100%** (giữ nguyên cả `soluongton` và snapshot `sovetoida`). |
| `BR-41` | **Cập nhật khi sửa Số lượng tối đa (`3A`):** Khi KDL đổi `*_sovetoidatrongngay` sang giá trị mới `M` (`prev !== M`), trong cùng transaction cập nhật cột gốc `= M`, đồng thời `UPDATE` mọi dòng `*_tonngay` thuộc vùng *"từ thời điểm đó về sau"* thành `sovetoida = M, soluongton = M` và sinh bù cửa sổ 90 ngày tới. Nếu KDL chỉ sửa mô tả/tên mà giữ nguyên số tối đa (`prev === M`) thì tuyệt đối không reset tồn đang bán. |
| `BR-42` | **Thao tác vận hành không mất `DA_DUYET` (`4A`):** Mở endpoint riêng `PUT /api/kdl/{dich-vu\|diem-tham-quan}/:ma/so-ve-toi-da` (tương tự `PUT .../khung-gio` và `POST .../gia`) — cập nhật ngay mà không ghi `CHUA_GUI_DUYET`. |
| `BR-43` | **Phủ vô hạn ngày tương lai & Chỉnh ngoại lệ ngày lẻ (`5A`):** Kết hợp sinh sẵn 90 ngày + `Lazy Auto-Init` (`ensureRange` / `ensureSingle` với `ON CONFLICT DO NOTHING`) khi KDL xem lịch xa, Khách xem chi tiết 14 ngày, lọc ngày Khám phá, thêm Lịch trình hoặc khóa `FOR UPDATE` lúc Đặt đơn. Giữ `DailyStockBatchModal` cho nhu cầu giảm tồn / khóa `0 vé` ngày ngoại lệ. |

### 7.2. File triển khai & Kiểm thử
- **Backend:** `models/common/dvAutoStockModel.js` *(mới)*, `models/common/dtqAutoStockModel.js` *(mới)*, `services/kdl/productAutoStockService.js` *(mới)*, `kdlProductValidator.js`, `dichVuKdlModel.js`, `diemThamQuanModel.js`, `dichVuPriceStockModel.js`, `dtqPriceStockModel.js`, `dichVuKdlService.js`, `diemThamQuanService.js`, `dichVuKdlController.js`, `diemThamQuanController.js`, `kdlProductRoutes.js`, `publicDetailModel.js`, `publicExploreModel.js`, `publicDtqExploreModel.js`, `itineraryProductModel.js`, `lichTrinhItemService.js`, `lichTrinhService.js`, `lichTrinhCloneService.js`, `checkoutGuardHelper.js`.
- **Frontend:** `hooks/useKdlProductCrud.js` *(mới)*, `useKdlDichVu.js`, `useKdlDtq.js`, `kdlDichVuService.js`, `kdlDtqService.js`, `useKdlProductEditorSave.js`, `KdlProductEditorPage.jsx`, `ProductEditorActionBar.jsx`, `ProductEditorForm.jsx`, `useProductSchedule.js`, `PriceStockScheduleModal.jsx`, `ScheduleToolbar.jsx`, `DailyStockBatchModal.jsx`, `KdlDichVuPage.jsx`, `KdlDiemThamQuanPage.jsx`.
- **Kiểm thử:** `backend/tests/auto_stock_sync.test.js` (`AutoStock.1` → `AutoStock.9`).

---

## 8. NC-07 — Chuẩn hóa toàn bộ thuộc tính `*_gps` sang Đường dẫn Google Maps & gỡ bỏ Leaflet

- **Trạng thái:** `DONE` · **Liên quan:** `KDL-01`, `KDL-02`, `KH-04`, `KH-05`, `KH-18`, `KH-19`, `SAN-11`, `dia_chi.dc_gps`, `tinh.th_gps`, `xa.xa_gps` · **Ngày chốt:** 29/12/2026 · **Ưu tiên:** Cao
- **Bối cảnh:** Toàn hệ thống chuyển sang **chỉ sử dụng Google Maps (0% Leaflet / OpenStreetMap)**. Mọi thuộc tính `*_gps` (`dia_chi.dc_gps`, `tinh.th_gps`, `xa.xa_gps` — đều đã có kiểu `TEXT`) lưu đường dẫn liên kết Google Maps thay cho chuỗi tọa độ `"lat,lng"`.

### 8.1. Quy tắc nghiệp vụ đã chốt (`1B – 2B – 3A – 4A – 5A – 6A`)
| Mã | Quy tắc |
|---|---|
| `BR-44` | **Thuần Google Maps 100% (`1B`):** Gỡ bỏ hoàn toàn thư viện `leaflet`, `leaflet.css`, `GpsMapPicker.jsx` và `KdlClusterMapView.jsx` khỏi toàn hệ thống. |
| `BR-45` | **Ô nhập đường dẫn Google Maps tối giản cho KDL (`2B`):** Trang Đăng ký KDL & Hồ sơ KDL dùng `GoogleMapLinkField.jsx` (không nhúng `iframe`), có nút hỗ trợ mở nhanh Google Maps theo `[dc_mota, xa_ten, th_ten]` hoặc `xa_gps` / `th_gps` và nút kiểm tra mở liên kết ở tab mới; không tự gán đè `th_gps`/`xa_gps` vào `dc_gps` khi đổi Tỉnh/Xã. |
| `BR-46` | **Validate whitelist URL Google Maps chính chủ (`3A`):** `validateGps` bắt buộc nhập `dc_gps` (`<= 2000` ký tự), chỉ nhận `http(s)://` thuộc `maps.app.goo.gl/...`, `goo.gl/maps/...`, `maps.google.com(.vn)` và `(www.)google.com(.vn)/maps...`; chặn `422` với tọa độ trần `"lat,lng"`, link nhúng `/maps/embed`, domain lạ và `javascript:` (chống XSS). |
| `BR-47` | **Đồng bộ dữ liệu 3 bảng `dia_chi`, `tinh`, `xa` (`4A`):** Cập nhật `staticData.js`, `seed.js`, toàn bộ 34 tỉnh + 3.321 xã trong `import_tinh_xa.sql` (ghép kèm tên Tỉnh cho `xa_gps` chống trùng tên xã) và cung cấp cặp migration `002_gps_to_google_maps_url.sql` (+ `.down.sql`). |
| `BR-48` | **Liên kết mở Google Maps xuyên suốt (`5A`):** Dùng `resolveGoogleMapsUrl()` an toàn ở `KdlHeroProfileCard` (Chi tiết & Khám phá KDL), `KdlCard` (Trang chủ, Danh sách KDL, Yêu thích), `MobileTicketPassCard` (nút *"Chỉ đường Google Maps"* trên Vé điện tử) và `SanTaiKhoanLookupPage` (Tra cứu KDL bên Admin Sàn). |

### 8.2. File triển khai & Kiểm thử
- **CSDL & Seed:** `db/migrations/002_gps_to_google_maps_url.sql` *(mới)*, `002_gps_to_google_maps_url.down.sql` *(mới)*, `001_init_schema.sql` *(comment)*, `db/seeds/staticData.js`, `db/seeds/seed.js`, `db/maintenance/import_tinh_xa.sql`.
- **Backend:** `validators/common/rules.js`, `validators/kdl/kdlAuthValidator.js`, `models/common/publicKdlExploreModel.js`, `services/common/publicExploreService.js`, `models/kh/khTicketReadModel.js`, `services/kh/khTicketPassService.js`, `models/san/sanAccountLookupModel.js`, `services/san/sanAccountLookupService.js`.
- **Frontend:** `utils/googleMaps.js` *(mới)*, `components/common/GoogleMapLinkField.jsx` *(mới)*, xóa `GpsMapPicker.jsx` & `KdlClusterMapView.jsx`, gỡ `leaflet` khỏi `package.json` & `index.css`, cập nhật `KdlRegisterPage.jsx`, `KdlProfilePage.jsx`, `KdlInfoGpsForm.jsx`, `KdlHeroProfileCard.jsx`, `KdlCard.jsx`, `MobileTicketPassCard.jsx`, `KhHomePage.jsx`, `KdlListPage.jsx`, `usePublicHome.js`, `SanTaiKhoanLookupPage.jsx`.
- **Kiểm thử:** `backend/tests/google_maps_url.test.js` (`GMAPS.1` → `GMAPS.4`), `passwordConfirm.test.js`, `slice_3A.test.js` — toàn bộ `252/252` test Backend PASS & `vite build` PASS.

---

## 9. Khung cho NC-08 trở đi

Khi có nâng cấp mới, sao chép khung sau và thay số:

```markdown
## 7. NC-05 — <Tên tính năng>
- Trạng thái / Liên quan / Ngày chốt / Ưu tiên
### 7.1 Bối cảnh & hiện trạng
### 7.2 Mục tiêu / Không mục tiêu
### 7.3 Mô hình & định nghĩa
### 7.4 Quy tắc nghiệp vụ (BR-xx)
### 7.5 Luồng end-to-end
### 7.6 Thiết kế dữ liệu
### 7.7 Thiết kế API
### 7.8 Thiết kế UI
### 7.9 Ảnh hưởng & file dự kiến đụng
### 7.10 Kiểm thử & tiêu chí nghiệm thu
### 7.11 Rủi ro & câu hỏi mở
### 7.12 Quyết định thiết kế (ADR)
```

---

## Phụ lục A — Checklist E2E cho mỗi nâng cấp

- [ ] Đã đọc `docs/09_handover_state_and_traps.md` và playbook liên quan.
- [ ] Đã xác nhận tên bảng/cột trong `schema_postgresql.sql` (NO-FAB).
- [ ] Model → Service → Validator → Controller → Route đã nối.
- [ ] FE Service → Hook → Page/Component đã nối.
- [ ] Không lộ `*_ma` ra UI/URL.
- [ ] Có test cho quy tắc nghiệp vụ mới.
- [ ] `npm test` (backend) PASS.
- [ ] `npm run build` (frontend) PASS.
- [ ] Đã đồng bộ docs 01–10 và file 11.

## Phụ lục B — Lịch sử phiên bản

| Ngày | Phiên bản | Nội dung |
|---|---|---|
| 29/12/2026 | `v1.4` | Triển khai `NC-07` (chuẩn hóa `*_gps` sang Đường dẫn Google Maps & gỡ bỏ hoàn toàn Leaflet); 252/252 test backend PASS, `vite build` PASS; đồng bộ toàn bộ docs + `XemTaiLieu.html` |
| 27/12/2026 | `v1.3` | Triển khai `NC-03` (chế độ xem thẻ cho 5 trang danh mục); guard 3/3 + `vite build` PASS; đồng bộ docs 10/11 |
| 27/12/2026 | `v1.2` | Triển khai `NC-02` (xem biểu phí theo thời điểm); 211/211 test backend PASS, `vite build` PASS; đồng bộ docs 07/09/10 + playbook `chang_2` |
| 27/12/2026 | `v1.1` | Triển khai xong `NC-01`; 205/205 test backend PASS, `vite build` PASS; đồng bộ docs 02/03/07/09/10 + playbook `chang_2` |
| 27/12/2026 | `v1.0` | Tạo file 11; chốt đặc tả `NC-01` (hẹn lịch phí chiết khấu + thông báo KDL) |
