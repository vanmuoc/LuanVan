# 02 — Luồng nghiệp vụ & thông báo tự động

## Luồng 1: Đăng ký Khu du lịch
1. Nhập thông tin `khudulich` + `dia_chi` (chọn `xa_ma` từ danh sách tĩnh + dán đường dẫn liên kết vị trí `dc_gps` trên Google Maps).
2. Hệ thống tự sinh `kdl_ma`, băm `kdl_hashpass`, đặt `kdl_danhgia = 0.00`, `kdl_theodoi = 0` — tài khoản KDL đăng nhập và cấu hình được ngay (kiểm soát chất lượng hiển thị ra sàn qua bước duyệt từng DV/DTQ).
3. Bắt buộc thêm **>= 1** bản ghi `hinhanhgioithieukdl` (ảnh chính `hsgtkdl_thutu = 0`; `videogioithieukdl` không bắt buộc).
4. Cấu hình `thongtinnhantien_kdl` kèm **Cấu hình tự động nhận tiền SePay** (copy `Đường link Webhook` riêng của tài khoản dán lên SePay và lưu `Webhook Secret`; chỉ tài khoản đã lưu secret mới bật được `ttnt_kdl_macdinh = TRUE` để nhận tiền VietQR), `khudichvu`, `khunggiophucvu` (`ketthuc > batdau`, không qua đêm), `phuphihuydonkdl`.

## Luồng 2: Tạo & duyệt Dịch vụ / Điểm tham quan
1. KDL tạo `dichvu_kdl` (bắt buộc chọn `>= 1` `khudichvu`) hoặc `diem_tham_quan` — chọn danh mục, `khudichvu` (cùng `kdl_ma`), loại, ngành dịch vụ (**chỉ nút lá**), `khunggiophucvu` (cùng `kdl_ma`), ảnh/video (ảnh chính `thutu = 0`), giá (`gia_*`) và tồn theo khung giờ (`*_tonngay`).
2. Hệ thống đặt `luotxem = luotthich = luotmua = 0` và tạo log duyệt đầu tiên: `CHUA_GUI_DUYET`. Mỗi khi KDL cập nhật thông tin nội dung/hình ảnh của DV/DTQ, hệ thống tự tạo bản ghi trạng thái mới quay về `CHUA_GUI_DUYET` *(lưu ý: thêm mức Giá mới `gia_*` hoặc chỉnh Tồn vé ngày `*_tonngay` vẫn giữ nguyên `DA_DUYET` để bán bình thường)*.
3. KDL bấm gửi duyệt *(bắt buộc KDL đã cấu hình Tài khoản nhận tiền SePay mặc định `thongtinnhantien_kdl` có lưu `ttnt_kdl_webhook_secret` + ít nhất 1 Chính sách phí hủy `phuphihuydonkdl`)* → ghi log `CHUA_DUYET` + tạo `thongbao_san` (kèm link dẫn thẳng tới trang kiểm duyệt chi tiết mục đó).
4. Admin sàn duyệt → ghi log `DA_DUYET` (hoặc `DA_TU_CHOI`) + tạo `thongbao_kdl`.
5. Nếu vi phạm/khiếu nại/đánh giá thấp nhiều lần → ghi log `DINH_CHI` + tạo `thongbao_kdl`.

## Luồng 3: Lập lịch trình → Đặt đơn → Khách quét VietQR cho KDL (SePay tự đối soát) → Check-in vé & Hoàn thành
1. KH bắt buộc đăng nhập → tạo `lichtrinh` (`lt_dadat = FALSE`, tối đa `10` lịch trình mở mỗi khách hàng).
2. KH thêm mục vào `chitietlichtrinh_dvkdl` và/hoặc `chitietlichtrinh_dtq` (chọn `dtv_ma`, `kgpvkdl_ma`, `thoidiemdukien`, `soluong` — lúc này **chưa sinh vé**):
   - Kiểm tra `(dvkdl_ma/dtq_ma, kgpvkdl_ma)` tồn tại trong `khunggio_*`, `TIME(thoidiemdukien)` nằm trong khung giờ `kgpvkdl_ma`, và ngày đó KDL đã mở bán dòng `*_tonngay` với `soluongton >= soluong` (kiểm tra sơ bộ sớm).
   - Lấy đơn giá tạm tính mới nhất từ `gia_dvkdl` / `giathamquan` và chiết khấu tạm tính từ `phichieckhausan` (chỉ mốc `pcks_thoidiem <= NOW()`); tự động cập nhật `lt_ngaybatdau = MIN(DATE(thoidiemdukien))`, `lt_ngayketthuc = MAX(DATE(thoidiemdukien))`.
3. Khi KH bấm **Đặt đơn** — chạy trong **1 DB Transaction**:
   - Kiểm tra `lt_dadat = FALSE`, tổng số dòng chi tiết `>= 1`, và KH không có đơn tổng nào khác đang ở `CHO_THANH_TOAN` hoặc `DA_THANH_TOAN`.
   - `SELECT ... FOR UPDATE` theo thứ tự khóa tăng dần trên `dtq_tonngay`, `dvkdl_tonngay`, `magiamgiakhudulich`, `magiamgiasan` → đảm bảo đủ tồn vé & lượt voucher.
   - Chốt snapshot `dongia`, `thanhtien = soluong * dongia` và `ctlt_*_tongtienchieckhau`.
   - Gom nhóm theo từng `kdl_ma` → tạo `hoadonkhudulich` (`lt_ma UNIQUE`, gắn cố định `pttt_ma = 'THANH_TOAN_QR'`) và tạo **1 dòng `hoadonkdltheokdl` kèm mã đối soát `hdtkdl_madoisoat` duy nhất cho mỗi KDL** (cả Giảm KDL và Giảm Sàn đều tính `%` trên tổng thành tiền gốc $G_i$ của các chi tiết).
   - Trừ tồn vé `*_tonngay`, trừ lượt voucher, tăng `*_luotmua`; đặt `lichtrinh.lt_dadat = TRUE` (khóa chỉ đọc 100% lịch trình & 2 bảng chi tiết).
   - Ghi trạng thái khởi tạo **`CHO_THANH_TOAN`** vào `chitiettrangthai_hdkdl` và các `chitiettrangthai_hdkdl_theokdl` (**chưa sinh vé**); hiển thị đồng thời các **Thẻ QR VietQR chuyển thẳng vào tài khoản ngân hàng mặc định (`thongtinnhantien_kdl`) của từng KDL** với số tiền `hdtkdl_tongtienthanhtoan` và nội dung chứa `hdtkdl_madoisoat` *(ngoại lệ: nếu phần đơn KDL nào có `hdtkdl_tongtienthanhtoan = 0` do mã giảm giá 100% thì tự động chuyển ngay phần KDL đó sang **`DA_THANH_TOAN`** và phát hành vé ngay trong transaction đặt đơn, không bắt quét QR `0đ`)*; gửi `thongbao_kh` & `thongbao_kdl`.
4. Khi **Khách quét VietQR chuyển khoản cho KDL → SePay bắn Webhook tiền vào (`IN`) tới `/api/public/webhooks/sepay/:webhookToken` của tài khoản KDL đó** (không cần duyệt tay):
   - Hệ thống đối chiếu `Authorization: Apikey <ttnt_kdl_webhook_secret>` của đúng tài khoản gắn `:webhookToken`, ghi `giaodich_sepay` (`gdsp_sepay_id UNIQUE` chống xử lý trùng), khớp `(số tài khoản KDL, hdtkdl_madoisoat, số tiền >= hdtkdl_tongtienthanhtoan)`.
   - Tự động ghi **`DA_THANH_TOAN`** vào `chitiettrangthai_hdkdl_theokdl` của KDL đó và **tự động sinh đúng `ctlt_*_soluong` bản ghi vé vào `ve_dv_kdl` / `ve_dtq_kdl`** thuộc KDL đó trong đơn; nếu tất cả KDL con trong cùng hóa đơn đều đã `DA_THANH_TOAN` thì tự động ghi **`DA_THANH_TOAN`** lên `chitiettrangthai_hdkdl` của đơn tổng; gửi `thongbao_kh` & `thongbao_kdl`.
5. Trong quá trình phục vụ (**chỉ có Check-in, không có Check-out**):
   - KH mở màn hình **Xuất trình vé** trên điện thoại đưa mã QR / mã vé (`ve_dv_kdl_ma`, `ve_dtq_kdl_ma`).
   - Khi `hoadonkdltheokdl` đang `DA_THANH_TOAN` và đúng ngày `CURRENT_DATE = DATE(ctlt_*_thoidiemdukien)`, KDL check-in lẻ từng vé hoặc tích chọn nhiều vé check-in 1 lượt (được hoàn tác về `NULL` nếu bấm nhầm trước khi chạm 100% vé).
   - Ngay khi **100% số vé** thuộc 1 KDL trong đơn đã check-in — **hoặc** khi đoàn đi thiếu người / không đến và đã qua giờ kết thúc ca phục vụ cuối cùng của KDL đó trong đơn (`MAX(DATE(thoidiemdukien) + kgpvkdl_ketthuc)`) → tự động ghi **`HOAN_THANH`** vào `chitiettrangthai_hdkdl_theokdl` của KDL đó. Khi mọi KDL con trong đơn đều `HOAN_THANH`, đơn tổng tự động lên **`HOAN_THANH`** + gửi `thongbao_kh`.

## Luồng 4: Hủy đơn (`DA_HUY`) & Phí hủy
1. **Hủy khi đang `CHO_THANH_TOAN`** (do KH bấm hủy hoặc tự động hủy sau `24 giờ` quá hạn thanh toán):
   - Miễn phí hủy (`0đ`), hoàn tồn vé `*_tonngay` và lượt voucher trong transaction, ghi **`DA_HUY`** lên đơn tổng & các KDL con.
2. **Hủy khi đang `DA_THANH_TOAN`** (do KH bấm hủy, bắt buộc chọn 1 tài khoản nhận tiền hoàn từ `thongtinnhantien_kh` — có thể thêm nhanh tài khoản mới ngay trên hộp thoại hủy nếu có tiền dư cần hoàn):
   - Bắt buộc thỏa **3 điều kiện**: (a) **0 vé nào** trong toàn đơn đã check-in, (b) với từng KDL `DA_THANH_TOAN`, nếu có cấu hình `pphd_kdl_thoigiandoi` thì `NOW() < MIN(ctlt_*_thoidiemdukien của KDL đó) - pphd_kdl_thoigiandoi (giờ)` (`NULL` = không giới hạn, `0` = hủy được đến sát giờ nhận vé), (c) `NOW() < MIN(ctlt_*_thoidiemdukien)` toàn đơn.
   - Tính phí hủy `pphdkdl_sotien = MIN(hdtkdl_tongtienthanhtoan, G_i * pphd_kdl_phantram / 100)` từ mốc `phuphihuydonkdl` gần nhất → ghi `phuphi_hdkdl`, cập nhật `hdtkdl_tongtienphuphi` và cập nhật `hdtkdl_tienkdlthucnhan` = phí hủy sau trừ `%` chiết khấu Sàn (giữ nguyên `hdtkdl_tongtienthanhtoan` ban đầu để lưu vết giao dịch SePay). Hoàn tồn vé, ghi **`DA_HUY`** ở đơn tổng & mọi KDL con.
   - Với từng KDL trong đơn có phần tiền dư phải trả lại khách `(hdtkdl_tongtienthanhtoan - hdtkdl_tongtienphuphi) > 0`, hệ thống **tự động khởi tạo 1 phiếu `hoantien_kdl`** (`ycxlsc_kdl_ma = NULL`, `ht_kdl_sotienhoan = tongtienthanhtoan - tongtienphuphi`, `ht_kdl_trangthai = 'CHO_CHUYEN_TIEN'`) gắn với tài khoản `thongtinnhantien_kh` khách đã chọn để hoàn tiền theo quy trình lưu minh chứng & khách xác nhận ở Luồng 5.
3. Khi KH chủ động hủy: giữ khóa `lt_dadat = TRUE` trên lịch trình gốc và **tự động clone sẵn 1 `lichtrinh` mở mới (`lt_dadat = FALSE`)** (nếu `< 10` lịch trình mở) để KH sửa/đặt lại ngay.

## Luồng 5: Hoàn tiền cho Khách hàng (Sự cố & Tiền thừa hủy đơn) — Lưu minh chứng & Khách xác nhận nhận tiền
> Tài khoản nhận tiền của Khách hàng (`thongtinnhantien_kh`) **chỉ lưu thông tin tài khoản ngân hàng (không kết nối SePay)**. Mọi giao dịch chuyển tiền trả lại cho Khách hàng đều thực hiện qua lưu minh chứng chuyển khoản và nút xác nhận nhận tiền của Khách hàng:
1. **Khởi tạo phiếu hoàn tiền (`hoantien_kdl`, trạng thái `'CHO_CHUYEN_TIEN'`):**
   - *Hoàn tiền sự cố (`ycxlsc_kdl_ma IS NOT NULL`):* KH lập `yeucauxulysuco_dtq` trên `hoadonkdltheokdl` đang ở **`DA_THANH_TOAN` hoặc `HOAN_THANH`**, chọn tài khoản nhận tiền hoàn từ `thongtinnhantien_kh` + đính kèm ảnh `minhchungsuco_ha_kdl` → gửi `thongbao_san` & `thongbao_kdl`. Admin Sàn thẩm định sự cố → đặt `ycxlsc_kdl_trangthaixuly = TRUE`, `ycxlsc_kdl_thoidiemxuly = NOW()`; nếu chấp thuận hoàn tiền thì tạo `hoantien_kdl` gắn vào `thongtinnhantien_kh` khách đã chọn.
   - *Hoàn tiền thừa khi hủy đơn đã thanh toán (`ycxlsc_kdl_ma IS NULL`):* Hệ thống tự động tạo `hoantien_kdl` ngay trong transaction hủy đơn nếu `hdtkdl_tongtienthanhtoan - hdtkdl_tongtienphuphi > 0`.
2. **Người chuyển quét VietQR & Lưu minh chứng đã chuyển tiền (`'CHO_KHACH_XAC_NHAN'`):**
   - KDL (mặc định là người chuyển vì giữ tiền đơn, `ht_kdl_nguoichuyen = 'KDL'`) hoặc Admin Sàn (khi can thiệp chuyển thay, `ht_kdl_nguoichuyen = 'SAN'`) mở chi tiết phiếu `hoantien_kdl`, quét mã **VietQR** sinh tự động từ `thongtinnhantien_kh` với số tiền `ht_kdl_sotienhoan`.
   - Sau khi chuyển khoản xong, người chuyển tải lên ảnh biên lai / màn hình chuyển tiền thành công (`ht_kdl_hinhanh`, bắt buộc) kèm ghi chú / mã giao dịch ngân hàng (`ht_kdl_ghichuchuyen`) → hệ thống chuyển `ht_kdl_trangthai = 'CHO_KHACH_XAC_NHAN'`, ghi `ht_kdl_thoidiemchuyen = NOW()` và gửi `thongbao_kh` báo khách kiểm tra tài khoản.
3. **Khách hàng bấm "Xác nhận đã nhận tiền" (hoặc Khiếu nại / Tự chốt sau 72h):**
   - Khách hàng xem ảnh minh chứng chuyển tiền trên đơn/sự cố của mình và bấm nút **"Xác nhận đã nhận tiền"** → chuyển `ht_kdl_trangthai = 'DA_HOAN_TIEN'`, bật `ht_kdl_trangthaihoantien = TRUE`, ghi `ht_kdl_thoidiemhoantien = NOW()` và gửi `thongbao_kdl` (+ `thongbao_san`).
   - Nếu sau **72 giờ** kể từ `ht_kdl_thoidiemchuyen` mà Khách hàng không bấm xác nhận cũng không bấm khiếu nại → tiến trình nền tự động chốt `ht_kdl_trangthai = 'DA_HOAN_TIEN'` (`ht_kdl_trangthaihoantien = TRUE`, `ht_kdl_thoidiemhoantien = NOW()`).
   - Nếu kiểm tra chưa thấy tiền vào, Khách hàng bấm **"Khiếu nại chưa nhận được tiền"** và nhập `ht_kdl_lydokhieunai` → chuyển sang `'KHIEU_NAI_CHUA_NHAN'` và gửi `thongbao_san` để Admin Sàn đối chiếu biên lai minh chứng (yêu cầu KDL chuyển lại/cập nhật lại minh chứng về `'CHO_KHACH_XAC_NHAN'`, hoặc chốt `'DA_HOAN_TIEN'` nếu minh chứng hợp lệ).

## Luồng 6: Đánh giá & Phản hồi
- Mở riêng theo từng KDL ngay khi `hoadonkdltheokdl` tương ứng đạt **`HOAN_THANH`**.
- `danhgiakdl` / `danhgiadiemthamquan`: mục đó phải có **ít nhất 1 vé đã check-in** (`ve_*_thoidiemcheckin IS NOT NULL`).
- `danhgiaphucvukdl`: tối đa 1 lần trên từng `(hd_kdl_ma, kdl_ma)` đã `HOAN_THANH`.
- Sau khi tạo đánh giá → tính lại trung bình cộng `ROUND(AVG(sao), 2)`: `kdl_danhgia` gộp cả 3 bảng đánh giá thuộc KDL đó (`danhgiaphucvukdl` + `danhgiakdl` + `danhgiadiemthamquan`), `ldvkql_danhgia` từ các dịch vụ cùng loại, `ldtq_danhgia` từ các điểm tham quan cùng loại.

## Luồng 7: Quyết toán 2 chiều tự động qua SePay (KDL tất toán phí sàn & Sàn trả tiền giảm giá Sàn)
1. **KDL tất toán phí chiết khấu cho Sàn (`phieutattoanphisan`):**
   - KDL chọn 1 hoặc gộp nhiều dòng `hoadonkdltheokdl` của mình đã đạt `HOAN_THANH` (hoặc `DA_HUY` có thu phí hủy) và hết sự cố treo → tạo `phieutattoanphisan` (`pttps_ma`, `pttps_tongtien`) → hệ thống sinh **1 mã VietQR** chuyển vào `thongtinnhantien_stmdtdl` mặc định của Sàn với nội dung chứa `pttps_ma`.
   - KDL quét chuyển khoản → **SePay bắn Webhook tiền vào STK Sàn** khớp `pttps_ma` → tự động chốt `pttps_trangthai = TRUE`, `pttps_thoidiemthanhtoan = NOW()`, gửi `thongbao_kdl` + `thongbao_san`.
2. **Sàn chuyển trả tiền trợ giá Mã giảm giá Sàn cho KDL (`phieutrogiagiamgiasan`):**
   - Admin Sàn chọn 1 hoặc gộp nhiều dòng `hoadonkdltheokdl` đã `HOAN_THANH` có `hdtkdl_tongtiengiamsan > 0` của cùng 1 KDL → tạo `phieutrogiagiamgiasan` (`pttg_ma`, `pttg_tongtien`) → sinh **1 mã VietQR** chuyển vào `thongtinnhantien_kdl` mặc định của KDL đó với nội dung chứa `pttg_ma`.
   - Admin Sàn quét chuyển khoản → **SePay bắn Webhook tiền vào STK KDL** khớp `pttg_ma` → tự động chốt `pttg_trangthai = TRUE`, `pttg_thoidiemthanhtoan = NOW()`, gửi `thongbao_kdl` + `thongbao_san`.

## Bảng tổng hợp thông báo tự động
| Sự kiện | Bảng đích | Người nhận |
|---|---|---|
| KDL đặt/tạo/cập nhật mã giảm giá mới | `thongbao_kh` | KH đang theo dõi KDL (`kh_theodoi_kdl`) |
| Admin Sàn tạo/mở Voucher Sàn & tích chọn thông báo toàn sàn | `thongbao_kh` | Toàn bộ khách hàng trên sàn |
| KDL gửi thông báo lọc theo nhóm khách | `thongbao_kh` | Nhóm KH thỏa điều kiện (vd: theo dõi + mua trong 30 ngày) |
| KH đặt đơn thành công (`CHO_THANH_TOAN`) | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn, từng KDL trong đơn |
| SePay Webhook xác nhận KH thanh toán cho KDL (`DA_THANH_TOAN`) & sinh vé | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn (nhận vé điện tử), KDL nhận tiền |
| Đơn bị hủy (`DA_HUY` — KH hủy hoặc quá 24h chưa thanh toán) | `thongbao_kh`, `thongbao_kdl` | KH đặt đơn, từng KDL trong đơn |
| KDL gửi yêu cầu duyệt DV/DTQ | `thongbao_san` | Admin sàn |
| Sàn trả kết quả duyệt / từ chối / đình chỉ | `thongbao_kdl` | KDL sở hữu DV/DTQ |
| KH gửi yêu cầu sự cố / khiếu nại chưa nhận được tiền hoàn (`KHIEU_NAI_CHUA_NHAN`) | `thongbao_san`, `thongbao_kdl` | Admin sàn & KDL liên quan |
| Admin Sàn duyệt sự cố / KDL hoặc Sàn lưu minh chứng đã chuyển tiền hoàn (`CHO_KHACH_XAC_NHAN`) | `thongbao_kh`, `thongbao_kdl` | KH nhận tiền (kèm link xem minh chứng & xác nhận) & KDL liên quan |
| KH bấm "Xác nhận đã nhận tiền" (hoặc hệ thống tự chốt hoàn tiền sau 72h — `DA_HOAN_TIEN`) | `thongbao_kdl`, `thongbao_san` | KDL chuyển tiền & Admin sàn |
| SePay xác nhận KDL tất toán phí sàn (`pttps_ma`) hoặc Sàn trả trợ giá (`pttg_ma`) | `thongbao_kdl`, `thongbao_san` | KDL & Admin sàn |
| Tất cả KDL con hoàn thành phục vụ (`HOAN_THANH`) | `thongbao_kh` | KH đặt đơn (kèm đồng bộ `HOAN_THANH` đơn tổng) |
| Mã giảm giá Sàn / KDL hết hạn hoặc bị tắt trong kho khách | `thongbao_kh` | KH đang lưu mã trong `kho_mggs_kh` / `kho_mggkdl_kh` |
| Cảnh báo vi phạm / đánh giá thấp bất thường | `thongbao_kdl`, `thongbao_san` | KDL & Admin sàn |
