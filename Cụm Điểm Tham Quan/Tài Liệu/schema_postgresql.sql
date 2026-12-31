-- =============================================================================
-- CSDL PostgreSQL: Cụm Điểm Tham Quan (Sàn TMĐT Du lịch)
-- Nguồn: cụm điểm tham quan.cdm + cụm đối soát SePay & hoàn tiền khách hàng (70 thực thể + 5 bảng trung gian n-n = 75 bảng)
-- Thống kê mô hình:
--   * 107 mối kết hợp: 50 (1-n thường), 48 (1-n định danh), 3 (1-1), 1 (đệ quy), 5 (n-n)
--   * 26 bảng có khóa chính ghép (bảng định danh + bảng trung gian n-n)
--   * 85 index hỗ trợ khóa ngoại & tra cứu đối soát SePay
-- Quy ước kỹ thuật:
--   * Kiểu ngày giờ: TIMESTAMPTZ (múi giờ khuyến nghị: Asia/Ho_Chi_Minh)
--   * Kiểu ngày: DATE | Giờ: TIME | Chuỗi: VARCHAR(n)/TEXT | Số tiền/tỷ lệ: NUMERIC(s,p)
--   * FK cho phép NULL (7 cột): nganhdichvu.ndv_ma_cha, dichvu_kdl.ldvkql_ma,
--     hoadonkhudulich.mgg_san_ma, hoadonkdltheokdl.mgg_kdl_ma, hoadonkdltheokdl.pttps_ma, hoadonkdltheokdl.pttg_ma, hoantien_kdl.ycxlsc_kdl_ma
--   * ON DELETE: SET NULL (FK nullable), CASCADE (đính kèm/tồn/lịch trình con/bảng nối), RESTRICT (còn lại)
-- Quy ước toàn cục cho AI Agent & Developer:
--   * Tất cả khóa mã (*_ma) do hệ thống tự sinh, KHÔNG được sửa, KHÔNG được hiển thị ở bất kỳ giao diện nào — NGOẠI LỆ: ve_dv_kdl_ma, ve_dtq_kdl_ma (hiển thị làm Mã vé điện tử + QR) và các mã nội dung chuyển khoản đối soát tiền vào tự động SePay của KDL & Sàn (hdtkdl_madoisoat, pttps_ma, pttg_ma).
--   * Mật khẩu hash (*_matkhau, *_hashpass) và mã bảo mật Webhook SePay (*_webhook_secret) chỉ ghi (WRITE_ONLY), TUYỆT ĐỐI không bao giờ trả lại ra API hoặc log.
--   * Xem thêm tài liệu nghiệp vụ tại: AGENTS.md và thư mục docs/ (01..08).
-- Từ điển tag trong file này:
--   * @table / @desc / @owner / @access / @ui / @rules / @forbid / @lifecycle / @triggers
--   * Cột: [AUTO] [DEFAULT=...] [SNAPSHOT] [CALC] [HASH] [URL] [SCOPE] [RUNTIME_CHECK] [LOCKED_AFTER_ORDER]
-- =============================================================================

BEGIN;

-- @table: doi_tuong_ve (DOI_TUONG_VE)
-- @desc: Xác định đối tượng vé của dịch vụ / điểm tham quan (người lớn, trẻ em, sinh viên, người cao tuổi, ...)
-- @owner: SAN (Admin sàn quản lý)
-- @access: PUBLIC=READ | KDL=READ (chọn khi cấu hình giá/tồn) | SAN=CRUD 
-- @rules: Khi KDL muốn thêm đối tượng vé mới, KDL gửi yêu cầu đến Admin sàn để Admin sàn thêm vào danh sách này.
CREATE TABLE doi_tuong_ve (
    dtv_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dtv_ten VARCHAR(100) NOT NULL,
    dtv_mota VARCHAR(255),
    CONSTRAINT pk_doi_tuong_ve PRIMARY KEY (dtv_ma)
);

-- @table: khachhang (KhachHang)
-- @desc: Tài khoản khách hàng trên sàn TMĐT du lịch
-- @owner: KH (mỗi khách hàng sở hữu hồ sơ của mình theo kh_ma)
-- @access: KH=READ/UPDATE(self) | SAN=READ (đăng nhập sai 5 lần liên tiếp khóa tạm 15 phút trên RAM server — 429 RATE_LIMITED)
-- @rules: Khách hàng đăng nhập bằng số điện thoại (kh_sdt, 10 chữ số đầu 0) và mật khẩu (kh_matkhau, >= 8 ký tự gồm chữ & số).
CREATE TABLE khachhang (
    kh_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    kh_ten VARCHAR(100) NOT NULL,
    kh_gioitinh boolean, -- TRUE = Nam, FALSE = Nữ, NULL = Chưa chọn
    kh_ngaysinh DATE,
    kh_sdt VARCHAR(20), -- Khách hàng đăng nhập bằng số điện thoại (10 chữ số bắt đầu bằng 0)
    kh_email VARCHAR(254),
    kh_matkhau TEXT, -- [HASH] Mật khẩu đã băm; không trả về API
    CONSTRAINT pk_khachhang PRIMARY KEY (kh_ma)
);

-- @table: loaidichvukdl (LoaiDichVuKDL)
-- @desc: Phân loại dịch vụ khu du lịch (ăn uống, vui chơi, giải trí, ...)
-- @owner: SAN (dữ liệu do Admin sàn quản lý, KHÔNG phải dữ liệu của KDL)
-- @access: PUBLIC=READ | KDL=READ (chọn khi tạo dịch vụ) | SAN=CRUD
-- @rules: Khi KDL muốn thêm 1 loại dịch vụ mới, KDL gửi yêu cầu đến Admin sàn để Admin sàn thêm vào danh sách này.
CREATE TABLE loaidichvukdl (
    ldvkql_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ldvkql_ten VARCHAR(100) NOT NULL,
    ldvkql_mota TEXT,
    ldvkql_icon TEXT, -- [URL] Đường dẫn icon loại dịch vụ
    ldvkql_danhgia NUMERIC(3,2), -- [CALC][DEFAULT=0.00] ROUND(AVG(dgdvkdl_sao), 2) của mọi đánh giá dịch vụ thuộc loại này (chưa có = 0.00)
    CONSTRAINT pk_loaidichvukdl PRIMARY KEY (ldvkql_ma),
    CONSTRAINT ck_loaidichvukdl_ldvkql_danhgia CHECK (ldvkql_danhgia BETWEEN 0 AND 5)
);

-- @table: loaidiemthamquan (LoaiDiemThamQuan)
-- @desc: Phân loại điểm tham quan (tương tự loaidichvukdl)
-- @owner: SAN (dữ liệu do Admin sàn quản lý, KHÔNG phải dữ liệu của KDL)
-- @access: PUBLIC=READ | KDL=READ (chọn khi tạo điểm tham quan) | SAN=CRUD
-- @rules: Khi KDL muốn thêm loại điểm tham quan mới, KDL gửi yêu cầu đến Admin sàn.
CREATE TABLE loaidiemthamquan (
    ldtq_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ldtq_ten VARCHAR(100) NOT NULL,
    ldtq_mota TEXT,
    ldtq_icon TEXT, -- [URL] Đường dẫn icon loại điểm tham quan
    ldtq_danhgia NUMERIC(3,2), -- [CALC][DEFAULT=0.00] ROUND(AVG(dgdtq_sao), 2) của mọi đánh giá điểm tham quan thuộc loại này (chưa có = 0.00)
    CONSTRAINT pk_loaidiemthamquan PRIMARY KEY (ldtq_ma),
    CONSTRAINT ck_loaidiemthamquan_ldtq_danhgia CHECK (ldtq_danhgia BETWEEN 0 AND 5)
);

-- @table: nganhang (NganHang)
-- @desc: Danh mục ngân hàng phục vụ lưu thông tin nhận tiền của Sàn, KDL và Khách hàng
-- @owner: SAN
-- @access: PUBLIC/KH/KDL=READ | SAN=CRUD
CREATE TABLE nganhang (
    nhg_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    nhg_ten VARCHAR(100) NOT NULL,
    nhg_logo TEXT, -- [URL] Đường dẫn logo ngân hàng
    nhg_bin VARCHAR(20), -- Mã BIN ngân hàng (Napas/VietQR, vd: 970436) phục vụ tạo mã QR thanh toán & đối soát
    CONSTRAINT pk_nganhang PRIMARY KEY (nhg_ma)
);

-- @table: nganhdichvu (NganhDichVu)
-- @desc: Cây phân cấp ngành dịch vụ (đệ quy qua ndv_ma_cha) do sàn quản lý để tính phí chiết khấu
-- @owner: SAN
-- @access: PUBLIC=READ | KDL=READ (chỉ chọn nút lá) | SAN=CRUD
-- @rules: Ngành dịch vụ dùng để tính phí chiết khấu (vd: ăn uống khác vui chơi giải trí). Khi muốn thêm ngành mới, KDL gửi yêu cầu đến Admin sàn.
-- @forbid: CHỈ ngành dịch vụ lá cuối (không có con) mới được KDL chọn cho dịch vụ/điểm tham quan, vì chỉ nút lá mới có phí chiết khấu.
CREATE TABLE nganhdichvu (
    ndv_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ndv_ten VARCHAR(100) NOT NULL,
    ndv_mota TEXT,
    ndv_icon TEXT, -- [URL] Đường dẫn icon ngành dịch vụ
    ndv_ma_cha VARCHAR(50), -- NULL = ngành gốc; chỉ chọn nút lá khi tạo DV/DTQ
    CONSTRAINT pk_nganhdichvu PRIMARY KEY (ndv_ma),
    CONSTRAINT fk_nganhdichvu_ndv_ma_cha FOREIGN KEY (ndv_ma_cha) REFERENCES nganhdichvu (ndv_ma) ON UPDATE CASCADE ON DELETE SET NULL
);

-- @table: phuongthucthanhtoan (PhuongThucThanhToan)
-- @desc: Danh mục phương thức thanh toán hỗ trợ khi lập hóa đơn tổng
-- @owner: STATIC_SEED (dữ liệu tĩnh được nạp sẵn vào CSDL)
-- @ui: KHÔNG cần giao diện CRUD cho phuongthucthanhtoan.
-- @access: ALL=READ
-- @rules: Gồm phương thức tĩnh duy nhất hiện tại được nạp sẵn: pttt_ma = 'THANH_TOAN_QR' (pttt_ten = 'Thanh toán bằng mã QR').
CREATE TABLE phuongthucthanhtoan (
    pttt_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    pttt_ten VARCHAR(100) NOT NULL,
    CONSTRAINT pk_phuongthucthanhtoan PRIMARY KEY (pttt_ma)
);

-- @table: santhuongmaidientudulich (SanThuongMaiDienTuDuLich)
-- @desc: Thông tin tài khoản quản trị Sàn TMĐT du lịch
-- @owner: STATIC_SEED (dữ liệu tĩnh được nạp sẵn)
-- @access: SAN=READ/UPDATE(self)
-- @rules: Đăng nhập bằng email và mật khẩu; được sửa các thông tin ngoại trừ mã (stmdtdl_ma) và email (stmdtdl_email).
-- @forbid: Không cho xóa hoặc tạo mới tùy tiện trên UI thường; không sửa stmdtdl_ma và stmdtdl_email.
CREATE TABLE santhuongmaidientudulich (
    stmdtdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    stmdtdl_ten VARCHAR(100) NOT NULL,
    stmdtdl_sdt VARCHAR(20) NOT NULL,
    stmdtdl_email VARCHAR(254) NOT NULL, -- Đăng nhập Admin sàn; KHÔNG cho sửa
    stmdtdl_hashpass TEXT NOT NULL, -- [HASH] Mật khẩu đã băm; không trả về API
    CONSTRAINT pk_santhuongmaidientudulich PRIMARY KEY (stmdtdl_ma)
);

-- @table: tinh (TINH)
-- @desc: Danh mục tỉnh/thành phố
-- @owner: STATIC_SEED (dữ liệu tĩnh được nạp sẵn vào CSDL)
-- @ui: KHÔNG cần giao diện CRUD cho tỉnh và xã.
-- @access: ALL=READ
CREATE TABLE tinh (
    th_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    th_ten VARCHAR(100) NOT NULL,
    th_gps TEXT, -- [URL] Đường dẫn liên kết vị trí tỉnh/thành phố trên Google Maps
    CONSTRAINT pk_tinh PRIMARY KEY (th_ma)
);

-- @table: trangthaiduyet (TrangThaiDuyet)
-- @desc: Danh mục 5 trạng thái duyệt cố định dùng chung cho dịch vụ (dichvu_kdl) và điểm tham quan (diem_tham_quan)
-- @owner: STATIC_SEED
-- @access: ALL=READ
-- @rules: Gồm đúng 5 mã cố định: 'CHUA_GUI_DUYET' (Chưa gửi duyệt — KDL tạo mới hoặc sửa thông tin/ảnh; lưu ý thêm Giá hoặc chỉnh Tồn vé ngày KHÔNG đẩy về trạng thái này), 'CHUA_DUYET' (Chưa Duyệt — KDL đã gửi chờ Admin sàn), 'DA_DUYET' (Đã Duyệt — hiển thị bán công khai), 'DA_TU_CHOI' (Đã Từ Chối), 'DINH_CHI' (Đình Chỉ — vi phạm quy định/khiếu nại/đánh giá thấp nhiều lần).
CREATE TABLE trangthaiduyet (
    ttduyet_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ttduyet_ten VARCHAR(100) NOT NULL,
    CONSTRAINT pk_trangthaiduyet PRIMARY KEY (ttduyet_ma)
);

-- @table: trangthaidon (TrangThaiDon)
-- @desc: Danh mục 4 trạng thái vòng đời dùng chung cho hóa đơn tổng (hoadonkhudulich) và phần hóa đơn từng KDL (hoadonkdltheokdl)
-- @owner: STATIC_SEED
-- @access: ALL=READ
-- @rules: Gồm đúng 4 mã cố định: 'CHO_THANH_TOAN' (Chờ thanh toán — khởi tạo khi KH đặt đơn, hiện VietQR chuyển thẳng vào STK từng KDL, chưa sinh vé), 'DA_THANH_TOAN' (Đã thanh toán — SePay Webhook tự động đối soát tiền vào STK KDL khớp hdtkdl_madoisoat -> tự chuyển phần đơn KDL sang DA_THANH_TOAN, tự sinh vé vào ve_dv_kdl/ve_dtq_kdl và mở quyền check-in; khi mọi KDL con đều DA_THANH_TOAN thì đơn tổng tự lên DA_THANH_TOAN), 'HOAN_THANH' (Đã hoàn thành — tự động cho hoadonkdltheokdl khi 100% vé thuộc KDL đã check-in hoặc chốt sau khi qua hết ca phục vụ cuối; đơn tổng tự lên HOAN_THANH khi mọi KDL con đều HOAN_THANH), 'DA_HUY' (Đã hủy — hủy khi CHO_THANH_TOAN miễn phí hoặc tự hủy sau 24h; hủy khi DA_THANH_TOAN nếu 0 vé nào check-in, còn hạn pphd_kdl_thoigiandoi và NOW() < MIN(thoidiemdukien)).
CREATE TABLE trangthaidon (
    ttd_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ttd_ten VARCHAR(100) NOT NULL,
    ttd_mota TEXT,
    CONSTRAINT pk_trangthaidon PRIMARY KEY (ttd_ma)
);

-- @table: magiamgiasan (MaGiamGiaSan)
-- @desc: Voucher / mã giảm giá do sàn phát hành, áp dụng trên hóa đơn tổng (hoadonkhudulich)
-- @owner: SAN
-- @access: PUBLIC/KH=READ (mã khả dụng) | SAN=CRUD
-- @rules: Mã giảm giá chỉ dùng được khi mgg_san_trangthai = TRUE AND NOW() BETWEEN batdau AND ketthuc AND soluongconlai > 0 AND tongtien >= giatridontoithieu (nếu có). [Cần dùng transaction + khóa dòng khi trừ soluongconlai].
CREATE TABLE magiamgiasan (
    mgg_san_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    mgg_san_ten VARCHAR(100) NOT NULL,
    mgg_san_mota TEXT NOT NULL,
    mgg_san_hinhanh TEXT, -- [URL] Ảnh voucher giảm giá của sàn
    mgg_san_video TEXT, -- [URL] Video voucher giảm giá của sàn
    mgg_san_trangthai BOOLEAN NOT NULL, -- [RUNTIME_CHECK] Cờ bật/tắt; chỉ dùng được khi TRUE, còn hạn, soluongconlai > 0 và đạt giá trị đơn tối thiểu
    mgg_san_thoidiembatdau TIMESTAMPTZ NOT NULL,
    mgg_san_thoidiemketthuc TIMESTAMPTZ NOT NULL,
    mgg_san_giatridontoithieu NUMERIC(14,2), -- Giá trị đơn tối thiểu để áp dụng mã (vd: 100000.00 VND)
    mgg_san_soluongconlai INTEGER NOT NULL, -- Số lượng mã còn lại; trừ trong transaction khi đặt đơn
    mgg_san_phantramgiam NUMERIC(5,2) NOT NULL, -- Phần trăm giảm giá (vd: 10.00 = giảm 10%)
    stmdtdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_magiamgiasan PRIMARY KEY (mgg_san_ma),
    CONSTRAINT ck_magiamgiasan_mgg_san_giatridontoithieu CHECK (mgg_san_giatridontoithieu >= 0),
    CONSTRAINT ck_magiamgiasan_mgg_san_soluongconlai CHECK (mgg_san_soluongconlai >= 0),
    CONSTRAINT ck_magiamgiasan_mgg_san_phantramgiam CHECK (mgg_san_phantramgiam BETWEEN 0 AND 100),
    CONSTRAINT fk_magiamgiasan_stmdtdl_ma FOREIGN KEY (stmdtdl_ma) REFERENCES santhuongmaidientudulich (stmdtdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: phichieckhausan (PhiChiecKhauSan)
-- @desc: Lịch sử phần trăm phí chiết khấu sàn thu theo từng ngành dịch vụ lá cuối
-- @owner: SAN
-- @access: KDL=READ | SAN=CREATE/READ (lưu lịch sử theo thời điểm pcks_thoidiem)
-- @rules: Khi tính chiết khấu đơn, lấy bản ghi có pcks_thoidiem gần nhất trước thời điểm giao dịch của ngành dịch vụ lá tương ứng.
CREATE TABLE phichieckhausan (
    pcks_thoidiem TIMESTAMPTZ NOT NULL, -- Thời điểm bắt đầu áp dụng mức chiết khấu
    pcks_phantram NUMERIC(5,2) NOT NULL, -- Phần trăm phí chiết khấu (0..100)
    ndv_ma VARCHAR(50) NOT NULL,
    stmdtdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_phichieckhausan PRIMARY KEY (ndv_ma, stmdtdl_ma, pcks_thoidiem),
    CONSTRAINT ck_phichieckhausan_pcks_phantram CHECK (pcks_phantram BETWEEN 0 AND 100),
    CONSTRAINT fk_phichieckhausan_ndv_ma FOREIGN KEY (ndv_ma) REFERENCES nganhdichvu (ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_phichieckhausan_stmdtdl_ma FOREIGN KEY (stmdtdl_ma) REFERENCES santhuongmaidientudulich (stmdtdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: thongtinnhantien_stmdtdl (ThongTinNhanTien_STMDTDL)
-- @desc: Tài khoản ngân hàng nhận tiền tất toán phí chiết khấu của Sàn kèm cấu hình tự động nhận tiền SePay (Đường link Webhook + Webhook Secret riêng từng tài khoản)
-- @owner: SAN
-- @access: KDL=READ(chỉ STK, tên TK, ngân hàng của tài khoản mặc định để sinh VietQR tất toán phí sàn) | SAN=CRUD
-- @rules: (1) Hệ thống tự sinh ttnt_stmdtdl_webhook_token duy nhất để hiển thị Đường link Webhook read-only (/api/public/webhooks/sepay/<token>) kèm nút Copy Link. (2) ttnt_stmdtdl_webhook_secret chỉ ghi (WRITE_ONLY, không bao giờ trả lại đầy đủ ra UI/API; nếu để trống khi cập nhật thì giữ nguyên secret cũ) và ghi nhận ttnt_stmdtdl_thoidiemluusecret để hiển thị trạng thái đã lưu. (3) Chỉ cho phép đặt ttnt_stmdtdl_macdinh = TRUE khi ttnt_stmdtdl_webhook_secret IS NOT NULL (mỗi thời điểm Sàn có tối đa 1 tài khoản mặc định).
CREATE TABLE thongtinnhantien_stmdtdl (
    ttnt_stmdtdl_sotaikhoan VARCHAR(50) NOT NULL,
    ttnt_stmdtdl_tentaikhoan VARCHAR(100) NOT NULL,
    ttnt_stmdtdl_macdinh BOOLEAN DEFAULT TRUE NOT NULL, -- Cờ chọn tài khoản mặc định của Sàn để sinh VietQR nhận phí sàn qua SePay
    ttnt_stmdtdl_webhook_token VARCHAR(64) NOT NULL UNIQUE, -- [AUTO] Token gắn vào URL Webhook SePay riêng cho tài khoản này (hiển thị kèm nút Copy Link)
    ttnt_stmdtdl_webhook_secret TEXT, -- [WRITE_ONLY] Secret Key trong mục Bảo mật của webhook SePay (Authorization: Apikey <secret>); cấm trả lại ra API
    ttnt_stmdtdl_thoidiemluusecret TIMESTAMPTZ, -- Thời điểm lưu/đổi Webhook Secret gần nhất để hiển thị xác nhận trên UI
    nhg_ma VARCHAR(50) NOT NULL,
    stmdtdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongtinnhantien_stmdtdl PRIMARY KEY (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan),
    CONSTRAINT fk_thongtinnhantien_stmdtdl_nhg_ma FOREIGN KEY (nhg_ma) REFERENCES nganhang (nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_thongtinnhantien_stmdtdl_stmdtdl_ma FOREIGN KEY (stmdtdl_ma) REFERENCES santhuongmaidientudulich (stmdtdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thongtinnhantien_kh (ThongTinNhanTien_KH)
-- @desc: Tài khoản ngân hàng nhận tiền hoàn của Khách hàng (CHỈ lưu thông tin tài khoản nhận tiền để sinh VietQR chuyển hoàn, KHÔNG có cấu hình SePay/Webhook)
-- @owner: KH (theo kh_ma)
-- @access: KH=CRUD(self) | KDL=READ(tài khoản gắn với phiếu hoantien_kdl thuộc kdl_ma của mình để quét VietQR hoàn tiền) | SAN=READ
-- @rules: Mỗi Khách hàng có thể lưu một hoặc nhiều tài khoản ngân hàng (tối đa 1 tài khoản ttnt_kh_macdinh = TRUE tại một thời điểm) để chọn nhận tiền hoàn khi hủy đơn đã thanh toán hoặc khi gửi yêu cầu xử lý sự cố; không cho xóa tài khoản đang gắn với phiếu hoantien_kdl.
CREATE TABLE thongtinnhantien_kh (
    ttnt_kh_sotaikhoan VARCHAR(50) NOT NULL,
    ttnt_kh_tenchutaikhoan VARCHAR(100) NOT NULL,
    ttnt_kh_macdinh BOOLEAN DEFAULT TRUE NOT NULL, -- Cờ chọn tài khoản nhận tiền hoàn mặc định của Khách hàng
    kh_ma VARCHAR(50) NOT NULL,
    nhg_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongtinnhantien_kh PRIMARY KEY (kh_ma, nhg_ma, ttnt_kh_sotaikhoan),
    CONSTRAINT fk_thongtinnhantien_kh_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_thongtinnhantien_kh_nhg_ma FOREIGN KEY (nhg_ma) REFERENCES nganhang (nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: xa (XA)
-- @desc: Danh mục xã/phường/thị trấn trực thuộc tỉnh
-- @owner: STATIC_SEED (dữ liệu tĩnh được nạp sẵn vào CSDL)
-- @ui: KHÔNG cần giao diện CRUD cho xã.
-- @access: ALL=READ
CREATE TABLE xa (
    xa_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    xa_ten VARCHAR(100) NOT NULL,
    xa_gps TEXT, -- [URL] Đường dẫn liên kết vị trí xã/phường trên Google Maps
    th_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_xa PRIMARY KEY (xa_ma),
    CONSTRAINT fk_xa_th_ma FOREIGN KEY (th_ma) REFERENCES tinh (th_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: kho_mggs_kh (Kho_MGGS_KH)
-- @desc: Kho mã giảm giá sàn mà khách hàng đã lưu/thu thập
-- @owner: KH (theo kh_ma)
-- @access: KH=CRUD(self) | SAN=READ
-- @rules: Khi KH lưu mã giảm giá Sàn, chỉ kiểm tra mã đang khả dụng (mgg_san_trangthai = TRUE AND NOW() BETWEEN mgg_san_thoidiembatdau AND mgg_san_thoidiemketthuc AND mgg_san_soluongconlai > 0); chỉ kiểm tra giá trị đơn tối thiểu và trừ mgg_san_soluongconlai (có khóa dòng trong transaction) lúc Đặt đơn.
-- @triggers: Khi mã giảm giá bị tắt (mgg_san_trangthai = FALSE) hoặc hết hạn/hết lượt chưa dùng -> gửi thongbao_kh cho khách hàng đã lưu rồi xóa khỏi kho_mggs_kh.
CREATE TABLE kho_mggs_kh (
    kh_ma VARCHAR(50) NOT NULL,
    mgg_san_ma VARCHAR(50) NOT NULL,
    kmggkh_thoidiem TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT pk_kho_mggs_kh PRIMARY KEY (kh_ma, mgg_san_ma),
    CONSTRAINT fk_kho_mggs_kh_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_kho_mggs_kh_mgg_san_ma FOREIGN KEY (mgg_san_ma) REFERENCES magiamgiasan (mgg_san_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: dia_chi (DIA_CHI)
-- @desc: Địa chỉ chi tiết (mô tả đường/số nhà + đường dẫn Google Maps + mã xã) gắn 1-1 với KDL
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
CREATE TABLE dia_chi (
    dc_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dc_mota VARCHAR(255) NOT NULL,
    dc_gps TEXT, -- [URL] Đường dẫn liên kết vị trí trên Google Maps (vd: 'https://maps.app.goo.gl/...' hoặc 'https://www.google.com/maps/...')
    xa_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_dia_chi PRIMARY KEY (dc_ma),
    CONSTRAINT fk_dia_chi_xa_ma FOREIGN KEY (xa_ma) REFERENCES xa (xa_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: khudulich (KhuDuLich)
-- @desc: Tài khoản & hồ sơ đối tác Khu du lịch (tenant chính của hệ thống)
-- @owner: KDL (mỗi KDL tự quản lý theo kdl_ma)
-- @access: PUBLIC=READ | KDL=READ/UPDATE(self) | SAN=READ (đăng ký xong đăng nhập cấu hình được ngay; kiểm soát hiển thị trên sàn thông qua duyệt từng DV/DTQ; sai mật khẩu 5 lần khóa tạm 15 phút trên RAM — 429)
-- @lifecycle: Đăng nhập bằng email & mật khẩu; được sửa thông tin ngoại trừ mã (kdl_ma) và email (kdl_email). Khi đăng ký: nhập đủ thông tin ngoại trừ mã/đánh giá/theo dõi — mã tự sinh, kdl_danhgia = 0.00, kdl_theodoi = 0; bắt buộc tạo ít nhất 1 hinhanhgioithieukdl.
CREATE TABLE khudulich (
    kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    kdl_ten VARCHAR(100) NOT NULL,
    kdl_mota TEXT,
    kdl_hinhanh TEXT, -- [URL] Ảnh đại diện/bìa KDL
    kdl_email VARCHAR(254) NOT NULL, -- Đăng nhập KDL; KHÔNG cho sửa
    kdl_hashpass TEXT NOT NULL, -- [HASH] Mật khẩu đã băm; không trả về API
    kdl_danhgia NUMERIC(3,2), -- [CALC][DEFAULT=0.00] ROUND(AVG(sao), 2) gộp cả 3 bảng đánh giá thuộc KDL này (danhgiaphucvukdl + danhgiakdl + danhgiadiemthamquan; chưa có = 0.00)
    kdl_theodoi INTEGER, -- [CALC][DEFAULT=0] Tổng số KH đang theo dõi (đồng bộ từ kh_theodoi_kdl)
    dc_ma VARCHAR(50) NOT NULL UNIQUE, -- 1-1 UNIQUE với dia_chi
    CONSTRAINT pk_khudulich PRIMARY KEY (kdl_ma),
    CONSTRAINT ck_khudulich_kdl_danhgia CHECK (kdl_danhgia BETWEEN 0 AND 5),
    CONSTRAINT ck_khudulich_kdl_theodoi CHECK (kdl_theodoi >= 0),
    CONSTRAINT fk_khudulich_dc_ma FOREIGN KEY (dc_ma) REFERENCES dia_chi (dc_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: danhmucdiemthamquan (DanhMucDiemThamQuan)
-- @desc: Danh mục do KDL tự tạo để phân loại điểm tham quan của riêng KDL (vd: khu vui chơi, khu giải trí, khu ẩm thực, khu nghỉ dưỡng, ...)
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @forbid: KDL không được chọn/sửa danh mục của KDL khác.
CREATE TABLE danhmucdiemthamquan (
    dmdtq_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dmdtq_ten VARCHAR(100) NOT NULL,
    dmdtq_mota TEXT,
    dmdtq_icon TEXT, -- [URL] Icon danh mục
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_danhmucdiemthamquan PRIMARY KEY (dmdtq_ma),
    CONSTRAINT fk_danhmucdiemthamquan_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: danhmucdv_kdl (DanhMucDV_KDL)
-- @desc: Danh mục do KDL tự tạo để phân loại dịch vụ của riêng KDL (vd: dịch vụ ăn uống, vui chơi giải trí, nghỉ dưỡng, ...)
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @forbid: KDL không được chọn/sửa danh mục của KDL khác.
CREATE TABLE danhmucdv_kdl (
    dmdvkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dmdvkdl_ten VARCHAR(100) NOT NULL,
    dmdvkdl_mota TEXT,
    dmdvkdl_icon TEXT, -- [URL] Icon danh mục
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_danhmucdv_kdl PRIMARY KEY (dmdvkdl_ma),
    CONSTRAINT fk_danhmucdv_kdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hinhanhgioithieukdl (HinhAnhGioiThieuKDL)
-- @desc: Album hình ảnh giới thiệu của KDL
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @rules: BẮT BUỘC tạo khi đăng ký khu du lịch, phải có ít nhất 1 ảnh.
CREATE TABLE hinhanhgioithieukdl (
    hsgtkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    hsgtkdl_ten VARCHAR(100) NOT NULL,
    hsgtkdl_link TEXT NOT NULL, -- [URL] Ảnh giới thiệu KDL
    hsgtkdl_thutu INTEGER NOT NULL, -- Thứ tự hiển thị (>= 0); nếu đặt là ảnh chính thì hsgtkdl_thutu = 0   
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_hinhanhgioithieukdl PRIMARY KEY (hsgtkdl_ma),
    CONSTRAINT ck_hinhanhgioithieukdl_hsgtkdl_thutu CHECK (hsgtkdl_thutu >= 0),
    CONSTRAINT fk_hinhanhgioithieukdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: khudichvu (KhuDichVu)
-- @desc: Khu vực nội bộ của KDL (vd: khu ăn uống, khu vui chơi giải trí, khu nghỉ dưỡng, ...)
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @forbid: Khi tạo dịch vụ/điểm tham quan, KDL chỉ được chọn khudichvu thuộc chính KDL mình.
CREATE TABLE khudichvu (
    kdv_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    kdv_ten VARCHAR(100) NOT NULL,
    kdv_mota TEXT,
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khudichvu PRIMARY KEY (kdv_ma),
    CONSTRAINT fk_khudichvu_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: magiamgiakhudulich (MaGiamGiaKhuDuLich)
-- @desc: Voucher / mã giảm giá riêng do từng KDL phát hành (vd: giảm 10% ăn uống, 20% vui chơi)
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC/KH=READ (mã khả dụng) | KDL=CRUD(self) | SAN=READ
-- @triggers: Khi KDL tạo/cập nhật mã giảm giá mới, tự động gửi thông báo (thongbao_kh) cho khách hàng đang theo dõi KDL (kh_theodoi_kdl).
-- @rules: Chỉ áp dụng cho hoadonkdltheokdl có cùng kdl_ma khi mgg_kdl_trangthai = TRUE AND còn hạn AND soluongconlai > 0. [Cần transaction + khóa dòng khi trừ soluongconlai].
CREATE TABLE magiamgiakhudulich (
    mgg_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    mgg_kdl_ten VARCHAR(100) NOT NULL,
    mgg_kdl_trangthai BOOLEAN NOT NULL, -- [RUNTIME_CHECK] Tương tự mgg_san_trangthai: cờ bật/tắt + kiểm tra hạn, số lượng, điều kiện khi đặt đơn
    mgg_kdl_hinhanh TEXT, -- [URL] Ảnh voucher KDL
    mgg_kdl_mota TEXT,
    mgg_kdl_thoigianbatdau TIMESTAMPTZ NOT NULL,
    mgg_kdl_thoigianketthuc TIMESTAMPTZ NOT NULL,
    mgg_kdl_soluongconlai INTEGER NOT NULL, -- Số lượng mã còn lại; trừ trong transaction
    mgg_kdl_tongthoigian INTEGER, -- [CALC] Tổng số GIỜ hiệu lực của voucher, hệ thống tự động tính từ (mgg_kdl_thoigianketthuc - mgg_kdl_thoigianbatdau)
    mgg_kdl_sotiengiamtoidamoilan NUMERIC(14,2), -- Trần tiền giảm tối đa mỗi lần áp dụng
    mgg_kdl_phantram NUMERIC(5,2), -- Phần trăm giảm giá (0..100)
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_magiamgiakhudulich PRIMARY KEY (mgg_kdl_ma),
    CONSTRAINT ck_magiamgiakhudulich_mgg_kdl_soluongconlai CHECK (mgg_kdl_soluongconlai >= 0),
    CONSTRAINT ck_magiamgiakhudulich_mgg_kdl_sotiengiamtoidamoilan CHECK (mgg_kdl_sotiengiamtoidamoilan >= 0),
    CONSTRAINT ck_magiamgiakhudulich_mgg_kdl_phantram CHECK (mgg_kdl_phantram BETWEEN 0 AND 100),
    CONSTRAINT fk_magiamgiakhudulich_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);


-- @table: kho_mggkdl_kh (Kho_MGGKDL_KH)
-- @desc: Kho mã giảm giá KDL mà khách hàng đã lưu/thu thập
-- @owner: KH (theo kh_ma)
-- @access: KH=CRUD(self) | KDL=READ(thống kê mã của mình) | SAN=READ
-- @rules: Khi KH lưu mã giảm giá KDL, chỉ kiểm tra mã đang khả dụng (mgg_kdl_trangthai = TRUE AND NOW() BETWEEN mgg_kdl_thoigianbatdau AND mgg_kdl_thoigianketthuc AND mgg_kdl_soluongconlai > 0); chỉ trừ mgg_kdl_soluongconlai (có khóa dòng trong transaction) lúc Đặt đơn.
-- @triggers: Khi mã giảm giá bị tắt (mgg_kdl_trangthai = FALSE) hoặc hết hạn/hết lượt chưa dùng -> gửi thongbao_kh cho khách hàng đã lưu rồi xóa khỏi kho_mggkdl_kh.
CREATE TABLE kho_mggkdl_kh (
    kh_ma VARCHAR(50) NOT NULL,
    mgg_kdl_ma VARCHAR(50) NOT NULL,
    kmggkdl_thoidiem TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT pk_kho_mggkdl_kh PRIMARY KEY (kh_ma, mgg_kdl_ma),
    CONSTRAINT fk_kho_mggkdl_kh_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_kho_mggkdl_kh_mgg_kdl_ma FOREIGN KEY (mgg_kdl_ma) REFERENCES magiamgiakhudulich (mgg_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: phuphihuydonkdl (PhuPhiHuyDonKDL)
-- @desc: Chính sách phí hủy đơn & thời hạn được phép hủy theo thời điểm của từng KDL
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC/KH=READ | KDL=CREATE/READ(self) | SAN=READ
-- @rules: Chỉ áp dụng 1 bản ghi phí hủy duy nhất có pphd_kdl_thoigian gần nhất trước thời điểm hủy (vd: 20% từ 22/12/2026 -> áp cho mọi đơn sau đó đến khi có bản ghi 30% từ 01/01/2027).
CREATE TABLE phuphihuydonkdl (
    pphd_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    pphd_kdl_ten VARCHAR(100) NOT NULL,
    pphd_kdl_mota TEXT,
    pphd_kdl_thoigian TIMESTAMPTZ NOT NULL, -- Mốc thời gian bắt đầu áp dụng chính sách phí hủy
    pphd_kdl_phantram NUMERIC(5,2) NOT NULL, -- Phần trăm phí hủy (0..100)
    pphd_kdl_thoigiandoi INTEGER, -- Số giờ ngừng cho phép hủy TRƯỚC giờ nhận vé dự kiến (vd: 24 nghĩa là từ 24 giờ trước giờ nhận vé trở đi không được hủy; NULL = không giới hạn miễn trước giờ nhận vé; 0 = hủy được đến sát giờ nhận vé)
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_phuphihuydonkdl PRIMARY KEY (pphd_kdl_ma),
    CONSTRAINT ck_phuphihuydonkdl_pphd_kdl_phantram CHECK (pphd_kdl_phantram BETWEEN 0 AND 100),
    CONSTRAINT fk_phuphihuydonkdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: kh_theodoi_kdl (KH_TheoDoi_KDL)
-- @desc: Quan hệ khách hàng theo dõi KDL để nhận thông báo từ KDL đó
-- @owner: KH (theo kh_ma)
-- @access: KH=CREATE/DELETE/READ(self) | KDL=READ(kdl_ma của mình) | SAN=READ
-- @triggers: Khi khách hàng theo dõi KDL -> nhận thông báo khi KDL có dịch vụ mới, điểm tham quan mới, mã giảm giá mới. Khi KDL cập nhật mã giảm giá -> tự động gửi thông báo cho khách đang theo dõi. Hỗ trợ KDL lọc nhóm khách theo dõi để gửi thông báo (vd: đang theo dõi & đã mua dịch vụ trong 30 ngày qua).
CREATE TABLE kh_theodoi_kdl (
    kdl_ma VARCHAR(50) NOT NULL,
    kh_ma VARCHAR(50) NOT NULL,
    kh_theodoi_kdl_thoidiem TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT pk_kh_theodoi_kdl PRIMARY KEY (kdl_ma, kh_ma),
    CONSTRAINT fk_kh_theodoi_kdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_kh_theodoi_kdl_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thongbao_kdl (ThongBao_KDL)
-- @desc: Hộp thư thông báo gửi tới Khu du lịch
-- @owner: KDL (người nhận theo kdl_ma)
-- @access: KDL=READ/UPDATE_DAXEM(self) | SAN=CREATE/READ
-- @triggers: (1) Sàn gửi thông báo (vi phạm quy định, dịch vụ bị khiếu nại nhiều lần, điểm tham quan bị đánh giá thấp nhiều lần, ...); (2) Tự động khi khách hàng đặt đơn; (3) Tự động khi sàn trả kết quả duyệt dịch vụ/điểm tham quan.
CREATE TABLE thongbao_kdl (
    tbkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkdl_ten VARCHAR(100) NOT NULL,
    tbkdl_thoidiem TIMESTAMPTZ NOT NULL,
    tbkdl_noidung TEXT NOT NULL,
    tbkdl_daxem BOOLEAN NOT NULL, -- [DEFAULT=FALSE] TRUE khi người nhận đã xem
    tbkdl_thoidiemxem TIMESTAMPTZ, -- NULL nếu chưa xem
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kdl PRIMARY KEY (tbkdl_ma),
    CONSTRAINT fk_thongbao_kdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: thongtinnhantien_kdl (ThongTinNhanTien_KDL)
-- @desc: Tài khoản ngân hàng nhận tiền thanh toán đơn từ Khách hàng & nhận tiền trợ giá giảm giá từ Sàn của từng KDL kèm cấu hình tự động nhận tiền SePay (Đường link Webhook + Webhook Secret riêng từng tài khoản)
-- @owner: KDL (theo kdl_ma)
-- @access: KH=READ(chỉ STK, tên chủ TK, ngân hàng của tài khoản mặc định khi quét VietQR đơn của mình) | KDL=CRUD(self) | SAN=READ(chỉ thông tin TK & trạng thái cấu hình, cấm đọc secret)
-- @rules: (1) Hệ thống tự sinh ttnt_kdl_webhook_token duy nhất để hiển thị Đường link Webhook read-only (/api/public/webhooks/sepay/<token>) kèm nút Copy Link. (2) ttnt_kdl_webhook_secret chỉ ghi (WRITE_ONLY, không bao giờ trả lại đầy đủ ra UI/API; nếu để trống khi cập nhật thì giữ nguyên secret cũ) và ghi nhận ttnt_kdl_thoidiemluusecret để hiển thị trạng thái đã lưu. (3) Chỉ cho phép đặt ttnt_kdl_macdinh = TRUE khi ttnt_kdl_webhook_secret IS NOT NULL (mỗi KDL có tối đa 1 tài khoản mặc định tại một thời điểm).
CREATE TABLE thongtinnhantien_kdl (
    ttnt_kdl_sotaikhoan VARCHAR(50) NOT NULL,
    ttnt_kdl_tenchutaikhoan VARCHAR(100) NOT NULL,
    ttnt_kdl_macdinh BOOLEAN DEFAULT TRUE NOT NULL, -- Cờ chọn tài khoản mặc định của KDL để sinh VietQR cho Khách thanh toán & Sàn chuyển trợ giá qua SePay
    ttnt_kdl_webhook_token VARCHAR(64) NOT NULL UNIQUE, -- [AUTO] Token gắn vào URL Webhook SePay riêng cho tài khoản này (hiển thị kèm nút Copy Link)
    ttnt_kdl_webhook_secret TEXT, -- [WRITE_ONLY] Secret Key trong mục Bảo mật của webhook SePay (Authorization: Apikey <secret>); cấm trả lại ra API
    ttnt_kdl_thoidiemluusecret TIMESTAMPTZ, -- Thời điểm lưu/đổi Webhook Secret gần nhất để hiển thị xác nhận trên UI
    kdl_ma VARCHAR(50) NOT NULL,
    nhg_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongtinnhantien_kdl PRIMARY KEY (kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan),
    CONSTRAINT fk_thongtinnhantien_kdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_thongtinnhantien_kdl_nhg_ma FOREIGN KEY (nhg_ma) REFERENCES nganhang (nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: videogioithieukdl (VideoGioiThieuKDL)
-- @desc: Video giới thiệu của KDL
-- @owner: KDL (theo kdl_ma)
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @rules: Không bắt buộc khi tạo/đăng ký KDL.
CREATE TABLE videogioithieukdl (
    vgtkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    vgtkdl_ten VARCHAR(100) NOT NULL,
    vgtkdl_link TEXT NOT NULL, -- [URL] Video giới thiệu KDL
    vgtkdl_thutu INTEGER NOT NULL, -- Thứ tự hiển thị (>= 0)
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_videogioithieukdl PRIMARY KEY (vgtkdl_ma),
    CONSTRAINT ck_videogioithieukdl_vgtkdl_thutu CHECK (vgtkdl_thutu >= 0),
    CONSTRAINT fk_videogioithieukdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: khunggiophucvu (KhungGioPhucVu)
-- @desc: Các ca/suất phục vụ linh hoạt trong ngày của từng KDL (vd: Ca sáng, Ca chiều, Suất tối, Cả ngày)
-- @owner: KDL (mỗi KDL tự quản lý riêng theo kdl_ma)
-- @access: PUBLIC=READ (ưu tiên kgpvkdl_trangthai=TRUE) | KDL=CRUD(self) | SAN=READ
-- @rules: Khung giờ gắn cho dịch vụ, điểm tham quan, bảng giá, tồn ngày và chi tiết lịch trình phải thuộc cùng kdl_ma. CẤM ca phục vụ qua đêm (bắt buộc kgpvkdl_ketthuc > kgpvkdl_batdau trong cùng 1 ngày).
-- @forbid: Không xóa cứng khi đã phát sinh lịch sử trong chitietlichtrinh_*; dùng kgpvkdl_trangthai = FALSE để tạm ngừng.
CREATE TABLE khunggiophucvu (
    kgpvkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    kgpvkdl_ten VARCHAR(100) NOT NULL,
    kgpvkdl_batdau TIME NOT NULL, -- Giờ bắt đầu phục vụ (giờ địa phương VN)
    kgpvkdl_ketthuc TIME NOT NULL, -- Giờ kết thúc phục vụ (> kgpvkdl_batdau)
    kgpvkdl_mota TEXT,
    kgpvkdl_trangthai BOOLEAN NOT NULL, -- [DEFAULT=TRUE] Cờ bật/tắt ca phục vụ (không xóa cứng khi đã có đơn)
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khunggiophucvu PRIMARY KEY (kgpvkdl_ma),
    CONSTRAINT ck_khunggiophucvu_ketthuc_gt_batdau CHECK (kgpvkdl_ketthuc > kgpvkdl_batdau),
    CONSTRAINT fk_khunggiophucvu_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: dichvu_kdl (DichVu_KDL)
-- @desc: Dịch vụ do KDL cung cấp (vd: ăn uống, nghỉ dưỡng, vé show, ...)
-- @owner: KDL (xác định qua danhmucdv_kdl.kdl_ma)
-- @access: PUBLIC=READ (chỉ trạng thái duyệt='Đã Duyệt') | KDL=CRUD(self) | SAN=READ
-- @lifecycle: Khi tạo: điền đủ thông tin trừ mã (tự sinh); luotxem/luotthich/luotmua = 0; phải chọn danhmucdv_kdl, nganhdichvu (nút lá), loaidichvukdl (tùy chọn NULL); tạo bản ghi chitiet_tt_duyet_dvkdl đầu tiên ở trạng thái 'Chưa gửi duyệt'.
-- @rules: Khung giờ phục vụ quản lý linh hoạt qua khunggiophucvu và khunggio_dvkdl. Khi tạo chọn được nhiều khu dịch vụ (kdv_dichvu) nhưng chỉ được chọn khu dịch vụ của chính KDL đang tạo.
-- @triggers: Khi KH đặt đơn dịch vụ -> tăng dvkdl_luotmua; Khi KH xem chi tiết dịch vụ 30s -> tăng dvkdl_luotxem; Khi KH thích dịch vụ -> tăng dvkdl_luotthich (đồng bộ từ thich_dvkdl).
CREATE TABLE dichvu_kdl (
    dvkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dvkdl_ten VARCHAR(100) NOT NULL,
    dvkdl_mota TEXT,
    dvkdl_sovetoidatrongngay INTEGER NOT NULL,
    dvkdl_luotxem INTEGER, -- [CALC][DEFAULT=0] Tăng thêm 1 khi KH xem trang chi tiết đủ 30 giây
    dvkdl_luotthich INTEGER, -- [CALC][DEFAULT=0] Đồng bộ từ thich_dvkdl
    dvkdl_luotmua INTEGER, -- [CALC][DEFAULT=0] Tăng khi đơn được đặt/thanh toán
    dmdvkdl_ma VARCHAR(50) NOT NULL,
    ldvkql_ma VARCHAR(50),
    ndv_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_dichvu_kdl PRIMARY KEY (dvkdl_ma),
    CONSTRAINT ck_dichvu_kdl_dvkdl_sovetoidatrongngay CHECK (dvkdl_sovetoidatrongngay >= 0),
    CONSTRAINT ck_dichvu_kdl_dvkdl_luotxem CHECK (dvkdl_luotxem >= 0),
    CONSTRAINT ck_dichvu_kdl_dvkdl_luotthich CHECK (dvkdl_luotthich >= 0),
    CONSTRAINT ck_dichvu_kdl_dvkdl_luotmua CHECK (dvkdl_luotmua >= 0),
    CONSTRAINT fk_dichvu_kdl_dmdvkdl_ma FOREIGN KEY (dmdvkdl_ma) REFERENCES danhmucdv_kdl (dmdvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_dichvu_kdl_ldvkql_ma FOREIGN KEY (ldvkql_ma) REFERENCES loaidichvukdl (ldvkql_ma) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_dichvu_kdl_ndv_ma FOREIGN KEY (ndv_ma) REFERENCES nganhdichvu (ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: khunggio_dvkdl (Khung giờ hoạt động của dịch vụ)
-- @desc: Bảng nối n-n xác định dịch vụ hoạt động ở những khung giờ nào
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @rules: dichvu_kdl và khunggiophucvu phải thuộc cùng một kdl_ma.
-- @triggers: Khi KDL tạo/cập nhật dịch vụ -> tự động tạo/cập nhật bản ghi khunggio_dvkdl. Khi KDL xóa dịch vụ -> tự động xóa bản ghi khunggio_dvkdl.
CREATE TABLE khunggio_dvkdl (
    dvkdl_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khunggio_dvkdl PRIMARY KEY (dvkdl_ma, kgpvkdl_ma),
    CONSTRAINT fk_khunggio_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_khunggio_dvkdl_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: diem_tham_quan (DIEM_THAM_QUAN)
-- @desc: Điểm tham quan thuộc KDL
-- @owner: KDL (xác định qua danhmucdiemthamquan.kdl_ma)
-- @access: PUBLIC=READ (chỉ trạng thái duyệt='Đã Duyệt') | KDL=CRUD(self) | SAN=READ
-- @lifecycle: Tương tự dichvu_kdl — khi tạo: mã tự sinh; luotxem/luotthich/luotmua = 0; phải chọn danhmucdiemthamquan, khudichvu (của chính KDL mình), loaidiemthamquan, nganhdichvu (nút lá).
-- @rules: Khung giờ phục vụ quản lý linh hoạt qua khunggiophucvu và khunggio_dtq. Chỉ chọn khudichvu thuộc chính KDL đang tạo điểm tham quan.
-- @triggers: Khi KH đặt đơn điểm tham quan -> tăng dtq_luotmua; Khi KH xem chi tiết điểm tham quan 30s -> tăng dtq_luotxem; Khi KH thích điểm tham quan -> tăng dtq_luotthich (đồng bộ từ thich_dtq).
CREATE TABLE diem_tham_quan (
    dtq_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    dtq_ten VARCHAR(100) NOT NULL,
    dtq_mota TEXT,
    dtq_sovetoidatrongngay INTEGER NOT NULL,
    dtq_luotxem INTEGER, -- [CALC][DEFAULT=0] Tăng thêm 1 khi KH xem trang chi tiết đủ 30 giây
    dtq_luotthich INTEGER, -- [CALC][DEFAULT=0] Đồng bộ từ thich_dtq
    dtq_luotmua INTEGER, -- [CALC][DEFAULT=0] Tăng khi đơn được đặt/thanh toán
    dmdtq_ma VARCHAR(50) NOT NULL,
    kdv_ma VARCHAR(50) NOT NULL,
    ldtq_ma VARCHAR(50) NOT NULL,
    ndv_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_diem_tham_quan PRIMARY KEY (dtq_ma),
    CONSTRAINT ck_diem_tham_quan_dtq_sovetoidatrongngay CHECK (dtq_sovetoidatrongngay >= 0),
    CONSTRAINT ck_diem_tham_quan_dtq_luotxem CHECK (dtq_luotxem >= 0),
    CONSTRAINT ck_diem_tham_quan_dtq_luotthich CHECK (dtq_luotthich >= 0),
    CONSTRAINT ck_diem_tham_quan_dtq_luotmua CHECK (dtq_luotmua >= 0),
    CONSTRAINT fk_diem_tham_quan_dmdtq_ma FOREIGN KEY (dmdtq_ma) REFERENCES danhmucdiemthamquan (dmdtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_diem_tham_quan_kdv_ma FOREIGN KEY (kdv_ma) REFERENCES khudichvu (kdv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_diem_tham_quan_ldtq_ma FOREIGN KEY (ldtq_ma) REFERENCES loaidiemthamquan (ldtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_diem_tham_quan_ndv_ma FOREIGN KEY (ndv_ma) REFERENCES nganhdichvu (ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: khunggio_dtq (Khung giờ hoạt động của điểm tham quan)
-- @desc: Bảng nối n-n xác định điểm tham quan mở ở những khung giờ nào
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @rules: diem_tham_quan và khunggiophucvu phải thuộc cùng một kdl_ma.
-- @triggers: Khi KDL tạo/cập nhật điểm tham quan -> tự động tạo/cập nhật bản ghi khunggio_dtq. Khi KDL xóa điểm tham quan -> tự động xóa bản ghi khunggio_dtq.
CREATE TABLE khunggio_dtq (
    dtq_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khunggio_dtq PRIMARY KEY (dtq_ma, kgpvkdl_ma),
    CONSTRAINT fk_khunggio_dtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_khunggio_dtq_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: lichtrinh (LichTrinh)
-- @desc: Lịch trình chuyến đi của khách hàng (đóng vai trò giỏ hàng; có thể chứa dịch vụ và điểm tham quan của nhiều KDL)
-- @owner: KH (bắt buộc đăng nhập, lọc theo kh_ma)
-- @access: KH=CRUD(self khi lt_dadat=FALSE) | KDL=READ(khi đã đặt có chứa KDL mình) | SAN=READ
-- @rules: (1) lt_ngaybatdau và lt_ngayketthuc do hệ thống tự gán theo MIN/MAX(DATE(thoidiemdukien)) của các dịch vụ/điểm tham quan đã chọn. (2) Mỗi KH có tối đa 10 lịch trình đang mở (lt_dadat = FALSE) và tại 1 thời điểm chỉ được có tối đa 1 đơn đang chờ xử lý / chưa hoàn thành.
-- @lifecycle: Khi khách đặt đơn (sinh hoadonkhudulich gắn 1-1 UNIQUE qua lt_ma), đặt lt_dadat = TRUE, ẩn khỏi danh sách giỏ lịch trình mở (chuyển sang xem ở Hóa đơn) và khóa chỉ đọc vĩnh viễn lịch trình + 2 bảng chi tiết. Khi KH hủy đơn: giữ nguyên khóa lịch trình gốc để bảo toàn đối soát phí hủy & UNIQUE(lt_ma), đồng thời hệ thống tự động nhân bản (Clone) sẵn 1 lịch trình mở mới (lt_dadat = FALSE) để KH sửa/đặt lại ngay.
-- @forbid: Không cho thêm/sửa/xóa lichtrinh hoặc chitietlichtrinh_* khi lt_dadat = TRUE.
CREATE TABLE lichtrinh (
    lt_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    lt_ten VARCHAR(100) NOT NULL,
    lt_mota TEXT,
    lt_ngaybatdau DATE, -- [CALC] Tự động gán = MIN(DATE(thoidiemdukien)) trong các DV/DTQ của lịch trình
    lt_ngayketthuc DATE, -- [CALC] Tự động gán = MAX(DATE(thoidiemdukien)) trong các DV/DTQ của lịch trình (>= lt_ngaybatdau)
    lt_thoidiemtao TIMESTAMPTZ NOT NULL,
    lt_thoidiemcapnhat TIMESTAMPTZ,
    lt_dadat BOOLEAN NOT NULL, -- [DEFAULT=FALSE] TRUE = đã lập hóa đơn và khóa chỉ đọc
    kh_ma VARCHAR(50) NOT NULL, -- Tối đa 10 lịch trình mở (lt_dadat = FALSE) mỗi khách hàng
    CONSTRAINT pk_lichtrinh PRIMARY KEY (lt_ma),
    CONSTRAINT ck_lichtrinh_ngay CHECK (lt_ngayketthuc IS NULL OR lt_ngaybatdau IS NULL OR lt_ngayketthuc >= lt_ngaybatdau),
    CONSTRAINT fk_lichtrinh_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hoadonkhudulich (HoaDonKhuDuLich)
-- @desc: Hóa đơn tổng tương ứng 1-1 với 1 lịch trình đã đặt (lt_ma UNIQUE NOT NULL)
-- @owner: KH (người đặt) & SYSTEM/SEPAY (tự động đồng bộ trạng thái từ các KDL con)
-- @access: KH=READ(self)/CREATE(đặt đơn) | SAN=READ | KDL=READ(phần liên quan qua hoadonkdltheokdl)
-- @rules: (1) Tất cả mã giảm giá (Sàn & KDL) và chiết khấu Sàn đều tính % trên tổng thành tiền gốc các chi tiết (G = tongtiendv + tongtiendtq). (2) hoadonkhudulich.kh_ma phải trùng lichtrinh.kh_ma. (3) Các cột tổng tiền & chiết khấu tách riêng DV/DTQ và khớp SUM từ hoadonkdltheokdl. (4) Khách thanh toán bằng cách quét mã VietQR chuyển thẳng vào tài khoản ngân hàng mặc định của từng KDL (thongtinnhantien_kdl) theo từng dòng hoadonkdltheokdl, đối soát tự động 100% qua SePay Webhook. (5) Chỉ mở khóa cho KH đặt đơn mới khi đơn tổng hiện tại đã đạt HOAN_THANH hoặc DA_HUY.
CREATE TABLE hoadonkhudulich (
    hd_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    hd_kdl_thoidiemlap TIMESTAMPTZ NOT NULL,
    hd_kdl_ghichu TEXT,
    hd_kdl_tongtiendichvu NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtiendichvu)
    hd_kdl_tongtiendiemthamquan NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtiendiemthamquan)
    hd_kdl_tongtienchieckhaudv NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtienchieckhaudv)
    hd_kdl_tongtienchieckhaudtq NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtienchieckhaudtq)
    hd_kdl_tongtienphuphi NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtienphuphi)
    hd_kdl_tongtiengiamkdl NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtiengiamkdl)
    hd_kdl_tongtiengiamsan NUMERIC(14,2), -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtiengiamsan) — tính mgg_san_phantramgiam % trên tổng thành tiền gốc toàn đơn
    hd_kdl_tongtienthanhtoan NUMERIC(14,2) NOT NULL, -- [CALC] SUM(hoadonkdltheokdl.hdtkdl_tongtienthanhtoan)
    lt_ma VARCHAR(50) NOT NULL UNIQUE, -- 1-1 UNIQUE với lichtrinh đã đặt
    kh_ma VARCHAR(50) NOT NULL,
    mgg_san_ma VARCHAR(50),
    pttt_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_hoadonkhudulich PRIMARY KEY (hd_kdl_ma),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtiendichvu CHECK (hd_kdl_tongtiendichvu >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtiendiemthamquan CHECK (hd_kdl_tongtiendiemthamquan >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtienchieckhaudv CHECK (hd_kdl_tongtienchieckhaudv >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtienchieckhaudtq CHECK (hd_kdl_tongtienchieckhaudtq >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtienphuphi CHECK (hd_kdl_tongtienphuphi >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtiengiamkdl CHECK (hd_kdl_tongtiengiamkdl >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtiengiamsan CHECK (hd_kdl_tongtiengiamsan >= 0),
    CONSTRAINT ck_hoadonkhudulich_hd_kdl_tongtienthanhtoan CHECK (hd_kdl_tongtienthanhtoan >= 0),
    CONSTRAINT fk_hoadonkhudulich_lt_ma FOREIGN KEY (lt_ma) REFERENCES lichtrinh (lt_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoadonkhudulich_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoadonkhudulich_mgg_san_ma FOREIGN KEY (mgg_san_ma) REFERENCES magiamgiasan (mgg_san_ma) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_hoadonkhudulich_pttt_ma FOREIGN KEY (pttt_ma) REFERENCES phuongthucthanhtoan (pttt_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: phieutattoanphisan (PhieuTatToanPhiSan)
-- @desc: Phiếu gom 1 hoặc nhiều phần đơn KDL (hoadonkdltheokdl) đã HOAN_THANH (hoặc DA_HUY có thu phí hủy) để KDL quét 1 mã VietQR tất toán tổng phí chiết khấu sàn về tài khoản Sàn, đối soát tự động qua SePay Webhook
-- @owner: KDL (lập phiếu & quét VietQR chuyển tiền) & SYSTEM/SEPAY (tự động xác nhận)
-- @access: KDL=CREATE/READ/DELETE_UNPAID(self) | SAN=READ
-- @rules: (1) pttps_ma đồng thời là mã nội dung chuyển khoản VietQR (NGOẠI LỆ: được hiển thị trên QR & nội dung chuyển khoản để SePay tự bóc tách, cấm sửa). (2) Chỉ gom các dòng hoadonkdltheokdl thuộc cùng kdl_ma đã đạt HOAN_THANH có chiết khấu Sàn > 0, hoặc DA_HUY có phần phí sàn trên phí hủy (hdtkdl_tongtienphuphi - hdtkdl_tienkdlthucnhan) > 0; chưa gắn pttps_ma và không còn sự cố đang treo. (3) Khi SePay bắn webhook tiền vào đúng tài khoản Sàn đã lưu cố định trên phiếu (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan) khớp pttps_ma và transferAmount >= pttps_tongtien -> tự động đặt pttps_trangthai = TRUE, pttps_thoidiemthanhtoan = NOW() và gửi thongbao_kdl + thongbao_san.
CREATE TABLE phieutattoanphisan (
    pttps_ma VARCHAR(50) NOT NULL, -- [AUTO] Mã phiếu kiêm mã nội dung chuyển khoản SePay (vd: PTTPS000001)
    pttps_thoidiemtao TIMESTAMPTZ NOT NULL,
    pttps_tongtien NUMERIC(14,2) NOT NULL, -- [CALC] Tổng phí chiết khấu sàn phải nộp của các dòng đơn trong phiếu
    pttps_trangthai BOOLEAN DEFAULT FALSE NOT NULL, -- FALSE = chờ KDL chuyển khoản, TRUE = SePay đã xác nhận tự động
    pttps_thoidiemthanhtoan TIMESTAMPTZ,
    pttps_ghichu TEXT,
    kdl_ma VARCHAR(50) NOT NULL,
    nhg_ma VARCHAR(50) NOT NULL,
    stmdtdl_ma VARCHAR(50) NOT NULL,
    ttnt_stmdtdl_sotaikhoan VARCHAR(50) NOT NULL,
    CONSTRAINT pk_phieutattoanphisan PRIMARY KEY (pttps_ma),
    CONSTRAINT ck_phieutattoanphisan_tongtien CHECK (pttps_tongtien > 0),
    CONSTRAINT fk_phieutattoanphisan_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_phieutattoanphisan_ttnt_stmdtdl FOREIGN KEY (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan) REFERENCES thongtinnhantien_stmdtdl (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: phieutrogiagiamgiasan (PhieuTroGiaGiamGiaSan)
-- @desc: Phiếu gom 1 hoặc nhiều phần đơn KDL (hoadonkdltheokdl) đã HOAN_THANH có hdtkdl_tongtiengiamsan > 0 để Admin Sàn quét 1 mã VietQR chuyển trả tiền trợ giá Mã giảm giá Sàn cho KDL, đối soát tự động qua SePay Webhook
-- @owner: SAN (lập phiếu & quét VietQR chuyển tiền cho KDL) & SYSTEM/SEPAY (tự động xác nhận)
-- @access: SAN=CREATE/READ/DELETE_UNPAID | KDL=READ(self)
-- @rules: (1) pttg_ma đồng thời là mã nội dung chuyển khoản VietQR (NGOẠI LỆ: được hiển thị trên QR & nội dung chuyển khoản để SePay tự bóc tách, cấm sửa). (2) Chỉ gom các dòng hoadonkdltheokdl của cùng 1 kdl_ma đã đạt HOAN_THANH, có hdtkdl_tongtiengiamsan > 0 và chưa gắn pttg_ma. (3) Khi SePay bắn webhook tiền vào đúng tài khoản KDL đã lưu cố định trên phiếu (nhg_ma, ttnt_kdl_sotaikhoan) khớp pttg_ma và transferAmount >= pttg_tongtien -> tự động đặt pttg_trangthai = TRUE, pttg_thoidiemthanhtoan = NOW() và gửi thongbao_kdl + thongbao_san.
CREATE TABLE phieutrogiagiamgiasan (
    pttg_ma VARCHAR(50) NOT NULL, -- [AUTO] Mã phiếu kiêm mã nội dung chuyển khoản SePay (vd: PTTG000001)
    pttg_thoidiemtao TIMESTAMPTZ NOT NULL,
    pttg_tongtien NUMERIC(14,2) NOT NULL, -- [CALC] SUM(hdtkdl_tongtiengiamsan) của các dòng đơn trong phiếu
    pttg_trangthai BOOLEAN DEFAULT FALSE NOT NULL, -- FALSE = chờ Sàn chuyển khoản, TRUE = SePay đã xác nhận tự động
    pttg_thoidiemthanhtoan TIMESTAMPTZ,
    pttg_ghichu TEXT,
    stmdtdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    nhg_ma VARCHAR(50) NOT NULL,
    ttnt_kdl_sotaikhoan VARCHAR(50) NOT NULL,
    CONSTRAINT pk_phieutrogiagiamgiasan PRIMARY KEY (pttg_ma),
    CONSTRAINT ck_phieutrogiagiamgiasan_tongtien CHECK (pttg_tongtien > 0),
    CONSTRAINT fk_phieutrogiagiamgiasan_stmdtdl_ma FOREIGN KEY (stmdtdl_ma) REFERENCES santhuongmaidientudulich (stmdtdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_phieutrogiagiamgiasan_ttnt_kdl FOREIGN KEY (kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan) REFERENCES thongtinnhantien_kdl (kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hoadonkdltheokdl (HoaDonKDLTheoKDL)
-- @desc: Tách phần doanh thu (DV & DTQ), chiết khấu (DV & DTQ), giảm giá KDL, giảm giá Sàn phân bổ, phụ phí, mã đối soát SePay và liên kết phiếu tất toán phí sàn / phiếu trợ giá Sàn theo từng KDL trong cùng 1 hóa đơn tổng
-- @owner: KDL (nhận thanh toán VietQR từ khách qua SePay, check-in vé, lập phiếu tất toán phí sàn) & SAN (lập phiếu trả trợ giá giảm giá Sàn)
-- @access: KH=READ(đơn của mình) | KDL=READ(kdl_ma của mình) | SAN=READ
-- @rules: (1) Mỗi kdl_ma xuất hiện trong chitietlichtrinh_* của hóa đơn tạo đúng 1 dòng tại đây kèm hdtkdl_madoisoat UNIQUE (hiển thị trên VietQR để Khách chuyển thẳng vào thongtinnhantien_kdl của KDL này). (2) G_i = tongtiendv + tongtiendtq; tongtiengiamkdl = MIN(G_i, G_i * mgg_kdl_phantram / 100, trần); tongtiengiamsan phân bổ theo G_i * mgg_san_phantramgiam / 100 (chặn trần <= G_i - tongtiengiamkdl); tongtienthanhtoan = MAX(0, G_i - tongtiengiamkdl - tongtiengiamsan); tienkdlthucnhan = MAX(0, G_i - tongtiengiamkdl - chieckhaudv - chieckhaudtq) (khi thống kê thực nhận sau hoàn tiền sự cố lấy MAX(0, tienkdlthucnhan - SUM(ht_kdl_sotienhoan của phiếu sự cố))). (3) Khi hủy đơn đã thanh toán (DA_HUY): giữ nguyên tongtienthanhtoan gốc để lưu vết SePay, ghi phí hủy (MIN(tongtienthanhtoan, G_i * pphd_kdl_phantram / 100)) vào tongtienphuphi, cập nhật tienkdlthucnhan = phí hủy sau trừ % chiết khấu Sàn; nếu tiền thừa hoàn khách (tongtienthanhtoan - tongtienphuphi) > 0 thì tự động lập phiếu hoantien_kdl (ycxlsc_kdl_ma = NULL) gắn vào thongtinnhantien_kh khách đã chọn để KDL chuyển hoàn kèm lưu minh chứng và Khách bấm xác nhận đã nhận tiền.
CREATE TABLE hoadonkdltheokdl (
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    hdtkdl_madoisoat VARCHAR(50) NOT NULL UNIQUE, -- [AUTO] Mã nội dung chuyển khoản VietQR SePay cho Khách thanh toán trực tiếp cho KDL này (vd: DHKDL000001)
    hdtkdl_tongtiendichvu NUMERIC(14,2) NOT NULL, -- [CALC] SUM(chitietlichtrinh_dvkdl.ctlt_dvkdl_thanhtien) thuộc KDL này
    hdtkdl_tongtiendiemthamquan NUMERIC(14,2) NOT NULL, -- [CALC] SUM(chitietlichtrinh_dtq.ctlt_dtq_thanhtien) thuộc KDL này
    hdtkdl_tongtienchieckhaudv NUMERIC(14,2) NOT NULL, -- [CALC] SUM(chitietlichtrinh_dvkdl.ctlt_dvkdl_tongtienchieckhau) thuộc KDL này
    hdtkdl_tongtienchieckhaudtq NUMERIC(14,2) NOT NULL, -- [CALC] SUM(chitietlichtrinh_dtq.ctlt_dtq_tongtienchieckhau) thuộc KDL này
    hdtkdl_tongtienphuphi NUMERIC(14,2) NOT NULL, -- [CALC] Tổng phuphi_hdkdl của KDL này (0 khi đặt; cập nhật nếu hủy sau thanh toán)
    hdtkdl_tongtiengiamkdl NUMERIC(14,2) NOT NULL, -- [CALC] Tiền giảm bởi mgg_kdl_ma tính % trên G_i = (tongtiendv + tongtiendtq)
    hdtkdl_tongtiengiamsan NUMERIC(14,2) NOT NULL, -- [CALC] Tiền giảm bởi mgg_san_ma phân bổ cho KDL này (Sàn chuyển trả lại cho KDL qua pttg_ma)
    hdtkdl_tongtienthanhtoan NUMERIC(14,2) NOT NULL, -- [CALC] Số tiền Khách quét VietQR chuyển cho KDL này = MAX(0, G_i - tongtiengiamkdl - tongtiengiamsan)
    hdtkdl_tienkdlthucnhan NUMERIC(14,2) NOT NULL, -- [CALC] Doanh thu ròng của KDL sau giảm KDL & chiết khấu Sàn = MAX(0, G_i - tongtiengiamkdl - chieckhaudv - chieckhaudtq)
    hdtkdl_ghichu TEXT,
    mgg_kdl_ma VARCHAR(50),
    pttps_ma VARCHAR(50), -- FK tới phieutattoanphisan (NULL = KDL chưa tất toán phí sàn của đơn này)
    pttg_ma VARCHAR(50), -- FK tới phieutrogiagiamgiasan (NULL = Sàn chưa chuyển trả trợ giá giảm giá Sàn của đơn này)
    CONSTRAINT pk_hoadonkdltheokdl PRIMARY KEY (hd_kdl_ma, kdl_ma),
    CONSTRAINT ck_hoadonkdltheokdl_tongtiendichvu CHECK (hdtkdl_tongtiendichvu >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtiendiemthamquan CHECK (hdtkdl_tongtiendiemthamquan >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtienchieckhaudv CHECK (hdtkdl_tongtienchieckhaudv >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtienchieckhaudtq CHECK (hdtkdl_tongtienchieckhaudtq >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtienphuphi CHECK (hdtkdl_tongtienphuphi >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtiengiamkdl CHECK (hdtkdl_tongtiengiamkdl >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtiengiamsan CHECK (hdtkdl_tongtiengiamsan >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tongtienthanhtoan CHECK (hdtkdl_tongtienthanhtoan >= 0),
    CONSTRAINT ck_hoadonkdltheokdl_tienkdlthucnhan CHECK (hdtkdl_tienkdlthucnhan >= 0),
    CONSTRAINT fk_hoadonkdltheokdl_hd_kdl_ma FOREIGN KEY (hd_kdl_ma) REFERENCES hoadonkhudulich (hd_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoadonkdltheokdl_kdl_ma FOREIGN KEY (kdl_ma) REFERENCES khudulich (kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoadonkdltheokdl_mgg_kdl_ma FOREIGN KEY (mgg_kdl_ma) REFERENCES magiamgiakhudulich (mgg_kdl_ma) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_hoadonkdltheokdl_pttps_ma FOREIGN KEY (pttps_ma) REFERENCES phieutattoanphisan (pttps_ma) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_hoadonkdltheokdl_pttg_ma FOREIGN KEY (pttg_ma) REFERENCES phieutrogiagiamgiasan (pttg_ma) ON UPDATE CASCADE ON DELETE SET NULL
);



-- @table: thongbao_kdl_file (ThongBao_KDL_file)
-- @desc: File đính kèm của thông báo gửi KDL
-- @owner: KDL (theo thongbao_kdl.kdl_ma)
-- @access: KDL=READ(self) | SAN=CREATE/READ
CREATE TABLE thongbao_kdl_file (
    tbkdlf_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkdlf_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kdl_file PRIMARY KEY (tbkdlf_ma),
    CONSTRAINT fk_thongbao_kdl_file_tbkdl_ma FOREIGN KEY (tbkdl_ma) REFERENCES thongbao_kdl (tbkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thongbao_kdl_hinh_anh (ThongBao_KDL_Hinh_Anh)
-- @desc: Hình ảnh đính kèm của thông báo gửi KDL
-- @owner: KDL (theo thongbao_kdl.kdl_ma)
-- @access: KDL=READ(self) | SAN=CREATE/READ
CREATE TABLE thongbao_kdl_hinh_anh (
    tbkdlh_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkdlh_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbkdlh_mota TEXT,
    tbkdlh_thutu INTEGER NOT NULL,
    tbkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kdl_hinh_anh PRIMARY KEY (tbkdlh_ma),
    CONSTRAINT ck_thongbao_kdl_hinh_anh_tbkdlh_thutu CHECK (tbkdlh_thutu >= 0),
    CONSTRAINT fk_thongbao_kdl_hinh_anh_tbkdl_ma FOREIGN KEY (tbkdl_ma) REFERENCES thongbao_kdl (tbkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: chitiet_tt_duyet_dvkdl (ChiTiet_TT_Duyet_DVKDL)
-- @desc: Lịch sử chuyển trạng thái duyệt của dịch vụ (dichvu_kdl)
-- @owner: SAN (duyệt/từ chối/đình chỉ) & KDL (gửi duyệt)
-- @access: KDL=READ(self)/INSERT(gửi duyệt) | SAN=CREATE/READ
-- @triggers: (1) Khi tạo mới dịch vụ -> tự động tạo bản ghi đầu tiên ở trạng thái 'Chưa gửi duyệt'. (2) Khi KDL cập nhật (sửa) dịch vụ -> tự động tạo bản ghi mới chuyển về trạng thái 'Chưa gửi duyệt'. (3) Mỗi lần KDL bấm gửi duyệt chuyển qua trạng thái 'Chưa Duyệt' -> gửi thongbao_san kèm link mở trực tiếp trang duyệt chi tiết dịch vụ đó. (4) Mỗi khi Admin sàn trả kết quả duyệt/từ chối/đình chỉ -> tự động gửi thongbao_kdl cho KDL sở hữu dịch vụ.
CREATE TABLE chitiet_tt_duyet_dvkdl (
    ct_tt_duyet_dvkdl_thoidiem TIMESTAMPTZ NOT NULL,
    ct_tt_duyet_dvkdl_noidung TEXT,
    dvkdl_ma VARCHAR(50) NOT NULL,
    ttduyet_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitiet_tt_duyet_dvkdl PRIMARY KEY (dvkdl_ma, ttduyet_ma, ct_tt_duyet_dvkdl_thoidiem),
    CONSTRAINT fk_chitiet_tt_duyet_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chitiet_tt_duyet_dvkdl_ttduyet_ma FOREIGN KEY (ttduyet_ma) REFERENCES trangthaiduyet (ttduyet_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: dvkdl_tonngay (DVKDL_TonNgay)
-- @desc: Tồn vé thực tế của dịch vụ theo (đối tượng vé, dịch vụ, khung giờ, ngày) để bán đúng số vé còn lại
-- @owner: KDL (cấu hình) & SYSTEM (trừ/hoàn khi đặt/hủy đơn)
-- @access: PUBLIC=READ | KDL=READ/MANAGE(self) | SAN=READ
-- @rules: Phải dùng TRANSACTION + SELECT ... FOR UPDATE khi kiểm tra & trừ dvkdlton_soluongton lúc đặt đơn để chống bán vượt vé (oversell).
CREATE TABLE dvkdl_tonngay (
    dvkdlton_ngay DATE NOT NULL,
    dvkdlton_soluongton INTEGER NOT NULL, -- Số vé còn lại của (dtv_ma, dvkdl_ma, kgpvkdl_ma, ngay); trừ có khóa dòng
    dvkdlton_sovetoidatrongngay INTEGER NOT NULL, -- [SNAPSHOT] Lấy từ dichvu_kdl.dvkdl_sovetoidatrongngay; không tự thay đổi trừ khi cột gốc được sửa (áp cho bản ghi sau)
    dtv_ma VARCHAR(50) NOT NULL,
    dvkdl_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_dvkdl_tonngay PRIMARY KEY (dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay),
    CONSTRAINT ck_dvkdl_tonngay_dvkdlton_soluongton CHECK (dvkdlton_soluongton >= 0),
    CONSTRAINT ck_dvkdl_tonngay_dvkdlton_sovetoidatrongngay CHECK (dvkdlton_sovetoidatrongngay >= 0),
    CONSTRAINT fk_dvkdl_tonngay_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_dvkdl_tonngay_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_dvkdl_tonngay_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: gia_dvkdl (Gia_DVKDL)
-- @desc: Lịch sử giá dịch vụ theo (đối tượng vé, dịch vụ, khung giờ, thời điểm áp dụng)
-- @owner: KDL
-- @access: PUBLIC=READ (giá hiệu lực mới nhất) | KDL=CREATE/READ(self) | SAN=READ
-- @rules: Giá hiệu lực là bản ghi có gdvkdl_thoidiem gần nhất <= thời điểm tính giá (cùng dtv_ma, dvkdl_ma, kgpvkdl_ma).
CREATE TABLE gia_dvkdl (
    gdvkdl_thoidiem TIMESTAMPTZ NOT NULL,
    gdvkdl_gia NUMERIC(14,2) NOT NULL,
    dtv_ma VARCHAR(50) NOT NULL,
    dvkdl_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_gia_dvkdl PRIMARY KEY (dtv_ma, dvkdl_ma, kgpvkdl_ma, gdvkdl_thoidiem),
    CONSTRAINT ck_gia_dvkdl_gdvkdl_gia CHECK (gdvkdl_gia >= 0),
    CONSTRAINT fk_gia_dvkdl_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_gia_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_gia_dvkdl_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hinhanhdvkdl (HinhAnhDVKDL)
-- @desc: Album hình ảnh của dịch vụ KDL
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
CREATE TABLE hinhanhdvkdl (
    hadvkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    hadvkdl_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    hadvkdl_thutu INTEGER NOT NULL, -- Thứ tự hiển thị (>= 0); nếu đặt là ảnh chính thì hadvkdl_thutu = 0
    hadvkdl_mota TEXT,
    dvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_hinhanhdvkdl PRIMARY KEY (hadvkdl_ma),
    CONSTRAINT ck_hinhanhdvkdl_hadvkdl_thutu CHECK (hadvkdl_thutu >= 0),
    CONSTRAINT fk_hinhanhdvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: kdv_dichvu (Dịch vụ thuộc khu dịch vụ)
-- @desc: Bảng nối n-n xác định dịch vụ được phục vụ ở những khu dịch vụ nào của KDL
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
-- @rules: Bắt buộc chọn ít nhất 1 khu dịch vụ khi tạo dichvu_kdl; khi xóa dichvu_kdl hoặc khudichvu thì tự động xóa bản ghi kdv_dichvu (chặn xóa khudichvu nếu làm một dichvu_kdl không còn khu dịch vụ nào).
-- @forbid: Chỉ được ghép dichvu_kdl và khudichvu thuộc cùng một kdl_ma.
CREATE TABLE kdv_dichvu (
    dvkdl_ma VARCHAR(50) NOT NULL,
    kdv_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_kdv_dichvu PRIMARY KEY (dvkdl_ma, kdv_ma),
    CONSTRAINT fk_kdv_dichvu_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_kdv_dichvu_kdv_ma FOREIGN KEY (kdv_ma) REFERENCES khudichvu (kdv_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thich_dvkdl (Relationship_60)
-- @desc: Khách hàng nhấn thích dịch vụ của KDL
-- @owner: KH (theo kh_ma)
-- @access: KH=CREATE/DELETE/READ(self) | KDL/SAN=READ
-- @triggers: Cập nhật bộ đếm dichvu_kdl.dvkdl_luotthich.
CREATE TABLE thich_dvkdl (
    dvkdl_ma VARCHAR(50) NOT NULL,
    kh_ma VARCHAR(50) NOT NULL,
    thoi_diem TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT pk_thich_dvkdl PRIMARY KEY (dvkdl_ma, kh_ma),
    CONSTRAINT fk_thich_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_thich_dvkdl_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: videodvkdl (VideoDVKDL)
-- @desc: Video giới thiệu của dịch vụ KDL
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
CREATE TABLE videodvkdl (
    vdvkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    vdvkdl_ten VARCHAR(100) NOT NULL,
    vdvkdl_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    vdvkdl_thuthu INTEGER NOT NULL,
    dvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_videodvkdl PRIMARY KEY (vdvkdl_ma),
    CONSTRAINT ck_videodvkdl_vdvkdl_thuthu CHECK (vdvkdl_thuthu >= 0),
    CONSTRAINT fk_videodvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: chitiet_ttd_dtq (ChiTiet_TTD_DTQ)
-- @desc: Lịch sử chuyển trạng thái duyệt của điểm tham quan (diem_tham_quan)
-- @owner: SAN (duyệt/từ chối/đình chỉ) & KDL (gửi duyệt)
-- @access: KDL=READ(self)/INSERT(gửi duyệt) | SAN=CREATE/READ
-- @triggers: (1) Khi tạo mới điểm tham quan -> tự động tạo bản ghi đầu tiên ở trạng thái 'Chưa gửi duyệt'. (2) Khi KDL cập nhật (sửa) điểm tham quan -> tự động tạo bản ghi mới chuyển về trạng thái 'Chưa gửi duyệt'. (3) Mỗi lần KDL bấm gửi duyệt chuyển qua trạng thái 'Chưa Duyệt' -> gửi thongbao_san kèm link mở trực tiếp trang duyệt chi tiết điểm tham quan đó. (4) Mỗi khi Admin sàn trả kết quả duyệt/từ chối/đình chỉ -> tự động gửi thongbao_kdl cho KDL sở hữu điểm tham quan.
CREATE TABLE chitiet_ttd_dtq (
    ctd_dtq_thoidiem TIMESTAMPTZ NOT NULL,
    ctd_dtq_noidung TEXT,
    dtq_ma VARCHAR(50) NOT NULL,
    ttduyet_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitiet_ttd_dtq PRIMARY KEY (dtq_ma, ttduyet_ma, ctd_dtq_thoidiem),
    CONSTRAINT fk_chitiet_ttd_dtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chitiet_ttd_dtq_ttduyet_ma FOREIGN KEY (ttduyet_ma) REFERENCES trangthaiduyet (ttduyet_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: dtq_tonngay (DTQ_TonNgay)
-- @desc: Tồn vé thực tế của điểm tham quan theo (điểm tham quan, đối tượng vé, khung giờ, ngày)
-- @owner: KDL (cấu hình) & SYSTEM (trừ/hoàn khi đặt/hủy đơn)
-- @access: PUBLIC=READ | KDL=READ/MANAGE(self) | SAN=READ
-- @rules: Phải dùng TRANSACTION + SELECT ... FOR UPDATE khi kiểm tra & trừ dtqton_soluongton lúc đặt đơn để chống oversell.
CREATE TABLE dtq_tonngay (
    dtqton_ngay DATE NOT NULL,
    dtqton_sovetoida INTEGER NOT NULL, -- [SNAPSHOT] Lấy từ diem_tham_quan.dtq_sovetoidatrongngay
    dtqton_soluongton INTEGER NOT NULL, -- Số vé còn lại của (dtq_ma, dtv_ma, kgpvkdl_ma, ngay); trừ có khóa dòng
    dtq_ma VARCHAR(50) NOT NULL,
    dtv_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_dtq_tonngay PRIMARY KEY (dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay),
    CONSTRAINT ck_dtq_tonngay_dtqton_sovetoida CHECK (dtqton_sovetoida >= 0),
    CONSTRAINT ck_dtq_tonngay_dtqton_soluongton CHECK (dtqton_soluongton >= 0),
    CONSTRAINT fk_dtq_tonngay_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_dtq_tonngay_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_dtq_tonngay_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: giathamquan (GiaThamQuan)
-- @desc: Lịch sử giá vé điểm tham quan theo (điểm tham quan, đối tượng vé, khung giờ, thời điểm áp dụng)
-- @owner: KDL
-- @access: PUBLIC=READ (giá hiệu lực mới nhất) | KDL=CREATE/READ(self) | SAN=READ
-- @rules: Giá hiệu lực là bản ghi có gtq_thoidiem gần nhất <= thời điểm tính giá (cùng dtq_ma, dtv_ma, kgpvkdl_ma).
CREATE TABLE giathamquan (
    gtq_thoidiem TIMESTAMPTZ NOT NULL,
    gtq_gia NUMERIC(14,2) NOT NULL,
    dtq_ma VARCHAR(50) NOT NULL,
    dtv_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_giathamquan PRIMARY KEY (dtq_ma, dtv_ma, kgpvkdl_ma, gtq_thoidiem),
    CONSTRAINT ck_giathamquan_gtq_gia CHECK (gtq_gia >= 0),
    CONSTRAINT fk_giathamquan_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_giathamquan_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_giathamquan_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hinhanhdtq (HinhAnhDTQ)
-- @desc: Album hình ảnh của điểm tham quan
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
CREATE TABLE hinhanhdtq (
    hadtq_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    hadtq_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    hadtq_mota TEXT,
    hadtq_sothutu INTEGER NOT NULL, -- Thứ tự hiển thị (>= 0); nếu đặt là ảnh chính thì hadtq_sothutu = 0
    dtq_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_hinhanhdtq PRIMARY KEY (hadtq_ma),
    CONSTRAINT ck_hinhanhdtq_hadtq_sothutu CHECK (hadtq_sothutu >= 0),
    CONSTRAINT fk_hinhanhdtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thich_dtq (Relationship_61)
-- @desc: Khách hàng nhấn thích điểm tham quan
-- @owner: KH (theo kh_ma)
-- @access: KH=CREATE/DELETE/READ(self) | KDL/SAN=READ
-- @triggers: Cập nhật bộ đếm diem_tham_quan.dtq_luotthich.
CREATE TABLE thich_dtq (
    dtq_ma VARCHAR(50) NOT NULL,
    kh_ma VARCHAR(50) NOT NULL,
    thoi_diem TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT pk_thich_dtq PRIMARY KEY (dtq_ma, kh_ma),
    CONSTRAINT fk_thich_dtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_thich_dtq_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: videodtq (VIdeoDTQ)
-- @desc: Video giới thiệu của điểm tham quan
-- @owner: KDL
-- @access: PUBLIC=READ | KDL=CRUD(self) | SAN=READ
CREATE TABLE videodtq (
    vdtq_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    vdtq_ten VARCHAR(100) NOT NULL,
    vdtq_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    vdtq_thutu INTEGER NOT NULL,
    dtq_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_videodtq PRIMARY KEY (vdtq_ma),
    CONSTRAINT ck_videodtq_vdtq_thutu CHECK (vdtq_thutu >= 0),
    CONSTRAINT fk_videodtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: chitietlichtrinh_dtq (ChiTietLichTrinh_DTQ)
-- @desc: Dòng vé điểm tham quan nằm trong lịch trình (mỗi dòng có ctlt_dtq_soluong vé; khi đơn lên DA_THANH_TOAN sẽ sinh tương ứng ctlt_dtq_soluong bản ghi ở ve_dtq_kdl)
-- @owner: KH (theo lichtrinh.kh_ma)
-- @access: KH=CRUD(self khi lt_dadat=FALSE) | KDL/SAN=READ(khi đã đặt)
-- @rules: (1) Cặp (dtq_ma, kgpvkdl_ma) phải tồn tại trong khunggio_dtq. (2) TIME(ctlt_dtq_thoidiemdukien) nằm trong khung giờ kgpvkdl_ma. (3) DATE(ctlt_dtq_thoidiemdukien) + kgpvkdl_ma dùng tra & trừ tồn vé ở dtq_tonngay. (4) ctlt_dtq_thanhtien = ctlt_dtq_soluong * ctlt_dtq_dongia. (5) Khi đơn chuyển sang DA_THANH_TOAN, tự động sinh ctlt_dtq_soluong dòng vé trong ve_dtq_kdl để check-in từng vé lẻ (chỉ có check-in, không có check-out).
-- @forbid: Khi lichtrinh.lt_dadat = TRUE, KHÓA chỉ đọc 100% toàn bộ bản ghi để giữ nguyên lịch sử hóa đơn.
CREATE TABLE chitietlichtrinh_dtq (
    ctlt_dtq_soluong INTEGER NOT NULL,
    ctlt_dtq_dongia NUMERIC(14,2) NOT NULL, -- [SNAPSHOT][LOCKED_AFTER_ORDER] Giá tại thời điểm đặt từ giathamquan
    ctlt_dtq_thanhtien NUMERIC(14,2) NOT NULL, -- [CALC][LOCKED_AFTER_ORDER] soluong * dongia
    ctlt_dtq_tongtienchieckhau NUMERIC(14,2) NOT NULL, -- [CALC][SNAPSHOT][LOCKED_AFTER_ORDER] Tiền chiết khấu tính theo phichieckhausan của ngành lá
    ctlt_dtq_ghichu TEXT,
    ctlt_dtq_thoidiemdukien TIMESTAMPTZ NOT NULL, -- [LOCKED_AFTER_ORDER] Ngày giờ đến dự kiến trong khung giờ kgpvkdl_ma
    dtq_ma VARCHAR(50) NOT NULL,
    dtv_ma VARCHAR(50) NOT NULL,
    lt_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitietlichtrinh_dtq PRIMARY KEY (dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien),
    CONSTRAINT ck_chitietlichtrinh_dtq_soluong CHECK (ctlt_dtq_soluong >= 0),
    CONSTRAINT ck_chitietlichtrinh_dtq_dongia CHECK (ctlt_dtq_dongia >= 0),
    CONSTRAINT ck_chitietlichtrinh_dtq_thanhtien CHECK (ctlt_dtq_thanhtien >= 0),
    CONSTRAINT ck_chitietlichtrinh_dtq_tongtienchieckhau CHECK (ctlt_dtq_tongtienchieckhau >= 0),
    CONSTRAINT fk_chitietlichtrinh_dtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chitietlichtrinh_dtq_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chitietlichtrinh_dtq_lt_ma FOREIGN KEY (lt_ma) REFERENCES lichtrinh (lt_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chitietlichtrinh_dtq_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: chitiettrangthai_hdkdl (ChiTietTrangThai_HDKDL)
-- @desc: Lịch sử chuyển trạng thái của hóa đơn tổng (hoadonkhudulich) theo 4 mã: CHO_THANH_TOAN, DA_THANH_TOAN, HOAN_THANH, DA_HUY
-- @owner: SYSTEM / SEPAY_WEBHOOK / KH (hủy đơn)
-- @access: KH=READ(self) | KDL=READ(đơn liên quan) | SAN=READ
-- @triggers: (1) Đặt đơn -> khởi tạo CHO_THANH_TOAN ở cả đơn tổng và mọi KDL con. (2) Khi SePay Webhook xác nhận tất cả các dòng hoadonkdltheokdl con đều đã DA_THANH_TOAN -> hệ thống tự động ghi DA_THANH_TOAN lên đơn tổng. (3) Hủy đơn (khi CHO_THANH_TOAN hoặc quá 24h; hoặc khi DA_THANH_TOAN chưa có vé nào check-in, còn hạn pphd_kdl_thoigiandoi và NOW() < MIN(thoidiemdukien)) -> đồng bộ DA_HUY xuống mọi KDL con. (4) Khi tất cả KDL con đều đạt HOAN_THANH -> hệ thống tự ghi HOAN_THANH lên đơn tổng; gửi thongbao_kh và thongbao_kdl tương ứng.
CREATE TABLE chitiettrangthai_hdkdl (
    cttt_hdkdl_thoidiem TIMESTAMPTZ NOT NULL,
    cttt_hdkdl_ghichu TEXT,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    ttd_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitiettrangthai_hdkdl PRIMARY KEY (hd_kdl_ma, ttd_ma, cttt_hdkdl_thoidiem),
    CONSTRAINT fk_chitiettrangthai_hdkdl_hd_kdl_ma FOREIGN KEY (hd_kdl_ma) REFERENCES hoadonkhudulich (hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chitiettrangthai_hdkdl_ttd_ma FOREIGN KEY (ttd_ma) REFERENCES trangthaidon (ttd_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: chitiettrangthai_hdkdl_theokdl (ChiTietTrangThai_HDKDL_TheoKDL)
-- @desc: Lịch sử chuyển trạng thái của từng phần hóa đơn theo KDL (hoadonkdltheokdl) theo 4 mã: CHO_THANH_TOAN, DA_THANH_TOAN, HOAN_THANH, DA_HUY
-- @owner: SYSTEM / SEPAY_WEBHOOK (tự chuyển DA_THANH_TOAN khi nhận tiền & tự chuyển HOAN_THANH khi check-in đủ 100% vé hoặc quá ca cuối) & KDL (chốt quá giờ)
-- @access: KH=READ(đơn của mình) | KDL=READ/CREATE(chốt quá giờ phần kdl_ma của mình) | SAN=READ
-- @triggers: (1) Khi SePay bắn webhook tiền vào STK của KDL khớp hdtkdl_madoisoat -> tự động ghi DA_THANH_TOAN cho KDL này và sinh toàn bộ vé (ve_dv_kdl, ve_dtq_kdl) thuộc KDL này trong đơn (nếu hdtkdl_tongtienthanhtoan = 0 do giảm 100% thì tự lên DA_THANH_TOAN & sinh vé ngay lúc đặt). (2) Tự động ghi HOAN_THANH ngay khi 100% vé thuộc KDL này trong đơn đã check-in, hoặc khi đã qua giờ kết thúc ca phục vụ cuối cùng của KDL này trong đơn (vé bỏ dở giữ NULL). (3) Khi tất cả KDL con cùng hd_kdl_ma đều đạt DA_THANH_TOAN hoặc đều đạt HOAN_THANH -> tự động đồng bộ trạng thái tương ứng lên chitiettrangthai_hdkdl của đơn tổng và gửi thongbao_kh.
CREATE TABLE chitiettrangthai_hdkdl_theokdl (
    cttt_hdkdl_kdl_thoidiem TIMESTAMPTZ NOT NULL,
    cttt_hdkdl_kdl_ghichu TEXT,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    ttd_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitiettrangthai_hdkdl_theokdl PRIMARY KEY (hd_kdl_ma, kdl_ma, ttd_ma, cttt_hdkdl_kdl_thoidiem),
    CONSTRAINT fk_cttt_hdkdl_theokdl_hoadonkdltheokdl FOREIGN KEY (hd_kdl_ma, kdl_ma) REFERENCES hoadonkdltheokdl (hd_kdl_ma, kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_cttt_hdkdl_theokdl_ttd_ma FOREIGN KEY (ttd_ma) REFERENCES trangthaidon (ttd_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: danhgiadiemthamquan (DanhGiaDiemThamQuan)
-- @desc: Đánh giá của khách hàng (tối đa 1 lần/hóa đơn) cho từng điểm tham quan đã thực tế check-in trong hóa đơn (kèm phản hồi của KDL)
-- @owner: KH (viết đánh giá) & KDL (viết phản hồi)
-- @access: PUBLIC=READ | KH=CREATE(self) | KDL=UPDATE_PHANHOI(self) | SAN=READ
-- @rules: Khóa chính (dtq_ma, hd_kdl_ma) bảo đảm mỗi điểm tham quan chỉ được đánh giá 1 lần trên 1 hóa đơn; chỉ được đánh giá khi phần đơn hoadonkdltheokdl của KDL sở hữu dtq_ma đã đạt HOAN_THANH VÀ có ít nhất 1 vé của dtq_ma trong đơn đã check-in (ve_dtq_kdl_thoidiemcheckin IS NOT NULL).
CREATE TABLE danhgiadiemthamquan (
    dgdtq_thoidiem TIMESTAMPTZ NOT NULL,
    dgdtq_sao INTEGER NOT NULL, -- Điểm sao đánh giá (1..5)
    dgdtq_noidung TEXT,
    dgdtq_hinhanh TEXT,
    dgdtq_video TEXT,
    dgdtq_thoidiemphanhoi TIMESTAMPTZ, -- Thời điểm KDL phản hồi đánh giá (NULL nếu chưa phản hồi)
    dgdtq_noidungphanhoi TEXT, -- Nội dung KDL phản hồi đánh giá
    dtq_ma VARCHAR(50) NOT NULL,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_danhgiadiemthamquan PRIMARY KEY (dtq_ma, hd_kdl_ma),
    CONSTRAINT ck_danhgiadiemthamquan_dgdtq_sao CHECK (dgdtq_sao BETWEEN 1 AND 5),
    CONSTRAINT fk_danhgiadiemthamquan_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_danhgiadiemthamquan_hd_kdl_ma FOREIGN KEY (hd_kdl_ma) REFERENCES hoadonkhudulich (hd_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: danhgiakdl (DanhGiaKDL)
-- @desc: Đánh giá của khách hàng (tối đa 1 lần/hóa đơn) cho từng dịch vụ KDL đã thực tế check-in trong hóa đơn (kèm phản hồi của KDL)
-- @owner: KH (viết đánh giá) & KDL (viết phản hồi)
-- @access: PUBLIC=READ | KH=CREATE(self) | KDL=UPDATE_PHANHOI(self) | SAN=READ
-- @rules: Khóa chính (dvkdl_ma, hd_kdl_ma) bảo đảm mỗi dịch vụ chỉ được đánh giá 1 lần trên 1 hóa đơn; chỉ được đánh giá khi phần đơn hoadonkdltheokdl của KDL sở hữu dvkdl_ma đã đạt HOAN_THANH VÀ có ít nhất 1 vé của dvkdl_ma trong đơn đã check-in (ve_dv_kdl_thoidiemcheckin IS NOT NULL).
CREATE TABLE danhgiakdl (
    dgdvkdl_thoidiem TIMESTAMPTZ NOT NULL,
    dgdvkdl_sao INTEGER NOT NULL, -- Điểm sao đánh giá (1..5)
    dgdvkdl_noidung TEXT,
    dgdvkdl_hinhanh TEXT,
    dgdvkdl_video TEXT,
    dgdvkdl_thoidiemphanhoi TIMESTAMPTZ, -- Thời điểm KDL phản hồi đánh giá (NULL nếu chưa phản hồi)
    dgdvkdl_noidungphanhoi TEXT, -- Nội dung KDL phản hồi đánh giá
    dvkdl_ma VARCHAR(50) NOT NULL,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_danhgiakdl PRIMARY KEY (dvkdl_ma, hd_kdl_ma),
    CONSTRAINT ck_danhgiakdl_dgdvkdl_sao CHECK (dgdvkdl_sao BETWEEN 1 AND 5),
    CONSTRAINT fk_danhgiakdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_danhgiakdl_hd_kdl_ma FOREIGN KEY (hd_kdl_ma) REFERENCES hoadonkhudulich (hd_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: danhgiaphucvukdl (DanhGiaPhucVuKDL)
-- @desc: Đánh giá chất lượng phục vụ chung của KDL (tối đa 1 lần trên từng phần hóa đơn theo KDL)
-- @owner: KH (viết đánh giá) & KDL (viết phản hồi)
-- @access: PUBLIC=READ | KH=CREATE(self) | KDL=UPDATE_PHANHOI(self) | SAN=READ
-- @rules: PK kiêm FK ghép (hd_kdl_ma, kdl_ma) -> hoadonkdltheokdl (quan hệ 1-1 tùy chọn) bảo đảm mỗi phần hóa đơn KDL chỉ được đánh giá phục vụ đúng 1 lần duy nhất ngay khi hoadonkdltheokdl của KDL đó đạt trạng thái HOAN_THANH.
CREATE TABLE danhgiaphucvukdl (
    dgpgkdl_thoidiem TIMESTAMPTZ NOT NULL,
    dgpgkdl_sao INTEGER NOT NULL, -- Điểm sao đánh giá (1..5)
    dgpgkdl_noidung TEXT,
    dgpgkdl_hinhanh TEXT,
    dgpgkdl_video TEXT,
    dgpgkdl_thoidiemphanhoi TIMESTAMPTZ, -- Thời điểm KDL phản hồi đánh giá (NULL nếu chưa phản hồi)
    dgpgkdl_noidungphanhoi TEXT, -- Nội dung KDL phản hồi đánh giá
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_danhgiaphucvukdl PRIMARY KEY (hd_kdl_ma, kdl_ma),
    CONSTRAINT ck_danhgiaphucvukdl_dgpgkdl_sao CHECK (dgpgkdl_sao BETWEEN 1 AND 5),
    CONSTRAINT fk_danhgiaphucvukdl_hoadonkdltheokdl FOREIGN KEY (hd_kdl_ma, kdl_ma) REFERENCES hoadonkdltheokdl (hd_kdl_ma, kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: chitietlichtrinh_dvkdl (ChiTietLichTrinh_DVKDL)
-- @desc: Dòng vé dịch vụ nằm trong lịch trình (mỗi dòng có ctlt_dvkdl_soluong vé; khi đơn lên DA_THANH_TOAN sẽ sinh tương ứng ctlt_dvkdl_soluong bản ghi ở ve_dv_kdl)
-- @owner: KH (theo lichtrinh.kh_ma)
-- @access: KH=CRUD(self khi lt_dadat=FALSE) | KDL/SAN=READ(khi đã đặt)
-- @rules: (1) Cặp (dvkdl_ma, kgpvkdl_ma) phải tồn tại trong khunggio_dvkdl. (2) TIME(ctlt_dvkdl_thoidiemdukien) nằm trong khung giờ kgpvkdl_ma. (3) DATE(ctlt_dvkdl_thoidiemdukien) + kgpvkdl_ma dùng tra & trừ tồn vé ở dvkdl_tonngay. (4) ctlt_dvkdl_thanhtien = ctlt_dvkdl_soluong * ctlt_dvkdl_dongia. (5) Khi đơn chuyển sang DA_THANH_TOAN, tự động sinh ctlt_dvkdl_soluong dòng vé trong ve_dv_kdl để check-in từng vé lẻ (chỉ có check-in, không có check-out).
-- @forbid: Khi lichtrinh.lt_dadat = TRUE, KHÓA chỉ đọc 100% toàn bộ bản ghi để giữ nguyên lịch sử hóa đơn.
CREATE TABLE chitietlichtrinh_dvkdl (
    ctlt_dvkdl_soluong INTEGER NOT NULL,
    ctlt_dvkdl_dongia NUMERIC(14,2) NOT NULL, -- [SNAPSHOT][LOCKED_AFTER_ORDER] Giá tại thời điểm đặt từ gia_dvkdl
    ctlt_dvkdl_ghichu TEXT,
    ctlt_dvkdl_thanhtien NUMERIC(14,2) NOT NULL, -- [CALC][LOCKED_AFTER_ORDER] soluong * dongia
    ctlt_dvkdl_tongtienchieckhau NUMERIC(14,2) NOT NULL, -- [CALC][SNAPSHOT][LOCKED_AFTER_ORDER] Tiền chiết khấu tính theo phichieckhausan của ngành lá
    ctlt_dvkdl_thoidiemdukien TIMESTAMPTZ NOT NULL, -- [LOCKED_AFTER_ORDER] Ngày giờ đến dự kiến trong khung giờ kgpvkdl_ma
    dtv_ma VARCHAR(50) NOT NULL,
    dvkdl_ma VARCHAR(50) NOT NULL,
    lt_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_chitietlichtrinh_dvkdl PRIMARY KEY (dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien),
    CONSTRAINT ck_chitietlichtrinh_dvkdl_soluong CHECK (ctlt_dvkdl_soluong >= 0),
    CONSTRAINT ck_chitietlichtrinh_dvkdl_dongia CHECK (ctlt_dvkdl_dongia >= 0),
    CONSTRAINT ck_chitietlichtrinh_dvkdl_thanhtien CHECK (ctlt_dvkdl_thanhtien >= 0),
    CONSTRAINT ck_chitietlichtrinh_dvkdl_tongtienchieckhau CHECK (ctlt_dvkdl_tongtienchieckhau >= 0),
    CONSTRAINT fk_chitietlichtrinh_dvkdl_dtv_ma FOREIGN KEY (dtv_ma) REFERENCES doi_tuong_ve (dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chitietlichtrinh_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chitietlichtrinh_dvkdl_lt_ma FOREIGN KEY (lt_ma) REFERENCES lichtrinh (lt_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chitietlichtrinh_dvkdl_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: ve_dtq_kdl (VE_DTQ_KDL)
-- @desc: Từng chiếc vé điểm tham quan cụ thể được sinh tự động (số bản ghi = ctlt_dtq_soluong) khi hóa đơn chuyển sang DA_THANH_TOAN để check-in từng vé lẻ
-- @owner: KH (xuất trình mã vé/QR) & KDL (quét/bấm check-in vé thuộc KDL mình)
-- @access: KH=READ(đơn của mình) | KDL=READ/UPDATE_CHECKIN(vé thuộc kdl_ma của mình) | SAN=READ
-- @rules: (1) Chỉ sinh vé khi đơn chuyển sang DA_THANH_TOAN (giỏ nháp lt_dadat=FALSE và đơn CHO_THANH_TOAN có 0 vé). (2) NGOẠI LỆ HIỂN THỊ MÃ: ve_dtq_kdl_ma tự sinh UPPERCASE & cấm sửa, nhưng ĐƯỢC HIỂN THỊ công khai kèm mã QR trên UI KH/KDL làm Mã vé điện tử. (3) KDL chỉ được check-in (lẻ 1 vé hoặc tích chọn nhiều vé 1 lượt) khi hoadonkdltheokdl đang DA_THANH_TOAN và CURRENT_DATE = DATE(ctlt_dtq_thoidiemdukien); cho phép hoàn tác về NULL nếu bấm nhầm trước khi hoadonkdltheokdl chuyển sang HOAN_THANH.
-- @triggers: Ngay khi chiếc vé cuối cùng (100% vé ve_dv_kdl + ve_dtq_kdl) của 1 KDL trong đơn được check-in -> tự động ghi HOAN_THANH vào chitiettrangthai_hdkdl_theokdl của KDL đó (và nếu tất cả KDL con trong đơn đều HOAN_THANH -> tự động ghi HOAN_THANH vào chitiettrangthai_hdkdl của đơn tổng + gửi thongbao_kh).
CREATE TABLE ve_dtq_kdl (
    ve_dtq_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Mã vé điện tử (NGOẠI LỆ: được hiển thị + tạo QR trên UI, cấm sửa)
    ve_dtq_kdl_thoidiemcheckin TIMESTAMPTZ, -- NULL = chưa check-in; ghi NOW() khi KDL check-in vé
    ve_dtq_kdl_ghichucheckin TEXT, -- Ghi chú của KDL khi check-in (vd: khách đến lệch ca trong ngày)
    dtq_ma VARCHAR(50) NOT NULL,
    dtv_ma VARCHAR(50) NOT NULL,
    lt_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    ctlt_dtq_thoidiemdukien TIMESTAMPTZ NOT NULL,
    CONSTRAINT pk_ve_dtq_kdl PRIMARY KEY (ve_dtq_kdl_ma),
    CONSTRAINT fk_ve_dtq_kdl_chitietlichtrinh_dtq FOREIGN KEY (dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien) REFERENCES chitietlichtrinh_dtq (dtq_ma, dtv_ma, lt_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: ve_dv_kdl (VE_DV_KDL)
-- @desc: Từng chiếc vé dịch vụ KDL cụ thể được sinh tự động (số bản ghi = ctlt_dvkdl_soluong) khi hóa đơn chuyển sang DA_THANH_TOAN để check-in từng vé lẻ
-- @owner: KH (xuất trình mã vé/QR) & KDL (quét/bấm check-in vé thuộc KDL mình)
-- @access: KH=READ(đơn của mình) | KDL=READ/UPDATE_CHECKIN(vé thuộc kdl_ma của mình) | SAN=READ
-- @rules: (1) Chỉ sinh vé khi đơn chuyển sang DA_THANH_TOAN (giỏ nháp lt_dadat=FALSE và đơn CHO_THANH_TOAN có 0 vé). (2) NGOẠI LỆ HIỂN THỊ MÃ: ve_dv_kdl_ma tự sinh UPPERCASE & cấm sửa, nhưng ĐƯỢC HIỂN THỊ công khai kèm mã QR trên UI KH/KDL làm Mã vé điện tử. (3) KDL chỉ được check-in (lẻ 1 vé hoặc tích chọn nhiều vé 1 lượt) khi hoadonkdltheokdl đang DA_THANH_TOAN và CURRENT_DATE = DATE(ctlt_dvkdl_thoidiemdukien); cho phép hoàn tác về NULL nếu bấm nhầm trước khi hoadonkdltheokdl chuyển sang HOAN_THANH.
-- @triggers: Ngay khi chiếc vé cuối cùng (100% vé ve_dv_kdl + ve_dtq_kdl) của 1 KDL trong đơn được check-in -> tự động ghi HOAN_THANH vào chitiettrangthai_hdkdl_theokdl của KDL đó (và nếu tất cả KDL con trong đơn đều HOAN_THANH -> tự động ghi HOAN_THANH vào chitiettrangthai_hdkdl của đơn tổng + gửi thongbao_kh).
CREATE TABLE ve_dv_kdl (
    ve_dv_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Mã vé điện tử (NGOẠI LỆ: được hiển thị + tạo QR trên UI, cấm sửa)
    ve_dv_kdl_thoidiemcheckin TIMESTAMPTZ, -- NULL = chưa check-in; ghi NOW() khi KDL check-in vé
    ve_dv_kdl_ghichucheckin TEXT, -- Ghi chú của KDL khi check-in (vd: khách đến lệch ca trong ngày)
    dtv_ma VARCHAR(50) NOT NULL,
    dvkdl_ma VARCHAR(50) NOT NULL,
    lt_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    ctlt_dvkdl_thoidiemdukien TIMESTAMPTZ NOT NULL,
    CONSTRAINT pk_ve_dv_kdl PRIMARY KEY (ve_dv_kdl_ma),
    CONSTRAINT fk_ve_dv_kdl_chitietlichtrinh_dvkdl FOREIGN KEY (dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien) REFERENCES chitietlichtrinh_dvkdl (dtv_ma, dvkdl_ma, lt_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: phuphi_hdkdl (PhuPhi_HDKDL)
-- @desc: Phụ phí / phí hủy đơn phát sinh riêng cho từng KDL trong hóa đơn tổng (gắn FK ghép hoadonkdltheokdl)
-- @owner: KDL / SAN / SYSTEM
-- @access: KH=READ(self) | KDL=READ(self) | SAN=CREATE/READ
CREATE TABLE phuphi_hdkdl (
    pphdkdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    pphdkdl_ten VARCHAR(100) NOT NULL,
    pphdkdl_mota TEXT,
    pphdkdl_sotien NUMERIC(14,2) NOT NULL,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_phuphi_hdkdl PRIMARY KEY (pphdkdl_ma),
    CONSTRAINT ck_phuphi_hdkdl_pphdkdl_sotien CHECK (pphdkdl_sotien >= 0),
    CONSTRAINT fk_phuphi_hdkdl_hoadonkdltheokdl FOREIGN KEY (hd_kdl_ma, kdl_ma) REFERENCES hoadonkdltheokdl (hd_kdl_ma, kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: yeucauxulysuco_dtq (YeuCauXuLySuCo_DTQ)
-- @desc: Yêu cầu xử lý sự cố / khiếu nại của khách hàng gắn theo từng KDL (FK ghép hoadonkdltheokdl)
-- @owner: KH (người lập yêu cầu) & SAN/KDL (xử lý)
-- @access: KH=CREATE/READ(self) | KDL=READ(kdl_ma của mình) | SAN=READ/UPDATE_XULY
-- @triggers: Khi tạo -> gửi thongbao_san (và thongbao_kdl). Khi xử lý xong -> gửi thongbao_kh kết quả xử lý sự cố.
CREATE TABLE yeucauxulysuco_dtq (
    ycxlsc_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    ycxlsc_kdl_ten VARCHAR(100) NOT NULL,
    ycxlsc_kdl_mota TEXT,
    ycxlsc_kdl_thoidiemlap TIMESTAMPTZ NOT NULL,
    ycxlsc_kdl_trangthaixuly BOOLEAN NOT NULL, -- [DEFAULT=FALSE] FALSE=chưa xử lý, TRUE=đã xử lý
    ycxlsc_kdl_thoidiemxuly TIMESTAMPTZ,
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_yeucauxulysuco_dtq PRIMARY KEY (ycxlsc_kdl_ma),
    CONSTRAINT fk_yeucauxulysuco_dtq_hoadonkdltheokdl FOREIGN KEY (hd_kdl_ma, kdl_ma) REFERENCES hoadonkdltheokdl (hd_kdl_ma, kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: hoantien_kdl (HoanTien_KDL)
-- @desc: Phiếu hoàn tiền cho Khách hàng dùng chung cho cả 2 trường hợp: (1) hoàn tiền xử lý sự cố (ycxlsc_kdl_ma IS NOT NULL) và (2) hoàn tiền thừa khi hủy đơn đã thanh toán (ycxlsc_kdl_ma IS NULL) — KHÔNG dùng SePay, vận hành bằng lưu minh chứng chuyển tiền + Khách hàng bấm xác nhận đã nhận tiền
-- @owner: SYSTEM / SAN (lập phiếu khi hủy đơn có tiền thừa hoặc khi duyệt sự cố) & KDL / SAN (quét VietQR tài khoản thongtinnhantien_kh và lưu ảnh minh chứng) & KH (xác nhận đã nhận tiền hoặc khiếu nại)
-- @access: KH=READ/UPDATE_XACNHAN_KHIEUNAI(self) | KDL=READ/UPDATE_MINHCHUNG(self) | SAN=CREATE/READ/UPDATE_MINHCHUNG_PHANXU
-- @lifecycle: 'CHO_CHUYEN_TIEN' -> 'CHO_KHACH_XAC_NHAN' (khi KDL hoặc Sàn tải lên ảnh minh chứng ht_kdl_hinhanh -> gửi thongbao_kh) -> 'DA_HOAN_TIEN' (khi Khách bấm nút "Xác nhận đã nhận tiền", hoặc tự động chốt sau 72 giờ kể từ ht_kdl_thoidiemchuyen nếu Khách không khiếu nại, hoặc Admin Sàn phân xử hoàn tất) | 'KHIEU_NAI_CHUA_NHAN' (khi Khách bấm "Khiếu nại chưa nhận được tiền" kèm ht_kdl_lydokhieunai -> gửi thongbao_san để Admin Sàn kiểm tra minh chứng & phân xử).
CREATE TABLE hoantien_kdl (
    ht_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa (hoàn tiền cho Khách không dùng SePay)
    ht_kdl_ten VARCHAR(100),
    ht_kdl_mota TEXT,
    ht_kdl_sotienhoan NUMERIC(14,2) NOT NULL, -- Số tiền phải hoàn trả cho Khách hàng (> 0)
    ht_kdl_nguoichuyen VARCHAR(10), -- 'KDL' (mặc định KDL giữ tiền đơn trực tiếp chuyển hoàn) hoặc 'SAN' (khi Admin Sàn can thiệp chuyển hoàn)
    ht_kdl_hinhanh TEXT, -- [URL] Ảnh chụp màn hình / biên lai minh chứng đã chuyển tiền cho Khách hàng (bắt buộc khi lưu minh chứng)
    ht_kdl_ghichuchuyen TEXT, -- Ghi chú / mã giao dịch ngân hàng do người chuyển nhập khi lưu minh chứng
    ht_kdl_thoidiemlap TIMESTAMPTZ NOT NULL,
    ht_kdl_thoidiemchuyen TIMESTAMPTZ, -- Thời điểm KDL/Sàn lưu minh chứng đã chuyển tiền (mốc đếm 72 giờ tự động hoàn tất)
    ht_kdl_thoidiemhoantien TIMESTAMPTZ, -- Thời điểm hoàn tất phiếu hoàn (Khách bấm xác nhận / tự động sau 72h / Sàn chốt phân xử)
    ht_kdl_trangthai VARCHAR(30) DEFAULT 'CHO_CHUYEN_TIEN' NOT NULL, -- 'CHO_CHUYEN_TIEN' | 'CHO_KHACH_XAC_NHAN' | 'KHIEU_NAI_CHUA_NHAN' | 'DA_HOAN_TIEN'
    ht_kdl_trangthaihoantien BOOLEAN DEFAULT FALSE NOT NULL, -- [DEFAULT=FALSE] Đồng bộ 1-1: TRUE khi và chỉ khi ht_kdl_trangthai = 'DA_HOAN_TIEN'
    ht_kdl_lydokhieunai TEXT, -- Lý do Khách nhập khi khiếu nại chưa nhận được tiền / ghi chú kết luận phân xử của Sàn
    hd_kdl_ma VARCHAR(50) NOT NULL,
    kdl_ma VARCHAR(50) NOT NULL,
    kh_ma VARCHAR(50) NOT NULL,
    nhg_ma VARCHAR(50) NOT NULL,
    ttnt_kh_sotaikhoan VARCHAR(50) NOT NULL,
    ycxlsc_kdl_ma VARCHAR(50), -- NULL = hoàn tiền thừa khi hủy đơn DA_THANH_TOAN; NOT NULL = hoàn tiền từ yêu cầu xử lý sự cố
    CONSTRAINT pk_hoantien_kdl PRIMARY KEY (ht_kdl_ma),
    CONSTRAINT ck_hoantien_kdl_ht_kdl_sotienhoan CHECK (ht_kdl_sotienhoan > 0),
    CONSTRAINT ck_hoantien_kdl_nguoichuyen CHECK (ht_kdl_nguoichuyen IS NULL OR ht_kdl_nguoichuyen IN ('KDL', 'SAN')),
    CONSTRAINT ck_hoantien_kdl_trangthai CHECK (ht_kdl_trangthai IN ('CHO_CHUYEN_TIEN', 'CHO_KHACH_XAC_NHAN', 'KHIEU_NAI_CHUA_NHAN', 'DA_HOAN_TIEN')),
    CONSTRAINT ck_hoantien_kdl_dongbo_hoantien CHECK ((ht_kdl_trangthai = 'DA_HOAN_TIEN' AND ht_kdl_trangthaihoantien = TRUE) OR (ht_kdl_trangthai <> 'DA_HOAN_TIEN' AND ht_kdl_trangthaihoantien = FALSE)),
    CONSTRAINT fk_hoantien_kdl_hoadonkdltheokdl FOREIGN KEY (hd_kdl_ma, kdl_ma) REFERENCES hoadonkdltheokdl (hd_kdl_ma, kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoantien_kdl_ttnt_kh FOREIGN KEY (kh_ma, nhg_ma, ttnt_kh_sotaikhoan) REFERENCES thongtinnhantien_kh (kh_ma, nhg_ma, ttnt_kh_sotaikhoan) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hoantien_kdl_ycxlsc_kdl_ma FOREIGN KEY (ycxlsc_kdl_ma) REFERENCES yeucauxulysuco_dtq (ycxlsc_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: giaodich_sepay (GiaoDich_SePay)
-- @desc: Nhật ký biến động giao dịch tiền vào nhận từ SePay Webhook trên các tài khoản của KDL (thongtinnhantien_kdl) và Sàn (thongtinnhantien_stmdtdl) để đối soát tự động 100% (Khách trả đơn cho KDL, KDL tất toán phí sàn cho Sàn, Sàn chuyển trả tiền giảm giá cho KDL) và chống xử lý trùng (Idempotency)
-- @owner: SYSTEM (SePay Webhook qua /api/public/webhooks/sepay/:webhookToken) & SAN (giám sát đối soát tự động)
-- @access: SAN=READ | KDL=READ(giao dịch thuộc STK của KDL mình) | SYSTEM=CREATE
-- @rules: (1) Xác thực từng tài khoản bằng cặp (:webhookToken, Authorization: Apikey <*_webhook_secret>) trên thongtinnhantien_kdl hoặc thongtinnhantien_stmdtdl. (2) gdsp_sepay_id UNIQUE chặn tuyệt đối xử lý trùng khi SePay retry webhook. (3) Hệ thống bóc tách gdsp_madoisoat từ code/content của giao dịch tiền vào ('IN') để tự động kích hoạt trạng thái trên hoadonkdltheokdl (DHKDL*), phieutattoanphisan (PTTPS*) hoặc phieutrogiagiamgiasan (PTTG*); riêng chuyển tiền hoàn cho Khách hàng dùng cơ chế lưu minh chứng trên hoantien_kdl (không qua SePay).
CREATE TABLE giaodich_sepay (
    gdsp_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    gdsp_sepay_id VARCHAR(50) NOT NULL UNIQUE, -- ID giao dịch duy nhất từ SePay payload (chặn xử lý trùng Idempotency)
    gdsp_nganhang VARCHAR(100) NOT NULL, -- Tên/mã ngân hàng từ SePay (gateway)
    gdsp_sotaikhoan VARCHAR(50) NOT NULL, -- Số tài khoản phát sinh giao dịch (accountNumber)
    gdsp_loaigiaodich VARCHAR(10) NOT NULL, -- 'IN' (tiền vào đối soát tự động) hoặc 'OUT' (nếu SePay gửi biến động ra, chỉ ghi log không đối soát)
    gdsp_sotien NUMERIC(14,2) NOT NULL, -- Số tiền giao dịch thực tế (transferAmount)
    gdsp_noidung TEXT, -- Nội dung chuyển khoản gốc (content)
    gdsp_madoisoat VARCHAR(50), -- Mã đối soát tiền vào bóc tách được (DHKDL* / PTTPS* / PTTG*)
    gdsp_mathamchieu VARCHAR(100), -- Mã tham chiếu ngân hàng (referenceCode)
    gdsp_thoidiemgiaodich TIMESTAMPTZ NOT NULL, -- Thời điểm giao dịch ngân hàng (transactionDate)
    gdsp_thoidiemnhan TIMESTAMPTZ DEFAULT NOW() NOT NULL, -- Thời điểm hệ thống nhận webhook
    gdsp_dakhop BOOLEAN DEFAULT FALSE NOT NULL, -- TRUE = đã khớp & kích hoạt đối soát tự động thành công
    gdsp_ketqua TEXT, -- Ghi chú kết quả khớp tự động
    CONSTRAINT pk_giaodich_sepay PRIMARY KEY (gdsp_ma),
    CONSTRAINT ck_giaodich_sepay_loaigiaodich CHECK (gdsp_loaigiaodich IN ('IN', 'OUT')),
    CONSTRAINT ck_giaodich_sepay_sotien CHECK (gdsp_sotien > 0)
);

-- @table: minhchungsuco_ha_kdl (MinhChungSuCo_HA_KDL)
-- @desc: Hình ảnh minh chứng đính kèm cho yêu cầu xử lý sự cố (yeucauxulysuco_dtq)
-- @owner: KH
-- @access: KH=CREATE/READ(self) | KDL=READ(đơn liên quan) | SAN=READ
CREATE TABLE minhchungsuco_ha_kdl (
    mcsc_kdl_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    mcsc_kdl_ten VARCHAR(100) NOT NULL,
    mcsc_kdl_hinhanh TEXT NOT NULL, -- [URL] Ảnh minh chứng sự cố
    mcsc_kdl_mota TEXT,
    mcsc_kdl_thoidiem TIMESTAMPTZ NOT NULL,
    ycxlsc_kdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_minhchungsuco_ha_kdl PRIMARY KEY (mcsc_kdl_ma),
    CONSTRAINT fk_minhchungsuco_ha_kdl_ycxlsc_kdl_ma FOREIGN KEY (ycxlsc_kdl_ma) REFERENCES yeucauxulysuco_dtq (ycxlsc_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- =============================================================================
-- CỤM THÔNG BÁO KHÁCH HÀNG (đồng bộ theo cụm thông báo KDL)
-- =============================================================================

-- @table: thongbao_kh (ThongBao_KH)
-- @desc: Hộp thư thông báo gửi tới Khách hàng (đồng bộ theo cụm thông báo KDL)
-- @owner: KH (người nhận theo kh_ma)
-- @access: KH=READ/UPDATE_DAXEM(self) | KDL/SAN=CREATE
-- @triggers: (1) Tự động về đơn hàng, thanh toán, hoàn tiền, kết quả xử lý sự cố; (2) Từ KDL mà KH đang theo dõi (dịch vụ mới, điểm tham quan mới, mã giảm giá mới, hoặc KDL lọc nhóm khách theo dõi để gửi); (3) Thông báo / mã giảm giá từ sàn.
CREATE TABLE thongbao_kh (
    tbkh_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkh_ten VARCHAR(100) NOT NULL,
    tbkh_thoidiem TIMESTAMPTZ NOT NULL,
    tbkh_noidung TEXT NOT NULL,
    tbkh_daxem BOOLEAN NOT NULL, -- [DEFAULT=FALSE] TRUE khi người nhận đã xem
    tbkh_thoidiemxem TIMESTAMPTZ, -- NULL nếu chưa xem
    kh_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kh PRIMARY KEY (tbkh_ma),
    CONSTRAINT fk_thongbao_kh_kh_ma FOREIGN KEY (kh_ma) REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: thongbao_kh_file (ThongBao_KH_file)
-- @desc: File đính kèm của thông báo gửi Khách hàng
-- @owner: KH (theo thongbao_kh.kh_ma)
-- @access: KH=READ(self) | KDL/SAN=CREATE
CREATE TABLE thongbao_kh_file (
    tbkhf_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkhf_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbkh_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kh_file PRIMARY KEY (tbkhf_ma),
    CONSTRAINT fk_thongbao_kh_file_tbkh_ma FOREIGN KEY (tbkh_ma) REFERENCES thongbao_kh (tbkh_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thongbao_kh_hinh_anh (ThongBao_KH_Hinh_Anh)
-- @desc: Hình ảnh đính kèm của thông báo gửi Khách hàng
-- @owner: KH (theo thongbao_kh.kh_ma)
-- @access: KH=READ(self) | KDL/SAN=CREATE
CREATE TABLE thongbao_kh_hinh_anh (
    tbkhh_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbkhh_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbkhh_mota TEXT,
    tbkhh_thutu INTEGER NOT NULL,
    tbkh_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_kh_hinh_anh PRIMARY KEY (tbkhh_ma),
    CONSTRAINT ck_thongbao_kh_hinh_anh_tbkhh_thutu CHECK (tbkhh_thutu >= 0),
    CONSTRAINT fk_thongbao_kh_hinh_anh_tbkh_ma FOREIGN KEY (tbkh_ma) REFERENCES thongbao_kh (tbkh_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- =============================================================================
-- CỤM THÔNG BÁO SÀN (đồng bộ theo cụm thông báo KDL)
-- =============================================================================

-- @table: thongbao_san (ThongBao_San)
-- @desc: Hộp thư thông báo gửi tới Sàn / Admin sàn (đồng bộ theo cụm thông báo KDL)
-- @owner: SAN (người nhận theo stmdtdl_ma)
-- @access: SAN=READ/UPDATE_DAXEM(self) | SYSTEM/KDL/KH=CREATE(tự động qua sự kiện)
-- @triggers: (1) Tự động khi KDL gửi yêu cầu duyệt dịch vụ hoặc điểm tham quan mới; (2) Tự động khi khách hàng gửi yêu cầu xử lý sự cố, khiếu nại, hoàn tiền; (3) Cảnh báo hệ thống khi phát sinh vi phạm quy định hoặc đánh giá thấp bất thường cần admin xử lý.
CREATE TABLE thongbao_san (
    tbs_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbs_ten VARCHAR(100) NOT NULL,
    tbs_thoidiem TIMESTAMPTZ NOT NULL,
    tbs_noidung TEXT NOT NULL,
    tbs_daxem BOOLEAN NOT NULL, -- [DEFAULT=FALSE] TRUE khi người nhận đã xem
    tbs_thoidiemxem TIMESTAMPTZ, -- NULL nếu chưa xem
    stmdtdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_san PRIMARY KEY (tbs_ma),
    CONSTRAINT fk_thongbao_san_stmdtdl_ma FOREIGN KEY (stmdtdl_ma) REFERENCES santhuongmaidientudulich (stmdtdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- @table: thongbao_san_file (ThongBao_San_file)
-- @desc: File đính kèm của thông báo gửi Sàn
-- @owner: SAN
-- @access: SAN=READ(self) | SYSTEM/KDL/KH=CREATE
CREATE TABLE thongbao_san_file (
    tbsf_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbsf_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbs_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_san_file PRIMARY KEY (tbsf_ma),
    CONSTRAINT fk_thongbao_san_file_tbs_ma FOREIGN KEY (tbs_ma) REFERENCES thongbao_san (tbs_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- @table: thongbao_san_hinh_anh (ThongBao_San_Hinh_Anh)
-- @desc: Hình ảnh đính kèm của thông báo gửi Sàn
-- @owner: SAN
-- @access: SAN=READ(self) | SYSTEM/KDL/KH=CREATE
CREATE TABLE thongbao_san_hinh_anh (
    tbsh_ma VARCHAR(50) NOT NULL, -- [AUTO] Ẩn trên UI, không cho sửa
    tbsh_link TEXT NOT NULL, -- [URL] Đường dẫn lưu trữ
    tbsh_mota TEXT,
    tbsh_thutu INTEGER NOT NULL,
    tbs_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_thongbao_san_hinh_anh PRIMARY KEY (tbsh_ma),
    CONSTRAINT ck_thongbao_san_hinh_anh_tbsh_thutu CHECK (tbsh_thutu >= 0),
    CONSTRAINT fk_thongbao_san_hinh_anh_tbs_ma FOREIGN KEY (tbs_ma) REFERENCES thongbao_san (tbs_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

-- =============================================================================
-- INDEX CHO CÁC CỘT KHÓA NGOẠI (bỏ qua cột đã đứng đầu PK hoặc có UNIQUE)
-- =============================================================================
CREATE INDEX idx_nganhdichvu_ndv_ma_cha ON nganhdichvu (ndv_ma_cha);
CREATE INDEX idx_magiamgiasan_stmdtdl_ma ON magiamgiasan (stmdtdl_ma);
CREATE INDEX idx_phichieckhausan_stmdtdl_ma ON phichieckhausan (stmdtdl_ma);
CREATE INDEX idx_thongtinnhantien_stmdtdl_stmdtdl_ma ON thongtinnhantien_stmdtdl (stmdtdl_ma);
CREATE INDEX idx_xa_th_ma ON xa (th_ma);
CREATE INDEX idx_kho_mggs_kh_mgg_san_ma ON kho_mggs_kh (mgg_san_ma);
CREATE INDEX idx_dia_chi_xa_ma ON dia_chi (xa_ma);
CREATE INDEX idx_danhmucdiemthamquan_kdl_ma ON danhmucdiemthamquan (kdl_ma);
CREATE INDEX idx_danhmucdv_kdl_kdl_ma ON danhmucdv_kdl (kdl_ma);
CREATE INDEX idx_hinhanhgioithieukdl_kdl_ma ON hinhanhgioithieukdl (kdl_ma);
CREATE INDEX idx_khudichvu_kdl_ma ON khudichvu (kdl_ma);
CREATE INDEX idx_magiamgiakhudulich_kdl_ma ON magiamgiakhudulich (kdl_ma);
CREATE INDEX idx_phuphihuydonkdl_kdl_ma ON phuphihuydonkdl (kdl_ma);
CREATE INDEX idx_kh_theodoi_kdl_kh_ma ON kh_theodoi_kdl (kh_ma);
CREATE INDEX idx_thongbao_kdl_kdl_ma ON thongbao_kdl (kdl_ma);
CREATE INDEX idx_thongtinnhantien_kdl_nhg_ma ON thongtinnhantien_kdl (nhg_ma);
CREATE INDEX idx_videogioithieukdl_kdl_ma ON videogioithieukdl (kdl_ma);
CREATE INDEX idx_dichvu_kdl_dmdvkdl_ma ON dichvu_kdl (dmdvkdl_ma);
CREATE INDEX idx_dichvu_kdl_ldvkql_ma ON dichvu_kdl (ldvkql_ma);
CREATE INDEX idx_dichvu_kdl_ndv_ma ON dichvu_kdl (ndv_ma);
CREATE INDEX idx_diem_tham_quan_dmdtq_ma ON diem_tham_quan (dmdtq_ma);
CREATE INDEX idx_diem_tham_quan_kdv_ma ON diem_tham_quan (kdv_ma);
CREATE INDEX idx_diem_tham_quan_ldtq_ma ON diem_tham_quan (ldtq_ma);
CREATE INDEX idx_diem_tham_quan_ndv_ma ON diem_tham_quan (ndv_ma);
CREATE INDEX idx_lichtrinh_kh_ma ON lichtrinh (kh_ma);
CREATE INDEX idx_hoadonkhudulich_kh_ma ON hoadonkhudulich (kh_ma);
CREATE INDEX idx_hoadonkhudulich_mgg_san_ma ON hoadonkhudulich (mgg_san_ma);
CREATE INDEX idx_hoadonkhudulich_pttt_ma ON hoadonkhudulich (pttt_ma);
CREATE INDEX idx_hoadonkdltheokdl_kdl_ma ON hoadonkdltheokdl (kdl_ma);
CREATE INDEX idx_hoadonkdltheokdl_mgg_kdl_ma ON hoadonkdltheokdl (mgg_kdl_ma);
CREATE INDEX idx_kho_mggkdl_kh_mgg_kdl_ma ON kho_mggkdl_kh (mgg_kdl_ma);
CREATE INDEX idx_thongbao_kdl_file_tbkdl_ma ON thongbao_kdl_file (tbkdl_ma);
CREATE INDEX idx_thongbao_kdl_hinh_anh_tbkdl_ma ON thongbao_kdl_hinh_anh (tbkdl_ma);
CREATE INDEX idx_chitiet_tt_duyet_dvkdl_ttduyet_ma ON chitiet_tt_duyet_dvkdl (ttduyet_ma);
CREATE INDEX idx_dvkdl_tonngay_dvkdl_ma ON dvkdl_tonngay (dvkdl_ma);
CREATE INDEX idx_gia_dvkdl_dvkdl_ma ON gia_dvkdl (dvkdl_ma);
CREATE INDEX idx_hinhanhdvkdl_dvkdl_ma ON hinhanhdvkdl (dvkdl_ma);
CREATE INDEX idx_kdv_dichvu_kdv_ma ON kdv_dichvu (kdv_ma);
CREATE INDEX idx_thich_dvkdl_kh_ma ON thich_dvkdl (kh_ma);
CREATE INDEX idx_videodvkdl_dvkdl_ma ON videodvkdl (dvkdl_ma);
CREATE INDEX idx_chitiet_ttd_dtq_ttduyet_ma ON chitiet_ttd_dtq (ttduyet_ma);
CREATE INDEX idx_dtq_tonngay_dtv_ma ON dtq_tonngay (dtv_ma);
CREATE INDEX idx_giathamquan_dtv_ma ON giathamquan (dtv_ma);
CREATE INDEX idx_hinhanhdtq_dtq_ma ON hinhanhdtq (dtq_ma);
CREATE INDEX idx_thich_dtq_kh_ma ON thich_dtq (kh_ma);
CREATE INDEX idx_videodtq_dtq_ma ON videodtq (dtq_ma);
CREATE INDEX idx_chitietlichtrinh_dtq_dtv_ma ON chitietlichtrinh_dtq (dtv_ma);
CREATE INDEX idx_chitietlichtrinh_dtq_lt_ma ON chitietlichtrinh_dtq (lt_ma);
CREATE INDEX idx_chitiettrangthai_hdkdl_ttd_ma ON chitiettrangthai_hdkdl (ttd_ma);
CREATE INDEX idx_chitiettrangthai_hdkdl_theokdl_ttd_ma ON chitiettrangthai_hdkdl_theokdl (ttd_ma);
CREATE INDEX idx_danhgiadiemthamquan_hd_kdl_ma ON danhgiadiemthamquan (hd_kdl_ma);
CREATE INDEX idx_danhgiakdl_hd_kdl_ma ON danhgiakdl (hd_kdl_ma);
CREATE INDEX idx_chitietlichtrinh_dvkdl_dvkdl_ma ON chitietlichtrinh_dvkdl (dvkdl_ma);
CREATE INDEX idx_chitietlichtrinh_dvkdl_lt_ma ON chitietlichtrinh_dvkdl (lt_ma);
CREATE INDEX idx_phuphi_hdkdl_hd_kdl_kdl_ma ON phuphi_hdkdl (hd_kdl_ma, kdl_ma);
CREATE INDEX idx_yeucauxulysuco_dtq_hd_kdl_kdl_ma ON yeucauxulysuco_dtq (hd_kdl_ma, kdl_ma);
CREATE INDEX idx_hoantien_kdl_ycxlsc_kdl_ma ON hoantien_kdl (ycxlsc_kdl_ma);
CREATE INDEX idx_minhchungsuco_ha_kdl_ycxlsc_kdl_ma ON minhchungsuco_ha_kdl (ycxlsc_kdl_ma);
CREATE INDEX idx_thongbao_kh_kh_ma ON thongbao_kh (kh_ma);
CREATE INDEX idx_thongbao_kh_file_tbkh_ma ON thongbao_kh_file (tbkh_ma);
CREATE INDEX idx_thongbao_kh_hinh_anh_tbkh_ma ON thongbao_kh_hinh_anh (tbkh_ma);
CREATE INDEX idx_thongbao_san_stmdtdl_ma ON thongbao_san (stmdtdl_ma);
CREATE INDEX idx_thongbao_san_file_tbs_ma ON thongbao_san_file (tbs_ma);
CREATE INDEX idx_thongbao_san_hinh_anh_tbs_ma ON thongbao_san_hinh_anh (tbs_ma);
CREATE INDEX idx_khunggiophucvu_kdl_ma ON khunggiophucvu (kdl_ma);
CREATE INDEX idx_khunggio_dvkdl_kgpvkdl_ma ON khunggio_dvkdl (kgpvkdl_ma);
CREATE INDEX idx_khunggio_dtq_kgpvkdl_ma ON khunggio_dtq (kgpvkdl_ma);
CREATE INDEX idx_dvkdl_tonngay_kgpvkdl_ma ON dvkdl_tonngay (kgpvkdl_ma);
CREATE INDEX idx_gia_dvkdl_kgpvkdl_ma ON gia_dvkdl (kgpvkdl_ma);
CREATE INDEX idx_dtq_tonngay_kgpvkdl_ma ON dtq_tonngay (kgpvkdl_ma);
CREATE INDEX idx_giathamquan_kgpvkdl_ma ON giathamquan (kgpvkdl_ma);
CREATE INDEX idx_chitietlichtrinh_dtq_kgpvkdl_ma ON chitietlichtrinh_dtq (kgpvkdl_ma);
CREATE INDEX idx_chitietlichtrinh_dvkdl_kgpvkdl_ma ON chitietlichtrinh_dvkdl (kgpvkdl_ma);
CREATE INDEX idx_ve_dtq_kdl_ctlt_dtq ON ve_dtq_kdl (lt_ma, dtq_ma, dtv_ma, kgpvkdl_ma, ctlt_dtq_thoidiemdukien);
CREATE INDEX idx_ve_dv_kdl_ctlt_dvkdl ON ve_dv_kdl (lt_ma, dtv_ma, dvkdl_ma, kgpvkdl_ma, ctlt_dvkdl_thoidiemdukien);
CREATE INDEX idx_phieutattoanphisan_kdl_ma ON phieutattoanphisan (kdl_ma);
CREATE INDEX idx_phieutattoanphisan_ttnt_stmdtdl ON phieutattoanphisan (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan);
CREATE INDEX idx_phieutrogiagiamgiasan_stmdtdl_ma ON phieutrogiagiamgiasan (stmdtdl_ma);
CREATE INDEX idx_phieutrogiagiamgiasan_ttnt_kdl ON phieutrogiagiamgiasan (kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan);
CREATE INDEX idx_hoadonkdltheokdl_pttps_ma ON hoadonkdltheokdl (pttps_ma);
CREATE INDEX idx_hoadonkdltheokdl_pttg_ma ON hoadonkdltheokdl (pttg_ma);
CREATE INDEX idx_giaodich_sepay_madoisoat ON giaodich_sepay (gdsp_madoisoat);
CREATE INDEX idx_thongtinnhantien_kh_nhg_ma ON thongtinnhantien_kh (nhg_ma);
CREATE INDEX idx_hoantien_kdl_hd_kdl_kdl_ma ON hoantien_kdl (hd_kdl_ma, kdl_ma);
CREATE INDEX idx_hoantien_kdl_ttnt_kh ON hoantien_kdl (kh_ma, nhg_ma, ttnt_kh_sotaikhoan);

COMMIT;
