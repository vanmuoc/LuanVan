process.env.NODE_ENV = 'test';

/**
 * NC-07 — Kiểm thử chuẩn hóa thuộc tính *_gps sang Đường dẫn Google Maps toàn hệ thống.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { validateGps } = require('../src/validators/common/rules');
const { validateKdlRegister, validateKdlUpdateProfile } = require('../src/validators/kdl/kdlAuthValidator');
const { TINH_XA } = require('../db/seeds/staticData');
const ticketModel = require('../src/models/kh/khTicketReadModel');
const ticketService = require('../src/services/kh/khTicketPassService');
const lookupModel = require('../src/models/san/sanAccountLookupModel');
const lookupService = require('../src/services/san/sanAccountLookupService');

test('GMAPS.1 validateGps chấp nhận đầy đủ các biến thể đường dẫn chia sẻ Google Maps chính chủ', () => {
  const validUrls = [
    'https://maps.app.goo.gl/AbCdEfGhIjKlMnOp8',
    'https://goo.gl/maps/9xYzAbCd123',
    'https://www.google.com/maps/place/L%C3%A0ng+Du+L%E1%BB%8Bch+M%E1%BB%B9+Kh%C3%A1nh/@10.0082,105.7163,17z/data=!3m1!4b1',
    'https://www.google.com.vn/maps/search/?api=1&query=10.0082,105.7163',
    'https://google.com/maps?q=10.0082,105.7163',
    'https://maps.google.com/?q=10.0082,105.7163',
    'https://maps.google.com.vn/maps?q=Can+Tho',
  ];

  for (const url of validUrls) {
    const errors = [];
    const out = validateGps(url, 'dc_gps', 'Đường dẫn Google Maps', true, errors);
    assert.equal(errors.length, 0, `URL hợp lệ bị từ chối: ${url}`);
    assert.equal(out, url);
  }

  const okReg = validateKdlRegister({
    kdl_ten: 'KDL Sinh Thái Mỹ Khánh',
    kdl_email: 'mykhanh@dulich.vn',
    mat_khau: 'Abcd1234',
    xac_nhan_mat_khau: 'Abcd1234',
    xa_ma: 'XA1001',
    dc_mota: '335 Lộ Vòng Cung',
    dc_gps: '  https://maps.app.goo.gl/AbCdEfGhIjKlMnOp8  ',
  });
  assert.equal(okReg.dc_gps, 'https://maps.app.goo.gl/AbCdEfGhIjKlMnOp8');

  const okUpd = validateKdlUpdateProfile({
    kdl_ten: 'KDL Sinh Thái Mỹ Khánh',
    kdl_mota: 'Mô tả',
    xa_ma: 'XA1001',
    dc_mota: '335 Lộ Vòng Cung',
    dc_gps: 'https://www.google.com/maps?q=10.0082,105.7163',
  });
  assert.equal(okUpd.dc_gps, 'https://www.google.com/maps?q=10.0082,105.7163');
});

test('GMAPS.2 validateGps chặn tọa độ trần, link nhúng /maps/embed, domain lạ và XSS javascript:', () => {
  const invalidInputs = [
    '',
    '10.0452,105.7469',
    '999,999',
    'javascript:alert(1)',
    'ftp://maps.google.com/maps',
    'https://evil.example.com/maps/place/abc',
    'https://www.google.com.evil.com/maps?q=10,105',
    'https://www.google.com/search?q=khu+du+lich',
    'https://maps.app.goo.gl/',
    'https://goo.gl/abc123',
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3',
    '<iframe src="https://www.google.com/maps/embed?pb=!1m18" width="600" height="450"></iframe>',
    '<iframe width="600"></iframe>',
    `https://www.google.com/maps/place/${'a'.repeat(2005)}`,
  ];

  for (const bad of invalidInputs) {
    const errors = [];
    validateGps(bad, 'dc_gps', 'Đường dẫn Google Maps', true, errors);
    assert.ok(errors.length > 0, `Đầu vào không hợp lệ lại lọt qua validateGps: ${bad}`);
  }

  // Lý do rõ ràng khi dán nhầm link nhúng /maps/embed
  const embedErrors = [];
  validateGps('https://www.google.com/maps/embed?pb=!1m18', 'dc_gps', 'Đường dẫn Google Maps', true, embedErrors);
  assert.match(embedErrors[0].message, /embed/i);
});

test('GMAPS.3 Dữ liệu tĩnh TINH_XA (th_gps, xa_gps) đạt 100% chuẩn đường dẫn Google Maps', () => {
  assert.ok(TINH_XA.length >= 12);
  for (const tinh of TINH_XA) {
    const tErr = [];
    validateGps(tinh.th_gps, 'th_gps', tinh.th_ten, true, tErr);
    assert.equal(tErr.length, 0, `th_gps không hợp lệ ở ${tinh.th_ma}: ${tinh.th_gps}`);
    for (const xa of tinh.xa) {
      const xErr = [];
      validateGps(xa.xa_gps, 'xa_gps', xa.xa_ten, true, xErr);
      assert.equal(xErr.length, 0, `xa_gps không hợp lệ ở ${xa.xa_ma}: ${xa.xa_gps}`);
    }
  }
});

test('GMAPS.4 DTO Vé điện tử Khách hàng & Tra cứu KDL Admin Sàn trả link Google Maps và ẩn khóa *_ma', async () => {
  const origListTickets = ticketModel.listTicketsByCustomer;
  const origListKdl = lookupModel.listKdl;
  const origCountKdl = lookupModel.countKdl;

  try {
    ticketModel.listTicketsByCustomer = async () => [
      {
        loai: 'dich-vu',
        ma_ve: 'VEDV000001',
        ma: 'DV000001',
        ten: 'Vé vườn trái cây',
        kdl_ma: 'KDL000001',
        kdl_ten: 'Làng Du lịch Mỹ Khánh',
        dc_mota: '335 Lộ Vòng Cung',
        dc_gps: 'https://maps.app.goo.gl/MyKhanhDemo123',
        kdv_ten: 'Khu miệt vườn',
        khung_gio: '08:00 - 11:00',
        kgpvkdl_ten: 'Ca sáng',
        ngay: '2099-01-01',
        gio: '08:00',
        dtv_ten: 'Người lớn',
        checkin: null,
        hd_kdl_ma: 'HD000001',
        lt_ten: 'Chuyến đi Cần Thơ',
        trang_thai: 'DA_THANH_TOAN',
      },
    ];

    const ticketsRes = await ticketService.listMyTickets('KH000001');
    assert.equal(ticketsRes.items.length, 1);
    assert.equal(ticketsRes.items[0].kdl_gps, 'https://maps.app.goo.gl/MyKhanhDemo123');
    assert.equal(ticketsRes.items[0].kdl_diachi, '335 Lộ Vòng Cung');
    assert.ok(!('kdl_ma' in ticketsRes.items[0]));
    assert.ok(!('dc_ma' in ticketsRes.items[0]));

    lookupModel.listKdl = async () => [
      {
        kdl_ma: 'KDL000001',
        kdl_ten: 'Làng Du lịch Mỹ Khánh',
        kdl_email: 'mykhanh@dulich.vn',
        kdl_danhgia: '4.80',
        kdl_theodoi: 25,
        dc_mota: '335 Lộ Vòng Cung',
        dc_gps: 'https://maps.app.goo.gl/MyKhanhDemo123',
        xa_ten: 'Mỹ Khánh',
        th_ten: 'Cần Thơ',
        so_don: 5,
        so_su_co: 0,
      },
    ];
    lookupModel.countKdl = async () => 1;

    const lookupRes = await lookupService.listKdl({});
    assert.equal(lookupRes.items.length, 1);
    assert.equal(lookupRes.items[0].dc_gps, 'https://maps.app.goo.gl/MyKhanhDemo123');
    assert.ok(!('kdl_ma' in lookupRes.items[0]));
  } finally {
    ticketModel.listTicketsByCustomer = origListTickets;
    lookupModel.listKdl = origListKdl;
    lookupModel.countKdl = origCountKdl;
  }
});
