-- ============================================================================
-- reset_business_data.sql — Xóa dữ liệu nghiệp vụ + TOÀN BỘ tài khoản KDL/KH
--                              (chỉ DML, KHÔNG phải DDL)
--
--   · Thông báo (3 hộp thư) (9 bảng): thongbao_kh, thongbao_kh_file, thongbao_kh_hinh_anh, thongbao_kdl, thongbao_kdl_file, thongbao_kdl_hinh_anh, thongbao_san, thongbao_san_file, thongbao_san_hinh_anh
--   · Hóa đơn, chi tiết trạng thái, vé (7 bảng): hoadonkhudulich, hoadonkdltheokdl, chitiettrangthai_hdkdl, chitiettrangthai_hdkdl_theokdl, ve_dv_kdl, ve_dtq_kdl, phuphi_hdkdl
--   · Lịch trình (3 bảng): lichtrinh, chitietlichtrinh_dvkdl, chitietlichtrinh_dtq
--   · Sự cố & hoàn tiền (3 bảng): yeucauxulysuco_dtq, minhchungsuco_ha_kdl, hoantien_kdl
--   · Quyết toán & nhật ký SePay (3 bảng): phieutattoanphisan, phieutrogiagiamgiasan, giaodich_sepay
--   · Đánh giá & yêu thích (5 bảng): danhgiaphucvukdl, danhgiakdl, danhgiadiemthamquan, thich_dvkdl, thich_dtq
--   · Sản phẩm điểm tham quan (7 bảng): diem_tham_quan, hinhanhdtq, videodtq, khunggio_dtq, giathamquan, dtq_tonngay, chitiet_ttd_dtq
--   · Sản phẩm dịch vụ (8 bảng): dichvu_kdl, kdv_dichvu, hinhanhdvkdl, videodvkdl, khunggio_dvkdl, gia_dvkdl, dvkdl_tonngay, chitiet_tt_duyet_dvkdl
--   · Cấu trúc KDL (5 bảng): khudichvu, danhmucdv_kdl, danhmucdiemthamquan, khunggiophucvu, phuphihuydonkdl
--   · Tài khoản KDL & Khách hàng (11 bảng): khudulich, khachhang, thongtinnhantien_kdl, thongtinnhantien_kh, hinhanhgioithieukdl, videogioithieukdl, dia_chi, kh_theodoi_kdl, kho_mggs_kh, kho_mggkdl_kh, magiamgiakhudulich
--
-- GIỮ NGUYÊN: 5 bảng tĩnh (tinh, xa, trangthaiduyet, trangthaidon,
--   phuongthucthanhtoan) · danh mục nền tảng (nganhang, doi_tuong_ve,
--   loaidichvukdl, loaidiemthamquan, nganhdichvu, phichieckhausan)
--   · tài khoản Admin Sàn + tài khoản nhận tiền/webhook secret của Sàn
--   · mã giảm giá toàn sàn (magiamgiasan).
--
-- Nguyên tắc: xóa theo thứ tự con -> cha để không vi phạm khóa ngoại
--   (63 khóa ngoại chặn xóa cha khi còn con). Chỉ dùng DELETE, không dùng
--   lệnh xóa cả bảng, không xóa lan sang bảng khác. Toàn bộ trong MỘT transaction.
--
-- Hệ quả bắt buộc: sau khi chạy KHÔNG còn tài khoản KDL/KH nào. Phải đăng ký
--   KDL mới (hoặc npm run db:seed:demo) rồi tạo khu dịch vụ -> danh mục ->
--   khung giờ -> chính sách phí hủy -> sản phẩm (ảnh, ca, giá, tồn) -> gửi duyệt.
--
-- Cách chạy khuyến nghị:
--   npm run db:reset:data                                  -> dry-run, chỉ in kế hoạch
--   npm run db:reset:data -- --backup --purge-media --yes    -> xóa thật
-- ============================================================================

BEGIN;

-- Thứ tự bên dưới là thứ tự phụ thuộc khóa ngoại (con trước, cha sau).
-- Mỗi dòng ghi kèm nhóm nghiệp vụ để dễ đối chiếu.
DELETE FROM hoantien_kdl;                     -- Sự cố & hoàn tiền
DELETE FROM thongtinnhantien_kh;              -- Tài khoản KDL & Khách hàng
DELETE FROM kho_mggs_kh;                      -- Tài khoản KDL & Khách hàng
DELETE FROM kho_mggkdl_kh;                    -- Tài khoản KDL & Khách hàng
DELETE FROM kh_theodoi_kdl;                   -- Tài khoản KDL & Khách hàng
DELETE FROM chitiettrangthai_hdkdl_theokdl;   -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM danhgiaphucvukdl;                 -- Đánh giá & yêu thích
DELETE FROM phuphi_hdkdl;                     -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM minhchungsuco_ha_kdl;             -- Sự cố & hoàn tiền
DELETE FROM yeucauxulysuco_dtq;               -- Sự cố & hoàn tiền
DELETE FROM hoadonkdltheokdl;                 -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM chitiettrangthai_hdkdl;           -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM danhgiadiemthamquan;              -- Đánh giá & yêu thích
DELETE FROM danhgiakdl;                       -- Đánh giá & yêu thích
DELETE FROM hoadonkhudulich;                  -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM ve_dtq_kdl;                       -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM chitietlichtrinh_dtq;             -- Lịch trình
DELETE FROM ve_dv_kdl;                        -- Hóa đơn, chi tiết trạng thái, vé
DELETE FROM chitietlichtrinh_dvkdl;           -- Lịch trình
DELETE FROM lichtrinh;                        -- Lịch trình
DELETE FROM thich_dvkdl;                      -- Đánh giá & yêu thích
DELETE FROM thich_dtq;                        -- Đánh giá & yêu thích
DELETE FROM thongbao_kh_file;                 -- Thông báo (3 hộp thư)
DELETE FROM thongbao_kh_hinh_anh;             -- Thông báo (3 hộp thư)
DELETE FROM thongbao_kh;                      -- Thông báo (3 hộp thư)
DELETE FROM khachhang;                        -- Tài khoản KDL & Khách hàng
DELETE FROM khunggio_dtq;                     -- Sản phẩm điểm tham quan
DELETE FROM chitiet_ttd_dtq;                  -- Sản phẩm điểm tham quan
DELETE FROM dtq_tonngay;                      -- Sản phẩm điểm tham quan
DELETE FROM giathamquan;                      -- Sản phẩm điểm tham quan
DELETE FROM hinhanhdtq;                       -- Sản phẩm điểm tham quan
DELETE FROM videodtq;                         -- Sản phẩm điểm tham quan
DELETE FROM diem_tham_quan;                   -- Sản phẩm điểm tham quan
DELETE FROM danhmucdiemthamquan;              -- Cấu trúc KDL
DELETE FROM khunggio_dvkdl;                   -- Sản phẩm dịch vụ
DELETE FROM chitiet_tt_duyet_dvkdl;           -- Sản phẩm dịch vụ
DELETE FROM dvkdl_tonngay;                    -- Sản phẩm dịch vụ
DELETE FROM gia_dvkdl;                        -- Sản phẩm dịch vụ
DELETE FROM hinhanhdvkdl;                     -- Sản phẩm dịch vụ
DELETE FROM kdv_dichvu;                       -- Sản phẩm dịch vụ
DELETE FROM videodvkdl;                       -- Sản phẩm dịch vụ
DELETE FROM dichvu_kdl;                       -- Sản phẩm dịch vụ
DELETE FROM danhmucdv_kdl;                    -- Cấu trúc KDL
DELETE FROM hinhanhgioithieukdl;              -- Tài khoản KDL & Khách hàng
DELETE FROM khudichvu;                        -- Cấu trúc KDL
DELETE FROM magiamgiakhudulich;               -- Tài khoản KDL & Khách hàng
DELETE FROM phuphihuydonkdl;                  -- Cấu trúc KDL
DELETE FROM thongbao_kdl_file;                -- Thông báo (3 hộp thư)
DELETE FROM thongbao_kdl_hinh_anh;            -- Thông báo (3 hộp thư)
DELETE FROM thongbao_kdl;                     -- Thông báo (3 hộp thư)
DELETE FROM phieutrogiagiamgiasan;            -- Quyết toán & nhật ký SePay
DELETE FROM thongtinnhantien_kdl;             -- Tài khoản KDL & Khách hàng
DELETE FROM videogioithieukdl;                -- Tài khoản KDL & Khách hàng
DELETE FROM khunggiophucvu;                   -- Cấu trúc KDL
DELETE FROM phieutattoanphisan;               -- Quyết toán & nhật ký SePay
DELETE FROM khudulich;                        -- Tài khoản KDL & Khách hàng
DELETE FROM dia_chi;                          -- Tài khoản KDL & Khách hàng
DELETE FROM giaodich_sepay;                   -- Quyết toán & nhật ký SePay
DELETE FROM thongbao_san_file;                -- Thông báo (3 hộp thư)
DELETE FROM thongbao_san_hinh_anh;            -- Thông báo (3 hộp thư)
DELETE FROM thongbao_san;                     -- Thông báo (3 hộp thư)

-- Đồng bộ lại điểm đánh giá trung bình sau khi xóa toàn bộ đánh giá
UPDATE khudulich SET kdl_danhgia = 0.00;
UPDATE loaidichvukdl SET ldvkql_danhgia = 0.00;
UPDATE loaidiemthamquan SET ldtq_danhgia = 0.00;

COMMIT;
