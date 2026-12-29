/**
 * Script nạp dữ liệu tĩnh (5 bảng STATIC_SEED), danh mục Ngân hàng VietQR,
 * Đối tượng vé, tài khoản Admin Sàn mặc định và tùy chọn dữ liệu mẫu (--demo).
 * Chỉ chạy DML (INSERT ... ON CONFLICT), tuyệt đối KHÔNG chạy DDL.
 */
const bcrypt = require('bcryptjs');
const db = require('../../src/config/db');
const { withTransaction } = require('../../src/shared/utils/tx');
const {
  TRANG_THAI_DUYET,
  TRANG_THAI_DON,
  PHUONG_THUC_THANH_TOAN,
  TINH_XA,
  NGAN_HANG_VIETQR,
  DOI_TUONG_VE,
} = require('./staticData');

async function seedStaticAndAdmin(client) {
  for (const row of TRANG_THAI_DUYET) {
    await client.query(
      `INSERT INTO trangthaiduyet (ttduyet_ma, ttduyet_ten)
       VALUES ($1, $2)
       ON CONFLICT (ttduyet_ma) DO UPDATE SET ttduyet_ten = EXCLUDED.ttduyet_ten`,
      [row.ttduyet_ma, row.ttduyet_ten]
    );
  }

  for (const row of TRANG_THAI_DON) {
    await client.query(
      `INSERT INTO trangthaidon (ttd_ma, ttd_ten, ttd_mota)
       VALUES ($1, $2, $3)
       ON CONFLICT (ttd_ma) DO UPDATE SET ttd_ten = EXCLUDED.ttd_ten, ttd_mota = EXCLUDED.ttd_mota`,
      [row.ttd_ma, row.ttd_ten, row.ttd_mota]
    );
  }

  for (const row of PHUONG_THUC_THANH_TOAN) {
    await client.query(
      `INSERT INTO phuongthucthanhtoan (pttt_ma, pttt_ten)
       VALUES ($1, $2)
       ON CONFLICT (pttt_ma) DO UPDATE SET pttt_ten = EXCLUDED.pttt_ten`,
      [row.pttt_ma, row.pttt_ten]
    );
  }

  for (const tinh of TINH_XA) {
    await client.query(
      `INSERT INTO tinh (th_ma, th_ten, th_gps)
       VALUES ($1, $2, $3)
       ON CONFLICT (th_ma) DO UPDATE SET th_ten = EXCLUDED.th_ten, th_gps = EXCLUDED.th_gps`,
      [tinh.th_ma, tinh.th_ten, tinh.th_gps]
    );
    for (const xa of tinh.xa) {
      await client.query(
        `INSERT INTO xa (xa_ma, xa_ten, xa_gps, th_ma)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (xa_ma) DO UPDATE SET xa_ten = EXCLUDED.xa_ten, xa_gps = EXCLUDED.xa_gps, th_ma = EXCLUDED.th_ma`,
        [xa.xa_ma, xa.xa_ten, xa.xa_gps, tinh.th_ma]
      );
    }
  }

  for (const nhg of NGAN_HANG_VIETQR) {
    await client.query(
      `INSERT INTO nganhang (nhg_ma, nhg_ten, nhg_logo, nhg_bin)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (nhg_ma) DO UPDATE
       SET nhg_ten = EXCLUDED.nhg_ten, nhg_logo = EXCLUDED.nhg_logo, nhg_bin = EXCLUDED.nhg_bin`,
      [nhg.nhg_ma, nhg.nhg_ten, nhg.nhg_logo, nhg.nhg_bin]
    );
  }

  for (const dtv of DOI_TUONG_VE) {
    await client.query(
      `INSERT INTO doi_tuong_ve (dtv_ma, dtv_ten, dtv_mota)
       VALUES ($1, $2, $3)
       ON CONFLICT (dtv_ma) DO UPDATE
       SET dtv_ten = EXCLUDED.dtv_ten, dtv_mota = EXCLUDED.dtv_mota`,
      [dtv.dtv_ma, dtv.dtv_ten, dtv.dtv_mota]
    );
  }

  // Tài khoản Admin Sàn mặc định: admin@dulichsan.vn / Admin1234
  const adminHash = await bcrypt.hash('Admin1234', 10);
  await client.query(
    `INSERT INTO santhuongmaidientudulich (stmdtdl_ma, stmdtdl_ten, stmdtdl_sdt, stmdtdl_email, stmdtdl_hashpass)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (stmdtdl_ma) DO NOTHING`,
    ['SAN000001', 'Sàn TMĐT Du lịch Cụm Điểm Tham Quan', '0901234567', 'admin@dulichsan.vn', adminHash]
  );

  await client.query(
    `INSERT INTO thongtinnhantien_stmdtdl (
       ttnt_stmdtdl_sotaikhoan, ttnt_stmdtdl_tentaikhoan, ttnt_stmdtdl_macdinh,
       ttnt_stmdtdl_webhook_token, ttnt_stmdtdl_webhook_secret, ttnt_stmdtdl_thoidiemluusecret,
       nhg_ma, stmdtdl_ma
     )
     VALUES ($1, $2, TRUE, $3, $4, NOW(), $5, $6)
     ON CONFLICT (nhg_ma, stmdtdl_ma, ttnt_stmdtdl_sotaikhoan) DO NOTHING`,
    ['0123456789999', 'SAN TMDT DU LICH VIET NAM', 'SAN_DEMO_WEBHOOK_01', 'sepay_san_demo_secret_2026', 'NHG000002', 'SAN000001']
  );
}

async function seedDemoAccounts(client) {
  const kdlHash = await bcrypt.hash('Kdl12345', 10);
  const khHash = await bcrypt.hash('Khach1234', 10);

  // 1. Demo Khu du lịch Sinh thái Mỹ Khánh (Cần Thơ): mykhanh@dulich.vn / Kdl12345
  await client.query(
    `INSERT INTO dia_chi (dc_ma, dc_mota, dc_gps, xa_ma)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (dc_ma) DO NOTHING`,
    ['DC000001', '335 Lộ Vòng Cung, Ấp Nhơn Mỹ', 'https://www.google.com/maps?q=10.0082,105.7163', 'XA1001']
  );

  await client.query(
    `INSERT INTO khudulich (
       kdl_ma, kdl_ten, kdl_mota, kdl_hinhanh, kdl_email, kdl_hashpass, kdl_danhgia, kdl_theodoi, dc_ma
     )
     VALUES ($1, $2, $3, $4, $5, $6, 0.00, 0, $7)
     ON CONFLICT (kdl_ma) DO NOTHING`,
    [
      'KDL000001',
      'Làng Du lịch Sinh thái Mỹ Khánh',
      'Quần thể du lịch sinh thái miệt vườn sông nước Cần Thơ với vườn trái cây, ẩm thực Nam Bộ và trò chơi dân gian.',
      'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=80',
      'mykhanh@dulich.vn',
      kdlHash,
      'DC000001',
    ]
  );

  await client.query(
    `INSERT INTO hinhanhgioithieukdl (hsgtkdl_ma, hsgtkdl_ten, hsgtkdl_link, hsgtkdl_thutu, kdl_ma)
     VALUES ($1, $2, $3, 0, $4)
     ON CONFLICT (hsgtkdl_ma) DO NOTHING`,
    [
      'HSGTKDL000001',
      'Không gian miệt vườn sông nước Mỹ Khánh',
      'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=80',
      'KDL000001',
    ]
  );

  await client.query(
    `INSERT INTO thongtinnhantien_kdl (
       ttnt_kdl_sotaikhoan, ttnt_kdl_tenchutaikhoan, ttnt_kdl_macdinh,
       ttnt_kdl_webhook_token, ttnt_kdl_webhook_secret, ttnt_kdl_thoidiemluusecret,
       kdl_ma, nhg_ma
     )
     VALUES ($1, $2, TRUE, $3, $4, NOW(), $5, $6)
     ON CONFLICT (kdl_ma, nhg_ma, ttnt_kdl_sotaikhoan) DO NOTHING`,
    ['1903888999001', 'LANG DU LICH MY KHANH', 'KDL01_DEMO_WEBHOOK', 'sepay_kdl01_demo_secret_2026', 'KDL000001', 'NHG000001']
  );

  // 2. Demo Khách hàng: 0912345678 / Khach1234
  await client.query(
    `INSERT INTO khachhang (kh_ma, kh_ten, kh_gioitinh, kh_ngaysinh, kh_sdt, kh_email, kh_matkhau)
     VALUES ($1, $2, TRUE, '2002-05-15', $3, $4, $5)
     ON CONFLICT (kh_ma) DO NOTHING`,
    ['KH000001', 'Nguyễn Minh Khôi', '0912345678', 'minhkhoi@example.com', khHash]
  );

  await client.query(
    `INSERT INTO thongtinnhantien_kh (ttnt_kh_sotaikhoan, ttnt_kh_tenchutaikhoan, ttnt_kh_macdinh, kh_ma, nhg_ma)
     VALUES ($1, $2, TRUE, $3, $4)
     ON CONFLICT (kh_ma, nhg_ma, ttnt_kh_sotaikhoan) DO NOTHING`,
    ['9876543210', 'NGUYEN MINH KHOI', 'KH000001', 'NHG000002']
  );
}

async function main() {
  const isDemo = process.argv.includes('--demo');
  try {
    await withTransaction(async (client) => {
      await seedStaticAndAdmin(client);
      if (isDemo) {
        await seedDemoAccounts(client);
      }
    });
    console.log(
      `[SEED OK] Đã nạp 5 bảng tĩnh, 15 ngân hàng VietQR, 4 đối tượng vé, Admin Sàn${
        isDemo ? ' + tài khoản KDL & Khách hàng demo' : ''
      }.`
    );
  } finally {
    await db.end();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[SEED ERROR]', err.message);
    process.exit(1);
  });
}

module.exports = { seedStaticAndAdmin, seedDemoAccounts };
