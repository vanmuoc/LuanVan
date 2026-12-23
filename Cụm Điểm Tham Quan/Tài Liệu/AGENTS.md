# AGENTS.md — Quy ước dự án Sàn TMĐT Du lịch (Cụm Điểm Tham Quan)

Tài liệu này là điểm vào đầu tiên cho AI Agent trước khi viết code backend, frontend, migration hoặc test.

## 1. Tài liệu nguồn
- Mô hình dữ liệu quan niệm (CDM): [cụm điểm tham quan.cdm](file:///D:/Lu%E1%BA%ADn%20V%C4%83n/C%E1%BB%A5m%20%C4%90i%E1%BB%83m%20Tham%20Quan/T%C3%A0i%20Li%E1%BB%87u/c%E1%BB%A5m%20%C4%91i%E1%BB%83m%20tham%20quan.cdm) (62 thực thể, 92 quan hệ)
- Schema PostgreSQL: [schema_postgresql.sql](file:///D:/Lu%E1%BA%ADn%20V%C4%83n/C%E1%BB%A5m%20%C4%90i%E1%BB%83m%20Tham%20Quan/T%C3%A0i%20Li%E1%BB%87u/schema_postgresql.sql) (68 bảng, 72 index)
- Chi tiết nghiệp vụ:
  - Phân quyền 3 vai trò: `docs/01_actors_permissions.md`
  - Luồng nghiệp vụ & thông báo: `docs/02_business_flows.md`
  - Dữ liệu tĩnh, enum & công thức: `docs/03_seed_enums_formulas.md`
  - Từ điển viết tắt: `docs/04_glossary.md`

## 2. Quy ước kỹ thuật bất di bất dịch
1. **Khóa mã (`*_ma`)**: Tất cả do hệ thống tự sinh, **KHÔNG cho sửa**, **KHÔNG hiển thị ở bất kỳ giao diện nào**.
2. **Tiền tệ & phần trăm**: Dùng `NUMERIC(14,2)` cho tiền (VND), `NUMERIC(5,2)` cho phần trăm (`0..100`), `NUMERIC(3,2)` cho điểm đánh giá (`0..5`). Không dùng `float`.
3. **Ngày & giờ**: Dùng `TIMESTAMPTZ` (múi giờ chuẩn `Asia/Ho_Chi_Minh`), `DATE` cho ngày tồn vé/lịch trình, `TIME` cho khung giờ phục vụ.
4. **Mật khẩu**: Chỉ lưu hash (`kh_matkhau`, `kdl_hashpass`, `stmdtdl_hashpass`); **không bao giờ trả về API**.
5. **Đăng nhập**:
   - Khách hàng (`khachhang`): đăng nhập bằng `kh_sdt` + mật khẩu.
   - Khu du lịch (`khudulich`): đăng nhập bằng `kdl_email` + mật khẩu (không cho sửa `kdl_ma`, `kdl_email`).
   - Admin sàn (`santhuongmaidientudulich`): đăng nhập bằng `stmdtdl_email` + mật khẩu (không cho sửa `stmdtdl_ma`, `stmdtdl_email`).
6. **Cô lập dữ liệu KDL (Tenant Isolation)**: Mọi thao tác CRUD của KDL bắt buộc lọc theo `kdl_ma` của chính tài khoản đăng nhập.

## 3. Quy tắc cấm (Negative Rules)
- **KHÔNG** tạo giao diện CRUD cho bảng dữ liệu tĩnh (`tinh`, `xa`, `trangthaiduyet`, `trangthaidon`).
- **KHÔNG** cho KDL chọn `ndv_ma` không phải nút lá (chỉ nút lá mới có phí chiết khấu).
- **KHÔNG** cho KDL A gán `kdv_ma`, `dmdvkdl_ma`, `dmdtq_ma`, `kgpvkdl_ma`, `mgg_kdl_ma` của KDL B.
- **KHÔNG** cho thêm/sửa/xóa `lichtrinh` hoặc `chitietlichtrinh_*` khi `lt_dadat = TRUE`.
- **KHÔNG** cho xóa cứng `khunggiophucvu` đã dùng trong lịch trình; dùng `kgpvkdl_trangthai = FALSE`.
- **KHÔNG** cho đánh giá khi hóa đơn chưa thanh toán/hoàn thành hoặc dịch vụ/điểm tham quan không thuộc hóa đơn đó.
- **KHÔNG** tự bịa công thức hay mã enum đang gắn nhãn `[TODO]` trong `docs/03_seed_enums_formulas.md` — hãy hỏi lại chủ dự án.

## 4. An toàn giao dịch (Concurrency)
- Khi checkout (`lichtrinh` → `hoadonkhudulich` + `hoadonkdltheokdl`), bắt buộc bọc trong **1 DB Transaction** và khóa dòng (`SELECT ... FOR UPDATE`) trên `dvkdl_tonngay`, `dtq_tonngay`, `magiamgiasan`, `magiamgiakhudulich` để tránh oversell/âm mã giảm giá.
