# AGENTS.md — Quy ước bất biến & Định tuyến cho AI Agent

**Dự án:** Sàn TMĐT Du lịch — Cụm Điểm Tham Quan (`Express 5 + PostgreSQL` · `React + Vite + Tailwind`)

Tài liệu này là **điểm vào bắt buộc đầu tiên** ở mọi phiên làm việc trước khi phân tích, sửa CSDL, viết backend, frontend hay test.

---

## 1. Bản đồ tài liệu & Bảng định tuyến đọc nhanh

- **Mô hình quan niệm (CDM):** [cụm điểm tham quan.cdm](file:///D:/Lu%E1%BA%ADn%20V%C4%83n/C%E1%BB%A5m%20%C4%90i%E1%BB%83m%20Tham%20Quan/T%C3%A0i%20Li%E1%BB%87u/c%E1%BB%A5m%20%C4%91i%E1%BB%83m%20tham%20quan.cdm) (66 thực thể gốc + 3 bảng đối soát SePay đã đồng bộ vào SQL)
- **Schema PostgreSQL (nguồn sự thật cột/bảng/ràng buộc):** [schema_postgresql.sql](file:///D:/Lu%E1%BA%ADn%20V%C4%83n/C%E1%BB%A5m%20%C4%90i%E1%BB%83m%20Tham%20Quan/T%C3%A0i%20Li%E1%BB%87u/schema_postgresql.sql) (74 bảng, 82 index)

| Khi làm tác vụ | Bắt buộc đọc thêm |
|---|---|
| Phân quyền / kiểm tra truy cập | `docs/01_actors_permissions.md` + `docs/08_architecture.md` (§5.4) |
| Luồng liên vai trò / SePay / thông báo | `docs/02_business_flows.md` |
| Enum, công thức tiền, đánh giá & quy ước dữ liệu | `docs/03_seed_enums_formulas.md` |
| Tra cứu tên viết tắt cột/bảng | `docs/04_glossary.md` |
| Code chức năng Khách hàng / Public | `docs/05_chuc_nang_khach_hang.md` + `docs/08_architecture.md` |
| Code chức năng Khu du lịch (KDL) | `docs/06_chuc_nang_kdl.md` + `docs/08_architecture.md` |
| Code chức năng Admin Sàn | `docs/07_chuc_nang_admin_san.md` + `docs/08_architecture.md` |
| Tạo khung dự án / API / UI / Review | `docs/08_architecture.md` (toàn bộ) |

---

## 2. Năm kỷ luật làm việc bất biến (Không có ngoại lệ)

### 2.1. Không bịa (`NO-FAB`)
- **CẤM** bịa tên bảng, tên cột, endpoint, hàm, biến môi trường, mã lỗi, thư viện hoặc kết quả test/build.
- Trước khi dùng bất kỳ định danh nào **phải đọc/grep** `schema_postgresql.sql` hoặc code thực tế để xác nhận.
- Chỉ báo *"đã kiểm / đã chạy test / đã build"* khi có output chạy thật; chưa chạy thì ghi rõ *"chưa chạy"*.
- Sửa file xong bắt buộc đọc kiểm tra lại; không tạo mock/dữ liệu hard-code giả để lấp chỗ trống khi bàn giao.

### 2.2. Hỏi lại khi mơ hồ & Chế độ "Chỉ bàn phương án" (`CLARIFY`)
- Gặp yêu cầu mơ hồ hoặc hai tài liệu mâu thuẫn → **DỪNG và HỎI trước khi code** (tự tra tài liệu trước, không hỏi điều đã ghi rõ).
- Khi hỏi phải đưa ra **dạng trắc nghiệm A/B/C** (tối đa 4 lựa chọn, phương án khuyến nghị đứng đầu).
- **Chế độ "Chỉ bàn phương án":** Khi người dùng nói *"chỉ bàn"*, *"thảo luận trước"*, *"chưa code"*, *"chưa sửa xóa gì"* → **tuyệt đối không tạo/sửa/xóa file**. Kể cả sau khi người dùng chọn đáp án A/B/C, chỉ tóm tắt phương án chốt + danh sách file dự kiến đụng và chờ lệnh cho phép rõ ràng (*"làm đi"*, *"thực hiện đi"*).

### 2.3. Quyền CSDL (`DB-RO`)
- Được phép `SELECT` kiểm tra và `INSERT`/`UPDATE`/`DELETE` dữ liệu kiểm thử tạm (phải dọn sạch sau khi test).
- **CẤM tự chạy DDL** (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `GRANT`, `REVOKE`) trực tiếp lên DB đang chạy và **cấm tự sửa `.env`**.
- Khi cần thay đổi cấu trúc CSDL: tạo file SQL đánh số tăng dần trong `backend/db/migrations/` (kèm `.down.sql`), cung cấp lệnh chạy + lệnh kiểm chứng để chủ dự án tự chạy.

### 2.4. Không tự ý Git Commit / Push (`GIT-SAFE`)
- **CẤM** tự chạy `git add`, `git commit`, `git push`, `git reset --hard`, `git checkout -- .`, tạo/xóa branch khi chưa được yêu cầu rõ bằng lời.
- Chỉ được chạy `git status`, `git diff`, `git log` để đọc ngữ cảnh, và đề xuất sẵn danh sách file + commit message chuẩn Conventional Commits (`feat(kdl): ...`, `fix(checkout): ...`) ở cuối báo cáo.

### 2.5. Bàn giao trọn gói xuyên tầng (`E2E`)
- Chức năng có giao diện **phải làm trọn mạch**: `Model → Service → Validator → Controller → Route (+ mount server.js) → FE Service → Hook → Page/Component → Route FE + Menu`.
- Cấm bàn giao nửa vời kiểu *"Backend xong rồi, Frontend tự làm"* (trừ khi người dùng yêu cầu rõ chỉ làm BE).

---

## 3. Quy ước nghiệp vụ & kỹ thuật cốt lõi của hệ thống

1. **Ẩn khóa mã (`*_ma`) — ngoại lệ cho Mã vé điện tử & Mã nội dung SePay:** Mọi khóa chính/ngoại `*_ma` do backend tự sinh (`UPPERCASE`, không khoảng trắng), **cấm cho sửa**, **cấm hiển thị** ở bất kỳ giao diện nào — **ngoại trừ `ve_dv_kdl_ma`, `ve_dtq_kdl_ma`** (hiển thị kèm QR làm *Mã vé điện tử*) và **các mã nội dung chuyển khoản VietQR để SePay bóc tách tự động** (`hdtkdl_madoisoat`, `pttps_ma`, `pttg_ma`, `ht_kdl_ma`).
2. **Một tên, một kiểu (`lowercase`):** Toàn bộ cột SQL, field JSON trả về API và biến nhận ở FE dùng đúng tên cột **`lowercase`** (`kdl_ma`, `dvkdl_ma`, `lt_ma`...). Cấm trộn `KDL_Ma` và `kdl_ma`.
3. **Kiểu dữ liệu chuẩn:**
   - Tiền tệ: `NUMERIC(14,2)` — tính toán ở JS bằng số nguyên/chuỗi thập phân, **cấm dùng số thực dấu phẩy động (`float`)** gây sai số.
   - Phần trăm: `NUMERIC(5,2)` (`0..100`) · Điểm đánh giá: `NUMERIC(3,2)` (`0..5`).
   - Thời gian: `TIMESTAMPTZ` (hiển thị theo `Asia/Ho_Chi_Minh`), `DATE` (`YYYY-MM-DD`, không cắt bằng `toISOString()`), `TIME` (`HH:mm:ss`).
4. **Xác thực & Mật khẩu:**
   - Chỉ lưu hash `bcryptjs` (`cost >= 10`) ở `kh_matkhau`, `kdl_hashpass`, `stmdtdl_hashpass`; **tuyệt đối không log mật khẩu/token/hash** và không bao giờ trả cột hash ra API.
   - Vai trò (`SAN` | `KDL` | `KH`) do endpoint đăng nhập cấp vào JWT; mọi thao tác của `KDL` chỉ lấy `kdl_ma` từ JWT (`req.auth.kdl_ma`), mọi thao tác của `KH` chỉ lấy `kh_ma` từ JWT (`req.auth.kh_ma`) — **cấm tin `kdl_ma`/`kh_ma` gửi từ `req.body`/`req.query`**.
5. **Quy tắc cấm nghiệp vụ (`@forbid`):**
   - **KHÔNG** tạo giao diện/API CRUD cho bảng tĩnh: `tinh`, `xa`, `trangthaiduyet`, `trangthaidon`.
   - **KHÔNG** cho sửa `kdl_email` (của `khudulich`) và `stmdtdl_email` (của `santhuongmaidientudulich`).
   - **KHÔNG** cho KDL chọn `ndv_ma` không phải **nút lá cuối** (chỉ nút lá mới có `phichieckhausan`).
   - **KHÔNG** cho KDL A gán hoặc đọc trái phép `kdv_ma`, `dmdvkdl_ma`, `dmdtq_ma`, `kgpvkdl_ma`, `mgg_kdl_ma` của KDL B (lưu ý `dichvu_kdl` và `diem_tham_quan` nối về `kdl_ma` qua bảng danh mục cha!).
   - **KHÔNG** cho thêm/sửa/xóa `lichtrinh` và `chitietlichtrinh_*` khi `lt_dadat = TRUE`.
   - **KHÔNG** xóa cứng `khunggiophucvu` đã phát sinh trong lịch trình (chỉ đặt `kgpvkdl_trangthai = FALSE`).
   - **KHÔNG** cho tạo đánh giá khi `hoadonkdltheokdl` của KDL tương ứng chưa đạt `HOAN_THANH`, hoặc (với đánh giá DV/DTQ) mục đó chưa có ít nhất 1 vé đã check-in (`ve_*_thoidiemcheckin IS NOT NULL`).
6. **Chống Oversell & Deadlock khi Đặt đơn đa KDL:**
   - Phải bọc toàn bộ quá trình đặt đơn trong **1 DB Transaction**, sắp xếp khóa tăng dần theo mã trước khi `SELECT ... FOR UPDATE` trên `dvkdl_tonngay`, `dtq_tonngay`, `magiamgiasan`, `magiamgiakhudulich` để triệt tiêu cả **oversell** lẫn **deadlock**.
7. **Liên kết mở Tab mới & Chế độ Xem trước nội bộ (Preview):**
   - Trên toàn hệ thống (`KH`, `KDL`, `SAN`), **mọi vị trí có hiển thị tên Khu du lịch (`kdl_ten`), tên Dịch vụ (`dvkdl_ten`) hoặc tên Điểm tham quan (`dtq_ten`)** đều phải là liên kết bấm được, mở đúng trang chi tiết hiển thị (`/khu-du-lich/:slug`, `/dich-vu/:slug`, `/diem-tham-quan/:slug`) ở **tab mới** (`target="_blank" rel="noopener noreferrer"`, dùng `:slug` kèm token mã hóa hai chiều để không lộ chuỗi `*_ma` lên URL).
   - Riêng tài khoản **KDL chính chủ** (`req.auth.kdl_ma`) và **Admin Sàn** (`role: 'SAN'`) khi mở tab mới tới DV/DTQ chưa `DA_DUYET` hoặc đang `DINH_CHI` được phép xem ở chế độ **Preview nội bộ** (hiện nhãn trạng thái duyệt, khóa nút đặt mua) để không bao giờ gặp lỗi `404`.
8. **Đối soát thanh toán tự động 100% qua SePay Webhook (Không đối soát tiền thủ công):**
   - **Khách thanh toán đơn:** Quét VietQR chuyển thẳng vào tài khoản ngân hàng mặc định của từng KDL (`thongtinnhantien_kdl`) kèm nội dung `hdtkdl_madoisoat` → SePay Webhook tự động chuyển `hoadonkdltheokdl` sang `DA_THANH_TOAN` và tự động sinh vé `ve_dv_kdl` / `ve_dtq_kdl`.
   - **Quyết toán 2 chiều & Hoàn tiền:** KDL lập `phieutattoanphisan` quét VietQR trả phí chiết khấu về `thongtinnhantien_stmdtdl` (`pttps_ma`); Admin Sàn lập `phieutrogiagiamgiasan` quét VietQR trả bù tiền Mã giảm giá Sàn vào `thongtinnhantien_kdl` (`pttg_ma`); KDL quét VietQR hoàn tiền sự cố cho Khách (`ht_kdl_ma`). Mọi webhook lưu vào `giaodich_sepay` (`gdsp_sepay_id UNIQUE` chống trùng Idempotency) để tự động chốt trạng thái.
