const albumModel = require('../../models/common/publicAlbumModel');

/** Gom ảnh album theo mã sản phẩm, giữ đúng thứ tự `thutu`. */
function groupByMa(list) {
  return (list || []).reduce((map, row) => {
    (map[row.ma] = map[row.ma] || []).push({ link: row.link, thutu: row.thutu });
    return map;
  }, {});
}

async function attach(rows, key, loader) {
  const list = rows || [];
  if (list.length === 0) return list;
  const map = groupByMa(await loader(list.map((row) => row[key])));
  return list.map((row) => ({ ...row, hinh_anh: map[row[key]] || [] }));
}

/** Gắn album ảnh (tối đa 5 ảnh/sản phẩm) cho thẻ Dịch vụ / Điểm tham quan. */
const attachDichVu = (rows) => attach(rows, 'dvkdl_ma', albumModel.listAnhDichVuTheoMa);
const attachDiemThamQuan = (rows) => attach(rows, 'dtq_ma', albumModel.listAnhDiemThamQuanTheoMa);

module.exports = { groupByMa, attachDichVu, attachDiemThamQuan };
