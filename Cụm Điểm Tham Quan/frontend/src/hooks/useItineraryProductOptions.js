import { useEffect, useMemo, useRef, useState } from 'react';

const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

function uniqBy(list, key) {
  const seen = new Set();
  return list.filter((item) => {
    if (seen.has(item[key])) return false;
    seen.add(item[key]);
    return true;
  });
}

/**
 * Suy ra đối tượng vé / khung giờ / ngày còn vé từ dữ liệu chi tiết công khai của DV hoặc DTQ.
 * `initial` (tùy chọn) điền sẵn vé được chọn từ ô bảng giá khi mở modal.
 */
export function useItineraryProductOptions({ open, data, initial = null }) {
  const [dtvMa, setDtvMa] = useState('');
  const [kgpMa, setKgpMa] = useState('');
  const [ngay, setNgay] = useState('');
  const [gio, setGio] = useState('08:00');

  const bangGia = useMemo(() => data?.bang_gia || [], [data]);
  const khungGio = useMemo(() => data?.khung_gio || [], [data]);
  const tonNgay = useMemo(() => data?.ton_ngay || [], [data]);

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

  const openedRef = useRef(false);
  useEffect(() => {
    const wasOpen = openedRef.current;
    openedRef.current = open;
    if (!open) return;
    const fresh = !wasOpen;
    const today = todayVN();

    const pickDtv = fresh ? initial?.dtvMa : dtvMa;
    const nextDtv =
      (pickDtv && dtvOptions.some((o) => o.ma === pickDtv) ? pickDtv : '') ||
      dtvOptions[0]?.ma ||
      '';

    const kgpList = khungGio.filter((g) =>
      bangGia.some((b) => b.dtv_ma === nextDtv && b.kgpvkdl_ma === g.ma)
    );
    const pickKgp = fresh ? initial?.kgpvkdlMa : kgpMa;
    const nextKgp =
      (pickKgp && kgpList.some((g) => g.ma === pickKgp) ? pickKgp : '') ||
      kgpList[0]?.ma ||
      '';

    const ngayList = tonNgay
      .filter((t) => t.dtv_ma === nextDtv && t.kgpvkdl_ma === nextKgp)
      .filter((t) => Number(t.soluongton) > 0 && String(t.ngay) >= today)
      .map((t) => String(t.ngay))
      .sort((a, b) => a.localeCompare(b));
    const pickNgay = fresh ? initial?.ngay : ngay;
    const nextNgay =
      (pickNgay && ngayList.includes(String(pickNgay)) ? String(pickNgay) : '') ||
      ngayList[0] ||
      '';

    if (nextDtv !== dtvMa) setDtvMa(nextDtv);
    if (nextKgp !== kgpMa) setKgpMa(nextKgp);
    if (nextNgay !== ngay) setNgay(nextNgay);

    const chosenKgp = kgpList.find((g) => g.ma === nextKgp);
    const shiftStart = String(chosenKgp?.batdau || '08:00').slice(0, 5);
    if (fresh) setGio(initial?.gio || shiftStart);
    else if (nextKgp !== kgpMa) setGio(shiftStart);
  }, [open, initial, dtvOptions, khungGio, bangGia, tonNgay, dtvMa, kgpMa, ngay]);

  const conLai = ngayOptions.find((o) => o.ngay === ngay)?.con ?? 0;
  const donGia = bangGia.find((b) => b.dtv_ma === dtvMa && b.kgpvkdl_ma === kgpMa)?.gia;

  return {
    bangGia, dtvOptions, kgpOptions, ngayOptions, conLai, donGia,
    dtvMa, setDtvMa, kgpMa, setKgpMa, ngay, setNgay, gio, setGio,
  };
}
