import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { ItineraryPickerFields, QuickPickSummary } from './ItineraryPickerFields';
import { useKhItinerary } from '../../hooks/useKhItinerary';
import { useItineraryProductOptions } from '../../hooks/useItineraryProductOptions';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';
import { resolveQuickPickTime } from '../../utils/priceScheduleUtils';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

function buildQuickInfo(data, initial) {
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

/** Modal "Thêm vào lịch trình" nhúng ở trang chi tiết DV/DTQ của KH. */
export function AddToItineraryModal({ open, onClose, loai, productSlug, data, onAdded, initial = null }) {
  const { khSession } = useAuth();
  const toast = useToast();
  const { itineraries, busy, create, addItem } = useKhItinerary({
    enabled: open && Boolean(khSession?.token),
  });
  const options = useItineraryProductOptions({ open, data, initial });
  const isQuick = Boolean(initial);
  const quickInfo = useMemo(() => buildQuickInfo(data, initial), [data, initial]);
  const [ltToken, setLtToken] = useState('__new');
  const [newName, setNewName] = useState('');
  const [soluong, setSoluong] = useState(1);
  const [ghichu, setGhichu] = useState('');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const ltTouchedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    ltTouchedRef.current = false;
    setLtToken('__new');
    setNewName('');
    setSoluong(1);
    setGhichu('');
    setErrMsg('');
  }, [open]);

  useEffect(() => {
    if (!open || ltTouchedRef.current || itineraries.length === 0) return;
    setLtToken((current) => (current === '__new' ? itineraries[0].lt_token : current));
  }, [open, itineraries]);

  const quickReady = isQuick
    ? Boolean(
        initial?.dtvMa &&
          initial?.kgpvkdlMa &&
          initial?.ngay &&
          quickInfo?.kg &&
          quickInfo.conLai > 0 &&
          quickInfo.donGia !== null &&
          quickInfo.donGia !== undefined
      )
    : Boolean(options.dtvMa && options.kgpMa && options.ngay && options.gio);

  const submit = async (event) => {
    event.preventDefault();
    setErrMsg('');
    const qty = Number(soluong);
    let payload;
    if (isQuick) {
      if (!quickReady) {
        setErrMsg('Vé này chưa có đủ thông tin giá, khung giờ hoặc đã hết vé.');
        return;
      }
      if (!Number.isInteger(qty) || qty <= 0) {
        setErrMsg('Số lượng vé phải là số nguyên lớn hơn 0');
        return;
      }
      if (qty > quickInfo.conLai) {
        setErrMsg(`Không đủ vé cho ngày này (chỉ còn ${quickInfo.conLai} vé)`);
        return;
      }
      const gio = resolveQuickPickTime(
        {
          breakdown: { hasPrice: true },
          stock: { ton: quickInfo.conLai },
          date: { iso: initial.ngay },
          kg: quickInfo.kg,
        },
        new Date()
      );
      if (!gio) {
        setErrMsg('Ca phục vụ của ngày này đã kết thúc hoặc không còn vé, vui lòng chọn ô vé khác.');
        return;
      }
      payload = {
        dtv_ma: initial.dtvMa,
        kgpvkdl_ma: initial.kgpvkdlMa,
        thoidiemdukien: `${initial.ngay}T${gio}`,
        soluong: qty,
        ghichu: ghichu.trim() || null,
      };
    } else {
      payload = {
        dtv_ma: options.dtvMa,
        kgpvkdl_ma: options.kgpMa,
        thoidiemdukien: `${options.ngay}T${options.gio}`,
        soluong: qty,
        ghichu: ghichu.trim() || null,
      };
    }
    setSaving(true);
    try {
      let target = ltToken;
      if (target === '__new') {
        const created = await create({ lt_ten: (newName || 'Lịch trình mới').trim(), lt_mota: null });
        target = created?.lt_token;
      }
      await addItem(target, loai, productSlug, payload);
      toast.success('Đã thêm vào lịch trình');
      onAdded?.();
      onClose?.();
    } catch (err) {
      setErrMsg(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title="Thêm vào lịch trình" onClose={onClose} maxWidth="max-w-lg">
      {!khSession ? (
        <div className="space-y-4 text-sm text-slate-600">
          <p>Vui lòng đăng nhập tài khoản Khách hàng để lưu sản phẩm vào lịch trình chuyến đi.</p>
          <Link
            to={ROUTES.KH_LOGIN}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Đăng nhập ngay
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          {isQuick && <QuickPickSummary quick={quickInfo} soluong={soluong} />}

          <div className="grid gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Lịch trình</label>
            <select
              className={field}
              value={ltToken}
              onChange={(e) => {
                ltTouchedRef.current = true;
                setLtToken(e.target.value);
              }}
            >
              {itineraries.map((lt) => (
                <option key={lt.lt_token} value={lt.lt_token}>
                  {lt.lt_ten} ({lt.so_luong} mục)
                </option>
              ))}
              <option value="__new">+ Tạo lịch trình mới</option>
            </select>
            {ltToken === '__new' && (
              <input
                className={field}
                value={newName}
                onChange={(e) => {
                  ltTouchedRef.current = true;
                  setNewName(e.target.value);
                }}
                maxLength={100}
                placeholder="Tên lịch trình mới (VD: Đà Lạt 3N2Đ)"
              />
            )}
          </div>

          {isQuick ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Số lượng vé</label>
              <input
                type="number"
                min={1}
                max={Math.max(1, quickInfo?.conLai || 1)}
                className={field}
                value={soluong}
                onChange={(e) => setSoluong(e.target.value)}
                required
              />
            </div>
          ) : (
            <ItineraryPickerFields
              {...options}
              soluong={soluong}
              setSoluong={setSoluong}
            />
          )}

          <div className="grid gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Ghi chú (tùy chọn)</label>
            <textarea
              className={`${field} min-h-[64px]`}
              value={ghichu}
              maxLength={500}
              onChange={(e) => setGhichu(e.target.value)}
              placeholder="VD: Đoàn có trẻ nhỏ, cần hỗ trợ thêm..."
            />
          </div>

          {errMsg && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{errMsg}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || busy || !quickReady}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
              Thêm vào lịch trình
            </button>
          </div>
        </form>
      )}
    </CenterModal>
  );
}
