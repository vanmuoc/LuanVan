// Bộ dữ liệu tĩnh bắt buộc (5 bảng STATIC_SEED) + Danh mục Ngân hàng VietQR & Đối tượng vé chuẩn
const TRANG_THAI_DUYET = [
  { ttduyet_ma: 'CHUA_GUI_DUYET', ttduyet_ten: 'Chưa gửi duyệt' },
  { ttduyet_ma: 'CHUA_DUYET', ttduyet_ten: 'Chưa Duyệt' },
  { ttduyet_ma: 'DA_DUYET', ttduyet_ten: 'Đã Duyệt' },
  { ttduyet_ma: 'DA_TU_CHOI', ttduyet_ten: 'Đã Từ Chối' },
  { ttduyet_ma: 'DINH_CHI', ttduyet_ten: 'Đình Chỉ' },
];

const TRANG_THAI_DON = [
  {
    ttd_ma: 'CHO_THANH_TOAN',
    ttd_ten: 'Chờ thanh toán',
    ttd_mota: 'Đơn hàng vừa đặt, chờ khách quét VietQR thanh toán trực tiếp cho KDL (chưa sinh vé)',
  },
  {
    ttd_ma: 'DA_THANH_TOAN',
    ttd_ten: 'Đã thanh toán',
    ttd_mota: 'SePay xác nhận đã nhận tiền thanh toán, hệ thống đã phát hành vé điện tử để check-in',
  },
  {
    ttd_ma: 'HOAN_THANH',
    ttd_ten: 'Đã hoàn thành',
    ttd_mota: 'Đã check-in đủ 100% vé hoặc đã hoàn tất ca phục vụ cuối cùng',
  },
  {
    ttd_ma: 'DA_HUY',
    ttd_ten: 'Đã hủy',
    ttd_mota: 'Đơn hàng đã hủy và hoàn lại tồn vé',
  },
];

const PHUONG_THUC_THANH_TOAN = [
  { pttt_ma: 'THANH_TOAN_QR', pttt_ten: 'Thanh toán bằng mã QR' },
];

const TINH_XA = [
  {
    th_ma: 'TINH01', th_ten: 'Thành phố Hà Nội', th_gps: 'https://www.google.com/maps?q=21.0285,105.8542',
    xa: [
      { xa_ma: 'XA0101', xa_ten: 'Phường Hàng Trống, Hoàn Kiếm', xa_gps: 'https://www.google.com/maps?q=21.0288,105.8506' },
      { xa_ma: 'XA0102', xa_ten: 'Xã Ba Vì, Ba Vì', xa_gps: 'https://www.google.com/maps?q=21.0662,105.3653' },
      { xa_ma: 'XA0103', xa_ten: 'Xã Hương Sơn, Mỹ Đức', xa_gps: 'https://www.google.com/maps?q=20.6181,105.7483' },
    ],
  },
  {
    th_ma: 'TINH02', th_ten: 'Tỉnh Quảng Ninh', th_gps: 'https://www.google.com/maps?q=20.9599,107.0425',
    xa: [
      { xa_ma: 'XA0201', xa_ten: 'Phường Bãi Cháy, Hạ Long', xa_gps: 'https://www.google.com/maps?q=20.9567,107.0461' },
      { xa_ma: 'XA0202', xa_ten: 'Phường Tuần Châu, Hạ Long', xa_gps: 'https://www.google.com/maps?q=20.9312,106.9854' },
      { xa_ma: 'XA0203', xa_ten: 'Xã Thượng Yên Công, Uông Bí', xa_gps: 'https://www.google.com/maps?q=21.1583,106.7176' },
    ],
  },
  {
    th_ma: 'TINH03', th_ten: 'Tỉnh Ninh Bình', th_gps: 'https://www.google.com/maps?q=20.2506,105.9745',
    xa: [
      { xa_ma: 'XA0301', xa_ten: 'Xã Ninh Xuân, Hoa Lư (Tràng An)', xa_gps: 'https://www.google.com/maps?q=20.2541,105.9168' },
      { xa_ma: 'XA0302', xa_ten: 'Xã Ninh Hải, Hoa Lư (Tam Cốc)', xa_gps: 'https://www.google.com/maps?q=20.2163,105.9329' },
      { xa_ma: 'XA0303', xa_ten: 'Xã Gia Sinh, Gia Viễn (Bái Đính)', xa_gps: 'https://www.google.com/maps?q=20.2738,105.8664' },
    ],
  },
  {
    th_ma: 'TINH04', th_ten: 'Tỉnh Lào Cai', th_gps: 'https://www.google.com/maps?q=22.3364,103.8438',
    xa: [
      { xa_ma: 'XA0401', xa_ten: 'Phường Phan Si Păng, Sa Pa', xa_gps: 'https://www.google.com/maps?q=22.3381,103.8315' },
      { xa_ma: 'XA0402', xa_ten: 'Xã Hoàng Liên, Sa Pa', xa_gps: 'https://www.google.com/maps?q=22.3154,103.8291' },
    ],
  },
  {
    th_ma: 'TINH05', th_ten: 'Thành phố Đà Nẵng', th_gps: 'https://www.google.com/maps?q=16.0544,108.2022',
    xa: [
      { xa_ma: 'XA0501', xa_ten: 'Xã Hòa Ninh, Hòa Vang (Bà Nà)', xa_gps: 'https://www.google.com/maps?q=15.9977,107.9886' },
      { xa_ma: 'XA0502', xa_ten: 'Phường Hòa Hải, Ngũ Hành Sơn', xa_gps: 'https://www.google.com/maps?q=16.0038,108.2634' },
      { xa_ma: 'XA0503', xa_ten: 'Phường Thọ Quang, Sơn Trà', xa_gps: 'https://www.google.com/maps?q=16.1102,108.2675' },
    ],
  },
  {
    th_ma: 'TINH06', th_ten: 'Tỉnh Quảng Nam', th_gps: 'https://www.google.com/maps?q=15.8801,108.3380',
    xa: [
      { xa_ma: 'XA0601', xa_ten: 'Phường Minh An, Hội An', xa_gps: 'https://www.google.com/maps?q=15.8774,108.3262' },
      { xa_ma: 'XA0602', xa_ten: 'Xã Cẩm Thanh, Hội An (Rừng dừa Bảy Mẫu)', xa_gps: 'https://www.google.com/maps?q=15.8712,108.3688' },
    ],
  },
  {
    th_ma: 'TINH07', th_ten: 'Tỉnh Khánh Hòa', th_gps: 'https://www.google.com/maps?q=12.2388,109.1967',
    xa: [
      { xa_ma: 'XA0701', xa_ten: 'Phường Vĩnh Nguyên, Nha Trang (Hòn Tre)', xa_gps: 'https://www.google.com/maps?q=12.2165,109.2421' },
      { xa_ma: 'XA0702', xa_ten: 'Phường Lộc Thọ, Nha Trang', xa_gps: 'https://www.google.com/maps?q=12.2395,109.1969' },
    ],
  },
  {
    th_ma: 'TINH08', th_ten: 'Tỉnh Lâm Đồng', th_gps: 'https://www.google.com/maps?q=11.9404,108.4583',
    xa: [
      { xa_ma: 'XA0801', xa_ten: 'Phường 3, Đà Lạt (Hồ Tuyền Lâm)', xa_gps: 'https://www.google.com/maps?q=11.9029,108.4352' },
      { xa_ma: 'XA0802', xa_ten: 'Phường 7, Đà Lạt (Langbiang)', xa_gps: 'https://www.google.com/maps?q=12.0085,108.4148' },
    ],
  },
  {
    th_ma: 'TINH09', th_ten: 'Thành phố Hồ Chí Minh', th_gps: 'https://www.google.com/maps?q=10.7769,106.7009',
    xa: [
      { xa_ma: 'XA0901', xa_ten: 'Phường Tân Phú, TP. Thủ Đức (Suối Tiên)', xa_gps: 'https://www.google.com/maps?q=10.8661,106.8031' },
      { xa_ma: 'XA0902', xa_ten: 'Phường 3, Quận 11 (Đầm Sen)', xa_gps: 'https://www.google.com/maps?q=10.7686,106.6368' },
      { xa_ma: 'XA0903', xa_ten: 'Xã Long Hòa, Cần Giờ', xa_gps: 'https://www.google.com/maps?q=10.4114,106.9547' },
    ],
  },
  {
    th_ma: 'TINH10', th_ten: 'Thành phố Cần Thơ', th_gps: 'https://www.google.com/maps?q=10.0452,105.7469',
    xa: [
      { xa_ma: 'XA1001', xa_ten: 'Xã Mỹ Khánh, Phong Điền', xa_gps: 'https://www.google.com/maps?q=10.0082,105.7163' },
      { xa_ma: 'XA1002', xa_ten: 'Phường Cái Khế, Ninh Kiều (Cồn Khương)', xa_gps: 'https://www.google.com/maps?q=10.0564,105.7832' },
      { xa_ma: 'XA1003', xa_ten: 'Phường Lê Bình, Cái Răng (Chợ nổi)', xa_gps: 'https://www.google.com/maps?q=10.0041,105.7458' },
    ],
  },
  {
    th_ma: 'TINH11', th_ten: 'Tỉnh Kiên Giang', th_gps: 'https://www.google.com/maps?q=10.2899,103.9840',
    xa: [
      { xa_ma: 'XA1101', xa_ten: 'Xã Gành Dầu, Phú Quốc', xa_gps: 'https://www.google.com/maps?q=10.3342,103.8576' },
      { xa_ma: 'XA1102', xa_ten: 'Phường An Thới, Phú Quốc (Hòn Thơm)', xa_gps: 'https://www.google.com/maps?q=10.0156,104.0125' },
    ],
  },
  {
    th_ma: 'TINH12', th_ten: 'Tỉnh An Giang', th_gps: 'https://www.google.com/maps?q=10.5216,105.1259',
    xa: [
      { xa_ma: 'XA1201', xa_ten: 'Phường Núi Sam, Châu Đốc', xa_gps: 'https://www.google.com/maps?q=10.6754,105.0801' },
      { xa_ma: 'XA1202', xa_ten: 'Xã Văn Giáo, Tịnh Biên (Rừng tràm Trà Sư)', xa_gps: 'https://www.google.com/maps?q=10.5718,105.0489' },
    ],
  },
];

const NGAN_HANG_VIETQR = [
  { nhg_ma: 'NHG000001', nhg_ten: 'Vietcombank - Ngân hàng TMCP Ngoại thương Việt Nam', nhg_bin: '970436', nhg_logo: 'https://api.vietqr.io/img/VCB.png' },
  { nhg_ma: 'NHG000002', nhg_ten: 'MB Bank - Ngân hàng TMCP Quân đội', nhg_bin: '970422', nhg_logo: 'https://api.vietqr.io/img/MB.png' },
  { nhg_ma: 'NHG000003', nhg_ten: 'Techcombank - Ngân hàng TMCP Kỹ thương Việt Nam', nhg_bin: '970407', nhg_logo: 'https://api.vietqr.io/img/TCB.png' },
  { nhg_ma: 'NHG000004', nhg_ten: 'VietinBank - Ngân hàng TMCP Công thương Việt Nam', nhg_bin: '970415', nhg_logo: 'https://api.vietqr.io/img/ICB.png' },
  { nhg_ma: 'NHG000005', nhg_ten: 'BIDV - Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', nhg_bin: '970418', nhg_logo: 'https://api.vietqr.io/img/BIDV.png' },
  { nhg_ma: 'NHG000006', nhg_ten: 'Agribank - Ngân hàng Nông nghiệp và PTNT Việt Nam', nhg_bin: '970405', nhg_logo: 'https://api.vietqr.io/img/VBA.png' },
  { nhg_ma: 'NHG000007', nhg_ten: 'ACB - Ngân hàng TMCP Á Châu', nhg_bin: '970416', nhg_logo: 'https://api.vietqr.io/img/ACB.png' },
  { nhg_ma: 'NHG000008', nhg_ten: 'VPBank - Ngân hàng TMCP Việt Nam Thịnh Vượng', nhg_bin: '970432', nhg_logo: 'https://api.vietqr.io/img/VPB.png' },
  { nhg_ma: 'NHG000009', nhg_ten: 'TPBank - Ngân hàng TMCP Tiên Phong', nhg_bin: '970423', nhg_logo: 'https://api.vietqr.io/img/TPB.png' },
  { nhg_ma: 'NHG000010', nhg_ten: 'Sacombank - Ngân hàng TMCP Sài Gòn Thương Tín', nhg_bin: '970403', nhg_logo: 'https://api.vietqr.io/img/STB.png' },
  { nhg_ma: 'NHG000011', nhg_ten: 'HDBank - Ngân hàng TMCP Phát triển TP.HCM', nhg_bin: '970437', nhg_logo: 'https://api.vietqr.io/img/HDB.png' },
  { nhg_ma: 'NHG000012', nhg_ten: 'VIB - Ngân hàng TMCP Quốc tế Việt Nam', nhg_bin: '970441', nhg_logo: 'https://api.vietqr.io/img/VIB.png' },
  { nhg_ma: 'NHG000013', nhg_ten: 'OCB - Ngân hàng TMCP Phương Đông', nhg_bin: '970448', nhg_logo: 'https://api.vietqr.io/img/OCB.png' },
  { nhg_ma: 'NHG000014', nhg_ten: 'MSB - Ngân hàng TMCP Hàng Hải Việt Nam', nhg_bin: '970426', nhg_logo: 'https://api.vietqr.io/img/MSB.png' },
  { nhg_ma: 'NHG000015', nhg_ten: 'SHB - Ngân hàng TMCP Sài Gòn - Hà Nội', nhg_bin: '970443', nhg_logo: 'https://api.vietqr.io/img/SHB.png' },
];

const DOI_TUONG_VE = [
  { dtv_ma: 'DTV000001', dtv_ten: 'Người lớn', dtv_mota: 'Du khách từ 1m40 trở lên hoặc từ 12 tuổi trở lên' },
  { dtv_ma: 'DTV000002', dtv_ten: 'Trẻ em', dtv_mota: 'Trẻ em cao từ 1m00 đến dưới 1m40 (dưới 1m00 miễn phí tùy KDL)' },
  { dtv_ma: 'DTV000003', dtv_ten: 'Học sinh / Sinh viên', dtv_mota: 'Xuất trình thẻ học sinh, sinh viên còn hiệu lực tại cổng' },
  { dtv_ma: 'DTV000004', dtv_ten: 'Người cao tuổi', dtv_mota: 'Công dân từ 60 tuổi trở lên mang theo CCCD tại cổng' },
];

module.exports = {
  TRANG_THAI_DUYET,
  TRANG_THAI_DON,
  PHUONG_THUC_THANH_TOAN,
  TINH_XA,
  NGAN_HANG_VIETQR,
  DOI_TUONG_VE,
};
