import { useEffect, useMemo, useState } from 'react';

const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

function uniqBy(list, key) {
  const seen = new Set();
  return list.filter((item) => {
    if (seen.has(item[key])) return false;
    seen.add(item[key]);
    return true;
  });
}

/** Suy ra đối tượng vé / khung giờ / ngày còn vé từ dữ liệu chi tiết công khai của DV hoặc DTQ. */
export function useItineraryProductOptions({ open, data }) {
  const [dtvMa, setDtvMa] = useState('');
  const [kgpMa, setKgpMa] = useState('');
  const [ngay, setNgay] = useState('');
  const [gio, setGio] = useState('08:00');

  const bangGia = data?.bang_gia || [];
  const khungGio = data?.khung_gio || [];
  const tonNgay = data?.ton_ngay || [];

  const dtvOptions = useMemo(
    () => uniqBy(bangGia.map((g) => ({ ma: g.dtv_ma, ten: g.dtv_ten })), 'ma'),
    [bangGia]
  );
  const kgpOptions = useMemo(
    () => khungGio.filter((g) => bangGia.some((b) => b.dtv_ma === dtvMa && b.kgpvkdl_ma === g.ma)),
    [khungGio, bangGia, dtvMa]
  );
  const ngayOptions = useMemo(() => {
    const today = todayVN();
    return tonNgay
      .filter((t) => t.dtv_ma === dtvMa && t.kgpvkdl_ma === kgpMa)
      .filter((t) => Number(t.soluongton) > 0 && String(t.ngay) >= today)
      .map((t) => ({ ngay: String(t.ngay), con: Number(t.soluongton) }))
      .sort((a, b) => a.ngay.localeCompare(b.ngay));
  }, [tonNgay, dtvMa, kgpMa]);

  useEffect(() => {
    if (!open) return;
    setDtvMa('');
    setKgpMa('');
    setNgay('');
  }, [open, data]);

  useEffect(() => {
    if (open && dtvOptions.length && !dtvOptions.some((o) => o.ma === dtvMa)) {
      setDtvMa(dtvOptions[0].ma);
    }
  }, [open, dtvOptions, dtvMa]);

  useEffect(() => {
    if (open && kgpOptions.length && !kgpOptions.some((o) => o.ma === kgpMa)) {
      setKgpMa(kgpOptions[0].ma);
      setGio(String(kgpOptions[0].batdau || '08:00').slice(0, 5));
    }
  }, [open, kgpOptions, kgpMa]);

  useEffect(() => {
    if (open && ngayOptions.length && !ngayOptions.some((o) => o.ngay === ngay)) {
      setNgay(ngayOptions[0].ngay);
    }
  }, [open, ngayOptions, ngay]);

  const conLai = ngayOptions.find((o) => o.ngay === ngay)?.con ?? 0;
  const donGia = bangGia.find((b) => b.dtv_ma === dtvMa && b.kgpvkdl_ma === kgpMa)?.gia;

  return {
    bangGia, dtvOptions, kgpOptions, ngayOptions, conLai, donGia,
    dtvMa, setDtvMa, kgpMa, setKgpMa, ngay, setNgay, gio, setGio,
  };
}
