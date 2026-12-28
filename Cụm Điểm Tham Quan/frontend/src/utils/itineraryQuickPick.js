export function buildQuickInfo(data, initial) {
  if (!initial) return null;
  const bangGia = data?.bang_gia || [];
  const khungGio = data?.khung_gio || [];
  const tonNgay = data?.ton_ngay || [];
  const rate =
    bangGia.find((g) => g.dtv_ma === initial.dtvMa && g.kgpvkdl_ma === initial.kgpvkdlMa) || null;
  const kg = khungGio.find((g) => g.ma === initial.kgpvkdlMa) || null;
  const ton =
    tonNgay.find(
      (t) =>
        t.dtv_ma === initial.dtvMa &&
        t.kgpvkdl_ma === initial.kgpvkdlMa &&
        String(t.ngay).slice(0, 10) === String(initial.ngay)
    ) || null;
  return {
    productName: data?.dvkdl_ten || data?.dtq_ten || '',
    dtvTen: rate?.dtv_ten || '',
    kg: kg ? { ten: kg.ten, batdau: kg.batdau, ketthuc: kg.ketthuc } : null,
    ngay: initial.ngay,
    donGia: rate ? rate.gia : null,
    conLai: ton ? Number(ton.soluongton) : 0,
  };
}

export function isQuickPickReady(initial, quickInfo) {
  return Boolean(
    initial?.dtvMa &&
      initial?.kgpvkdlMa &&
      initial?.ngay &&
      quickInfo?.kg &&
      quickInfo.conLai > 0 &&
      quickInfo.donGia !== null &&
      quickInfo.donGia !== undefined
  );
}
