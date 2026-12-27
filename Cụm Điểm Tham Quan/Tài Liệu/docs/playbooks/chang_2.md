# Playbook Chặng 2 — Danh mục Gốc Sàn, Cấu hình KDL, Sản phẩm DV/DTQ & Kiểm duyệt (`2A → 2D`)

> **Bắt buộc đọc trước:** `AGENTS.md` và `docs/09_handover_state_and_traps.md` (đặc biệt mục **Bẫy SQL #1 → #10**).
> **Khả năng chạy song song Đa Mô hình:** Gói **`2A`** (nhánh `san/*`) và Gói **`2B`** (nhánh `kdl/*`) độc lập 100%, hai mô hình khác nhau có thể code đồng thời mà không đụng bất kỳ file nào của nhau. Sau khi `2A` + `2B` xong thì làm `2C` → `2D`.

---

## Gói `2A` — Danh mục Gốc Admin Sàn & Cây Ngành Dịch vụ – Chiết khấu (`[SAN-02..05]`)

### 1. Bảng SQL & Tên cột chính xác (Cấm sai)
- `doi_tuong_ve`: `dtv_ma` (`PK`, prefix `'DTV'`), `dtv_ten`, `dtv_mota`
- `nganhang`: `nhg_ma` (`PK`, prefix `'NHG'`), `nhg_ten`, `nhg_logo`, `nhg_bin`
- `loaidichvukdl`: **`ldvkql_ma`** (`PK`, prefix `'LDV'` — **chú ý chữ `q`**!), `ldvkql_ten`, `ldvkql_mota`, `ldvkql_icon`, `ldvkql_danhgia` (`NUMERIC(3,2)`, chỉ đọc, mặc định `0.00`)
- `loaidiemthamquan`: `ldtq_ma` (`PK`, prefix `'LDTQ'`), `ldtq_ten`, `ldtq_mota`, `ldtq_icon`, `ldtq_danhgia` (`NUMERIC(3,2)`, chỉ đọc, mặc định `0.00`)
- `nganhdichvu`: `ndv_ma` (`PK`, prefix `'NDV'`), `ndv_ten`, `ndv_mota`, `ndv_icon`, `ndv_ma_cha` (`FK -> nganhdichvu.ndv_ma`, `NULL` nếu là ngành gốc)
- `phichieckhausan`: `PK = (ndv_ma, stmdtdl_ma, pcks_thoidiem)`, cột `pcks_thoidiem` (`TIMESTAMPTZ`), `pcks_phantram` (`NUMERIC(5,2)` từ `0` đến `100`), `ndv_ma`, `stmdtdl_ma` (**chú ý viết `chieckhau` có chữ `c`**)
- **CẤM TUYỆT ĐỐI** tạo API CRUD cho 5 bảng tĩnh: `tinh`, `xa`, `trangthaiduyet`, `trangthaidon`, `phuongthucthanhtoan`.

### 2. Danh sách File tạo mới / cập nhật (Giữ dưới trần số dòng `docs/08 §1`)
- **Backend:**
  - `backend/src/validators/san/sanCatalogValidator.js`
  - `backend/src/models/san/sanBaseCatalogModel.js` (`doi_tuong_ve`, `nganhang`, `loaidichvukdl`, `loaidiemthamquan` — ≤ 140 dòng)
  - `backend/src/models/san/sanNganhChietKhauModel.js` (`nganhdichvu` cây đệ quy + `phichieckhausan` — ≤ 140 dòng)
  - `backend/src/services/san/sanBaseCatalogService.js` (≤ 180 dòng)
  - `backend/src/services/san/sanNganhChietKhauService.js` (≤ 180 dòng)
  - `backend/src/controllers/san/sanBaseCatalogController.js` (≤ 70 dòng)
  - `backend/src/controllers/san/sanNganhChietKhauController.js` (≤ 70 dòng)
  - `backend/src/routes/san/sanCatalogRoutes.js` (≤ 40 dòng) → nối vào `sanProtectedRoutes` trong `backend/src/routes/san/sanRoutes.js`
  - Mở thêm 4 endpoint đọc danh mục công khai trong `danhMucChungModel.js` / `danhMucChungService.js` / `danhMucChungController.js` / `danhMucChungRoutes.js`:
    - `GET /api/public/danh-muc/doi-tuong-ve`
    - `GET /api/public/danh-muc/loai-dich-vu`
    - `GET /api/public/danh-muc/loai-diem-tham-quan`
    - `GET /api/public/danh-muc/nganh-dich-vu` (trả danh sách kèm `is_leaf: boolean` và `pcks_phantram_hien_hanh`)
  - `backend/tests/slice_2A.test.js`
- **Frontend:**
  - `frontend/src/services/san/sanCatalogService.js` (≤ 60 dòng) & bổ sung 4 hàm đọc vào `frontend/src/services/common/danhMucChungService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useSanBaseCatalog.js` & `frontend/src/hooks/useSanNganhTree.js` (≤ 120 dòng/file)
  - `frontend/src/components/san/NganhTreeItem.jsx` & `frontend/src/components/san/ChietKhauHistoryModal.jsx` (≤ 150 dòng/file)
  - `frontend/src/pages/admin/SanNganhDichVuPage.jsx`, `SanPhanLoaiPage.jsx`, `SanDoiTuongVePage.jsx`, `SanNganHangPage.jsx` (≤ 300 dòng/file)
  - Cập nhật `frontend/src/routes/AdminRoutes.jsx`: thay 4 `<MilestonePlaceholderPage />` ở `nganh-dich-vu`, `phan-loai`, `doi-tuong-ve`, `ngan-hang`.

### 3. Hợp đồng API (`Role: 'SAN'`)
| Method & Path | Payload / Query | Quy tắc nghiệp vụ & Mã lỗi bắt buộc |
|---|---|---|
| `GET/POST/PUT/DELETE /api/san/doi-tuong-ve[/:dtvMa]` | `{ dtv_ten, dtv_mota }` | Sinh mã `nextCode('DTV', 'doi_tuong_ve', 'dtv_ma')`. Xóa vướng FK trả `409 FK_CONSTRAINT`. |
| `GET/POST/PUT/DELETE /api/san/ngan-hang[/:nhgMa]` | `{ nhg_ten, nhg_bin, nhg_logo }` | Validate `nhg_bin` chỉ gồm chữ số (`4..10` ký tự); hỗ trợ upload logo hoặc URL logo. |
| `GET/POST/PUT/DELETE /api/san/loai-dich-vu[/:ldvMa]` | `{ ldvkql_ten, ldvkql_mota, ldvkql_icon }` | Khi tạo mới đặt `ldvkql_danhgia = 0`. Không cho sửa `ldvkql_danhgia` qua form CRUD. |
| `GET/POST/PUT/DELETE /api/san/loai-diem-tham-quan[/:ldtqMa]` | `{ ldtq_ten, ldtq_mota, ldtq_icon }` | Khi tạo mới đặt `ldtq_danhgia = 0`. |
| `GET /api/san/nganh-dich-vu[?tai_thoi_diem=ISO]` | — | Trả `{ nodes, thoi_diem_xem, la_hien_tai }`; `nodes` là mảng phẳng kèm `is_leaf`, `so_con`, `pcks_phantram_hien_hanh`, `pcks_thoidiem_hien_hanh`, `pcks_phantram_sap_ap_dung`, `pcks_thoidiem_sap_ap_dung`. Không truyền `tai_thoi_diem` ⇒ mức đang áp dụng tại `NOW()` của server. |
| `POST /api/san/nganh-dich-vu` | `{ ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha }` | Nếu `ndv_ma_cha` hiện đang có `phichieckhausan` HOẶC đang được gán trong `dichvu_kdl.ndv_ma` / `diem_tham_quan.ndv_ma` → chặn `409 CONFLICT` (*"Ngành cha đang là ngành lá có biểu phí/sản phẩm, không thể thêm ngành con"*). |
| `PUT /api/san/nganh-dich-vu/:ndvMa` | `{ ndv_ten, ndv_mota, ndv_icon, ndv_ma_cha }` | Chặn vòng lặp cha–con (`ndv_ma_cha` trùng `ndvMa` hoặc là hậu duệ của `ndvMa` → `422 VALIDATION_ERROR`); kiểm tra điều kiện nút lá của `ndv_ma_cha` mới như khi `POST`. |
| `DELETE /api/san/nganh-dich-vu/:ndvMa` | — | Nếu có ngành con hoặc đã có `phichieckhausan` / sản phẩm → chặn `409`. |
| `GET /api/san/nganh-dich-vu/:ndvMa/chiec-khau[?tai_thoi_diem=ISO]` | — | Lịch sử `phichieckhausan` sắp xếp `pcks_thoidiem DESC`, mỗi dòng kèm `trang_thai` (`SAP_AP_DUNG` \| `DANG_AP_DUNG` \| `DA_AP_DUNG`, **luôn tính theo `NOW()` thật**) và `hieu_luc_tai_moc` (chỉ để tô sáng mốc đang hiệu lực tại `tai_thoi_diem`). |
| `GET /api/san/nganh-dich-vu/:ndvMa/chiec-khau/tac-dong` | — | Xem trước số KDL/DV/DTQ sẽ nhận thông báo + mức hiện hành. |
| `POST /api/san/nganh-dich-vu/:ndvMa/chiec-khau` | `{ pcks_phantram, pcks_thoidiem? }` | `0 <= pcks_phantram <= 100`. **Chỉ cho phép thêm nếu `:ndvMa` là nút lá** (`so_con === 0`, nếu có con ném `422 VALIDATION_ERROR`). Ghi `stmdtdl_ma = req.auth.stmdtdl_ma`; `pcks_thoidiem` rỗng ⇒ `NOW()` (áp dụng ngay), có giá trị ⇒ mốc hẹn phải `>= NOW() + 24h`. Trong cùng transaction gửi `thongbao_kdl` cho từng KDL bị ảnh hưởng. |
| `PUT /api/san/nganh-dich-vu/:ndvMa/chiec-khau?thoidiem=...` | `{ pcks_phantram, pcks_thoidiem? }` | Chỉ sửa mốc **chưa hiệu lực** (`pcks_thoidiem > NOW()`); mốc đã áp dụng trả `422`. |
| `DELETE /api/san/nganh-dich-vu/:ndvMa/chiec-khau?thoidiem=...` | — | Chỉ hủy mốc **chưa hiệu lực**; mốc đã áp dụng trả `422`. Gửi thông báo hủy mốc cho KDL bị ảnh hưởng. |

### 4. Yêu cầu UI & Kiểm thử (`slice_2A.test.js`)
- **UI:** Tuyệt đối ẩn mọi mã `dtv_ma`, `nhg_ma`, `ldvkql_ma`, `ldtq_ma`, `ndv_ma` khỏi cột hiển thị bảng/cây. Cây Ngành dịch vụ hiển thị rõ nhãn **"Ngành lá (Cho phép gán SP & đặt % phí sàn)"** vs **"Ngành cha"**; chỉ nút lá mới hiện nút **"Cập nhật % chiết khấu"** & xem lịch sử mốc áp dụng.
- **Test bắt buộc:** Validate `%` ngoài `[0, 100]` bị chặn `422`; chặn gán chiết khấu cho ngành cha có ngành con (`422`); chặn vòng lặp `ndv_ma_cha` (`422`); mốc hẹn `< 24h`/quá khứ (`422`); mốc đã hiệu lực không sửa/hủy được; mỗi KDL chỉ nhận 1 thông báo; đơn cũ giữ snapshot chiết khấu (`slice_11.test.js`); xem biểu phí theo thời điểm dùng tham số (không `NOW()` cứng), `trang_thai` vẫn theo `NOW()` thật (`slice_12.test.js`); phân quyền `KH`/`KDL` gọi `/api/san/*` bị chặn `403`.

---

## Gói `2B` — Cấu hình Nội bộ KDL & Đề xuất Danh mục (`[KDL-03..05]`, `[KDL-11]`, `[KDL-13]`)

### 1. Bảng SQL & Tên cột chính xác (`kdl_ma` luôn lấy từ `req.auth.kdl_ma`)
- `khudichvu`: `kdv_ma` (`PK`, prefix `'KDV'`), `kdv_ten`, `kdv_mota`, `kdl_ma` *(chỉ 4 cột, không có GPS)*
- `danhmucdv_kdl`: `dmdvkdl_ma` (`PK`, prefix `'DMDV'`), `dmdvkdl_ten`, `dmdvkdl_mota`, `dmdvkdl_icon`, `kdl_ma`
- `danhmucdiemthamquan`: `dmdtq_ma` (`PK`, prefix `'DMDTQ'`), `dmdtq_ten`, `dmdtq_mota`, `dmdtq_icon`, `kdl_ma`
- `khunggiophucvu`: `kgpvkdl_ma` (`PK`, prefix `'KGPV'`), `kgpvkdl_ten`, `kgpvkdl_batdau` (`TIME`), `kgpvkdl_ketthuc` (`TIME`), `kgpvkdl_mota`, `kgpvkdl_trangthai` (`BOOLEAN`), `kdl_ma`
- `phuphihuydonkdl`: `pphd_kdl_ma` (`PK`, prefix `'PPHD'`), `pphd_kdl_ten`, `pphd_kdl_mota`, `pphd_kdl_thoigian` (`TIMESTAMPTZ`), `pphd_kdl_phantram` (`NUMERIC(5,2)`), `pphd_kdl_thoigiandoi` (`INTEGER` — số giờ), `kdl_ma`
- Đề xuất danh mục (`[KDL-11]`): gọi `notificationService.notifySan({ ten, noidung })` ghi vào `thongbao_san`.

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/validators/kdl/kdlConfigValidator.js`
  - `backend/src/models/kdl/kdlStructureModel.js` (`khudichvu`, `danhmucdv_kdl`, `danhmucdiemthamquan` — ≤ 140 dòng)
  - `backend/src/models/kdl/kdlTimeFeeModel.js` (`khunggiophucvu`, `phuphihuydonkdl` — ≤ 140 dòng)
  - `backend/src/services/kdl/kdlStructureService.js` (≤ 180 dòng)
  - `backend/src/services/kdl/kdlTimeFeeService.js` (≤ 180 dòng)
  - `backend/src/controllers/kdl/kdlStructureController.js` & `kdlTimeFeeController.js` (≤ 70 dòng/file)
  - `backend/src/routes/kdl/kdlConfigRoutes.js` (≤ 40 dòng) → nối vào `kdlProtectedRoutes` trong `backend/src/routes/kdl/khuDuLichRoutes.js`
  - `backend/tests/slice_2B.test.js`
- **Frontend:**
  - `frontend/src/services/kdl/kdlConfigService.js` (≤ 60 dòng)
  - `frontend/src/hooks/useKdlConfig.js` (≤ 120 dòng)
  - `frontend/src/pages/kdl/KdlKhuDichVuPage.jsx`, `KdlDanhMucPage.jsx` (2 tab: Danh mục Dịch vụ & Danh mục Điểm tham quan), `KdlKhungGioPage.jsx`, `KdlPhiHuyPage.jsx`, `KdlDeXuatDanhMucPage.jsx` (≤ 300 dòng/file)
  - Cập nhật `frontend/src/routes/KdlRoutes.jsx`: thay 5 `<MilestonePlaceholderPage />` ở `khu-dich-vu`, `danh-muc`, `khung-gio`, `phi-huy`, `de-xuat-danh-muc`.

### 3. Hợp đồng API (`Role: 'KDL'`) & Điều kiện biên bắt buộc
- `/api/kdl/khu-dich-vu[/:kdvMa]`, `/api/kdl/danh-muc-dich-vu[/:dmMa]`, `/api/kdl/danh-muc-dtq[/:dmMa]`:
  - Mọi câu `SELECT / UPDATE / DELETE` bắt buộc có `WHERE ... AND kdl_ma = $2` (`req.auth.kdl_ma`). Nếu không khớp `rowCount === 0` → ném `404 NOT_FOUND` hoặc `403 FORBIDDEN`.
- `/api/kdl/khung-gio[/:kgMa]`:
  - **Cấm ca qua đêm:** Chuẩn hóa `'HH:mm'` → `'HH:mm:00'`; bắt buộc `kgpvkdl_ketthuc > kgpvkdl_batdau` (nếu `<=` ném `422 VALIDATION_ERROR`: *"Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng một ngày"*).
  - **Quy tắc xóa an toàn (`AGENTS.md §3.5`):** Khi gọi `DELETE /api/kdl/khung-gio/:kgMa`, kiểm tra khung giờ đã xuất hiện trong `chitietlichtrinh_dvkdl` hoặc `chitietlichtrinh_dtq` chưa. Nếu **đã phát sinh** → **CẤM xóa cứng**, tự động chuyển sang `UPDATE khunggiophucvu SET kgpvkdl_trangthai = FALSE WHERE kgpvkdl_ma = $1 AND kdl_ma = $2` và trả `{ deactivated: true, message: 'Khung giờ đã phát sinh trong lịch trình nên được chuyển sang trạng thái Ngừng phục vụ' }`. Nếu chưa phát sinh ở bất kỳ bảng con nào thì cho xóa cứng.
- `/api/kdl/phi-huy` (`GET`, `POST`):
  - **Lưu lịch sử bất biến:** Mỗi lần KDL cập nhật chính sách phí hủy là `INSERT` 1 bản ghi mới với `pphd_kdl_thoigian = NOW()`, `0 <= pphd_kdl_phantram <= 100`, `pphd_kdl_thoigiandoi >= 0` (số giờ tối đa sau khi thanh toán còn được phép hủy). Bản ghi mới nhất (`ORDER BY pphd_kdl_thoigian DESC LIMIT 1`) là chính sách hiện hành; hiển thị bảng lịch sử các mốc cũ bên dưới, **không sửa/xóa bản ghi cũ**.
- `POST /api/kdl/de-xuat-danh-muc`:
  - Nhận `{ loai_de_xuat: 'NGANH_DV' | 'LOAI_DV' | 'LOAI_DTQ' | 'DOI_TUONG_VE', ten_de_xuat, mo_ta }` → gọi `notifySan` ghi thông báo tiêu đề `[Đề xuất danh mục] ...` kèm tên & email KDL đề xuất.

---

## Gói `2C` — Quản lý Dịch vụ, Điểm tham quan, Giá & Tồn vé Ngày (`[KDL-06..07]`, `[KDL-09..10]`)

### 1. Bảng SQL & Cảnh báo Bẫy Cột (Đọc cực kỹ!)
- **Nhóm Dịch vụ:**
  - `dichvu_kdl`: `dvkdl_ma` (`'DV'`), `dvkdl_ten`, `dvkdl_mota`, `dvkdl_sovetoidatrongngay` (`INT > 0`), `dvkdl_luotxem` (`0`), `dvkdl_luotthich` (`0`), `dvkdl_luotmua` (`0`), `dmdvkdl_ma`, **`ldvkql_ma`**, `ndv_ma`
  - `kdv_dichvu`: `(dvkdl_ma, kdv_ma)` — **bảng n-n, bắt buộc chọn `>= 1` `kdv_ma`** thuộc cùng `kdl_ma`!
  - `khunggio_dvkdl`: `(dvkdl_ma, kgpvkdl_ma)` — bắt buộc chọn `>= 1` khung giờ đang bật thuộc cùng `kdl_ma`
  - `hinhanhdvkdl`: `hadvkdl_ma` (`'HADV'`), `hadvkdl_link`, **`hadvkdl_thutu`**, `hadvkdl_mota`, `dvkdl_ma` (`>= 1` ảnh, ảnh đầu `hadvkdl_thutu = 0`)
  - `videodvkdl`: `vdvkdl_ma` (`'VDV'`), `vdvkdl_ten`, `vdvkdl_link`, **`vdvkdl_thuthu`** (**Bẫy #2: hai chữ `th`!**), `dvkdl_ma`
  - `chitiet_tt_duyet_dvkdl`: **`ct_tt_duyet_dvkdl_thoidiem`**, **`ct_tt_duyet_dvkdl_noidung`**, `dvkdl_ma`, `ttduyet_ma`
  - `gia_dvkdl`: `PK = (dtv_ma, dvkdl_ma, kgpvkdl_ma, gdvkdl_thoidiem)`, cột `gdvkdl_thoidiem`, `gdvkdl_gia` (`NUMERIC(14,2) >= 0`)
  - `dvkdl_tonngay`: `PK = (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay)`, cột `dvkdlton_ngay` (`DATE`), `dvkdlton_soluongton`, **`dvkdlton_sovetoidatrongngay`**
- **Nhóm Điểm tham quan:**
  - `diem_tham_quan`: `dtq_ma` (`'DTQ'`), `dtq_ten`, `dtq_mota`, `dtq_sovetoidatrongngay` (`INT > 0`), `dtq_luotxem` (`0`), `dtq_luotthich` (`0`), `dtq_luotmua` (`0`), `dmdtq_ma`, **`kdv_ma`** (FK trực tiếp 1 khu dịch vụ!), `ldtq_ma`, `ndv_ma`
  - `khunggio_dtq`: `(dtq_ma, kgpvkdl_ma)`
  - `hinhanhdtq`: `hadtq_ma` (`'HADTQ'`), `hadtq_link`, `hadtq_mota`, **`hadtq_sothutu`** (**Bẫy #3: `sothutu`!**), `dtq_ma`
  - `videodtq`: `vdtq_ma` (`'VDTQ'`), `vdtq_ten`, `vdtq_link`, **`vdtq_thutu`**, `dtq_ma`
  - `chitiet_ttd_dtq`: **`ctd_dtq_thoidiem`**, **`ctd_dtq_noidung`**, `dtq_ma`, `ttduyet_ma` (**Bẫy #7**)
  - `giathamquan` (**Bẫy #4: không phải `gia_dtq`!**): `PK = (dtq_ma, dtv_ma, kgpvkdl_ma, gtq_thoidiem)`, cột `gtq_thoidiem`, `gtq_gia`
  - `dtq_tonngay`: `PK = (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay)`, cột `dtqton_ngay`, **`dtqton_sovetoida`** (**Bẫy #5: ngắn hơn bên DV!**), `dtqton_soluongton`

### 2. Danh sách File tạo mới / cập nhật
- **Backend:**
  - Mở rộng `backend/src/shared/services/ownershipGuard.js`: thêm `assertKdvListOwnedByKdl`, `assertKhungGioListOwnedByKdl`, `assertDanhMucDvOwnedByKdl`, `assertDanhMucDtqOwnedByKdl`, `assertLeafNganhDichVu`.
  - `backend/src/validators/kdl/kdlProductValidator.js`
  - `backend/src/models/kdl/dichVuKdlModel.js`, `dichVuPriceStockModel.js` (≤ 140 dòng/file)
  - `backend/src/models/kdl/diemThamQuanModel.js`, `dtqPriceStockModel.js` (≤ 140 dòng/file)
  - `backend/src/services/kdl/dichVuKdlService.js`, `diemThamQuanService.js` (≤ 180 dòng/file)
  - `backend/src/controllers/kdl/dichVuKdlController.js`, `diemThamQuanController.js` (≤ 70 dòng/file)
  - `backend/src/routes/kdl/kdlProductRoutes.js` (≤ 40 dòng) → nối vào `khuDuLichRoutes.js`
  - `backend/tests/slice_2C.test.js`
- **Frontend:**
  - `frontend/src/services/kdl/kdlDichVuService.js` & `kdlDtqService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useKdlDichVu.js` & `useKdlDtq.js` (≤ 120 dòng/file)
  - `frontend/src/components/kdl/ProductFormModal.jsx`, `PriceMatrixModal.jsx`, `DailyStockBatchModal.jsx` (dùng chung giao diện cấu hình ma trận Giá `[Đối tượng vé × Khung giờ]` và Mở bán tồn vé hàng loạt từ `tu_ngay` đến `den_ngay` cho cả DV & DTQ — ≤ 150 dòng/file)
  - `frontend/src/pages/kdl/KdlDichVuPage.jsx` & `KdlDiemThamQuanPage.jsx` (≤ 300 dòng/file)
  - Cập nhật `frontend/src/routes/KdlRoutes.jsx`: thay `dich-vu` và `diem-tham-quan`.

### 3. Quy tắc Nghiệp vụ & Biên Bắt buộc
1. **Kiểm tra chéo quyền sở hữu & Ngành lá:** Mọi `dmdvkdl_ma`/`dmdtq_ma`, `kdv_ma`, `kgpvkdl_ma` gửi lên phải thuộc `req.auth.kdl_ma` (sai ném `403 FORBIDDEN`). `ndv_ma` bắt buộc là **nút lá cuối** (có ngành con ném `422 VALIDATION_ERROR`).
2. **Tự động chuyển trạng thái duyệt khi sửa nội dung vs Giữ nguyên khi sửa Giá/Tồn:**
   - Khi `POST` tạo mới DV/DTQ **hoặc** `PUT` cập nhật thông tin mô tả / phân loại / khu dịch vụ / khung giờ / thêm-xóa ảnh-video: tự động `INSERT` dòng mới `ttduyet_ma = 'CHUA_GUI_DUYET'` vào `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq`.
   - Khi thêm mức Giá mới (`POST .../gia` → `INSERT` dòng mới với `NOW()`, `kgpvkdl_ma` phải thuộc `khunggio_dvkdl`/`khunggio_dtq`) **hoặc** mở bán / cập nhật Tồn vé ngày (`POST .../ton-ngay` theo dải ngày `tu_ngay..den_ngay`, tối đa 90 ngày/lần, `0 <= soluongton <= sovetoida <= product.sovetoidatrongngay`): **TUYỆT ĐỐI KHÔNG** ghi lại `CHUA_GUI_DUYET` (sản phẩm đang `DA_DUYET` vẫn tiếp tục bán bình thường!).
3. **Sinh sẵn `dvkdl_slug` / `dtq_slug`:** Mọi item trả ra API đều đính kèm `dvkdl_slug: encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma)` (hoặc `dtq_slug`) để trên bảng quản lý của KDL, cột Tên Dịch vụ / Tên Điểm tham quan bọc `<EntityNewTabLink type="dich-vu|diem-tham-quan" slug={...} label={...} />` bấm mở ngay trang Preview ở tab mới!

---

## Gói `2D` — Luồng Gửi duyệt, Kiểm duyệt Sàn & Trang Chi tiết kèm Chế độ `Preview` (`[KDL-08]`, `[SAN-06..07]`, `[KH-05]`)

### 1. Danh sách File tạo mới / cập nhật
- **Backend:**
  - `backend/src/models/san/sanModerationModel.js` (≤ 140 dòng)
  - `backend/src/models/common/publicDetailModel.js` (truy vấn chi tiết KDL, DV, DTQ kèm media, khung giờ, bảng giá mới nhất theo `(dtv_ma, kgpvkdl_ma)`, lịch sử trạng thái duyệt mới nhất — ≤ 140 dòng)
  - `backend/src/services/san/sanModerationService.js` & `backend/src/services/common/publicDetailService.js` (≤ 180 dòng/file)
  - Bổ sung action `submitForReview` vào `dichVuKdlService.js` & `diemThamQuanService.js` (`POST /api/kdl/dich-vu/:dvkdlMa/gui-duyet`, `POST /api/kdl/diem-tham-quan/:dtqMa/gui-duyet`)
  - `backend/src/controllers/san/sanModerationController.js` & `backend/src/controllers/common/publicDetailController.js` (≤ 70 dòng/file)
  - `backend/src/routes/san/sanModerationRoutes.js` (nối vào `sanRoutes.js`) & `backend/src/routes/common/publicDetailRoutes.js` (mount tại `/api/public/chi-tiet` hoặc `/api/public` trong `routes/index.js`, gắn `optionalVerifyToken`)
  - `backend/tests/slice_2D.test.js`
- **Frontend:**
  - `frontend/src/services/san/sanModerationService.js` & `frontend/src/services/common/publicCatalogService.js` (≤ 60 dòng/file)
  - `frontend/src/hooks/useSanModeration.js` & `frontend/src/hooks/useEntityDetail.js` (≤ 120 dòng/file)
  - `frontend/src/components/common/PreviewModeBanner.jsx` & `MediaGalleryViewer.jsx` (≤ 150 dòng/file)
  - `frontend/src/pages/admin/SanDuyetDichVuPage.jsx` & `SanDuyetDtqPage.jsx` (≤ 300 dòng/file)
  - `frontend/src/pages/kh/KdlDetailPage.jsx`, `DichVuDetailPage.jsx`, `DtqDetailPage.jsx` (≤ 300 dòng/file)
  - Cập nhật `AdminRoutes.jsx` (`duyet-dich-vu`, `duyet-diem-tham-quan`) và `KhRoutes.jsx` (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`).

### 2. Thuật toán & Điều kiện biên Cốt lõi
1. **5 Chốt kiểm tra bắt buộc khi KDL bấm Gửi duyệt (`POST .../gui-duyet`):**
   - Trạng thái hiện tại phải là `'CHUA_GUI_DUYET'` hoặc `'DA_TU_CHOI'` (nếu đang `'CHUA_DUYET'` hoặc `'DA_DUYET'` → `409 CONFLICT`).
   - **Chốt SePay KDL:** Phải tồn tại bản ghi `thongtinnhantien_kdl` của `kdl_ma` có `ttnt_kdl_macdinh = TRUE AND ttnt_kdl_webhook_secret IS NOT NULL`. Thiếu → `422 VALIDATION_ERROR`.
   - **Chốt Phí hủy KDL:** Phải tồn tại ít nhất 1 bản ghi `phuphihuydonkdl` của `kdl_ma`. Thiếu → `422 VALIDATION_ERROR`.
   - **Chốt Biểu phí Sàn:** Ngành lá `ndv_ma` của mục đó đã có ít nhất 1 dòng `phichieckhausan`. Thiếu → `422 VALIDATION_ERROR` (*"Ngành dịch vụ này chưa được Sàn cấu hình % phí chiết khấu"*).
   - **Chốt Đủ thông tin sản phẩm:** Có `>= 1` ảnh, `>= 1` khung giờ đang bật (`kgpvkdl_trangthai = TRUE`), và `>= 1` mức giá trong `gia_dvkdl` / `giathamquan`.
   - Hợp lệ → `INSERT` dòng mới `ttduyet_ma = 'CHUA_DUYET'` (**Bẫy #8: không phải `CHO_DUYET`!**) + gọi `notifySan`.
2. **Admin Sàn Kiểm duyệt (`POST /api/san/kiem-duyet/dich-vu/:dvkdlMa` & `.../diem-tham-quan/:dtqMa`):**
   - Body: `{ ttduyet_ma: 'DA_DUYET' | 'DA_TU_CHOI' | 'DINH_CHI', noidung }`.
   - Khi `DA_TU_CHOI` hoặc `DINH_CHI`, bắt buộc `noidung` không rỗng (`>= 5` ký tự).
   - Ghi dòng lịch sử mới vào `chitiet_tt_duyet_dvkdl` / `chitiet_ttd_dtq` + gọi `notifyKdl` gửi kết quả kèm lý do cho KDL sở hữu.
   - Trên bảng danh sách chờ duyệt của Sàn, cột **Tên KDL** và **Tên DV / DTQ** bắt buộc dùng `<EntityNewTabLink />` để Admin bấm mở tab mới xem trực tiếp giao diện hiển thị thực tế trước khi bấm Duyệt!
3. **Logic Chế độ Xem trước nội bộ (`Preview Mode`) tại `GET /api/public/dich-vu/:slug` & `GET /api/public/diem-tham-quan/:slug`:**
   - Route gắn `optionalVerifyToken`. Giải mã `ma = decodeEntitySlug(req.params.slug)`.
   - Nếu trạng thái duyệt mới nhất `=== 'DA_DUYET'`: tăng `*_luotxem = *_luotxem + 1`, trả `{ ...detail, is_preview: false }`.
   - Nếu trạng thái duyệt mới nhất `!== 'DA_DUYET'`:
     - Kiểm tra `const canPreview = req.auth?.role === 'SAN' || (req.auth?.role === 'KDL' && req.auth.kdl_ma === detail.kdl_ma);`
     - Nếu `canPreview === true`: **không tăng `luotxem`**, trả `{ ...detail, is_preview: true }` (FE hiển thị `<PreviewModeBanner />` nêu rõ trạng thái hiện tại + lý do từ chối/đình chỉ nếu có, và vô hiệu hóa nút đặt vé).
     - Nếu `canPreview === false`: ném `404 NOT_FOUND`.
   - Ghi chú hạ tầng có sẵn: `EntityNewTabLink.jsx` và `axiosClient.js` đã tự động gắn `?preview=san` / `?preview=kdl` và gửi đúng Bearer token của Sàn / KDL khi mở tab mới từ Dashboard, nên `optionalVerifyToken` ở Backend sẽ nhận diện chính xác `req.auth` kể cả khi trình duyệt đang đăng nhập đồng thời cả 3 vai trò!
