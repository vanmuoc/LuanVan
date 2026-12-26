import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { ItineraryPickerFields } from './ItineraryPickerFields';
import { useKhItinerary } from '../../hooks/useKhItinerary';
import { useItineraryProductOptions } from '../../hooks/useItineraryProductOptions';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

/** Modal "Thêm vào lịch trình" nhúng ở trang chi tiết DV/DTQ của KH. */
export function AddToItineraryModal({ open, onClose, loai, productSlug, data, onAdded }) {
  const { khSession } = useAuth();
  const toast = useToast();
  const { itineraries, busy, create, addItem } = useKhItinerary({
    enabled: open && Boolean(khSession?.token),
  });
  const options = useItineraryProductOptions({ open, data });
  const [ltToken, setLtToken] = useState('__new');
  const [newName, setNewName] = useState('');
  const [soluong, setSoluong] = useState(1);
  const [ghichu, setGhichu] = useState('');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setLtToken(itineraries[0]?.lt_token || '__new');
    setNewName('');
    setSoluong(1);
    setGhichu('');
    setErrMsg('');
  }, [open, itineraries]);

  const submit = async (event) => {
    event.preventDefault();
    setErrMsg('');
    setSaving(true);
    try {
      let target = ltToken;
      if (target === '__new') {
        const created = await create({ lt_ten: (newName || 'Lịch trình mới').trim(), lt_mota: null });
        target = created?.lt_token;
      }
      await addItem(target, loai, productSlug, {
        dtv_ma: options.dtvMa,
        kgpvkdl_ma: options.kgpMa,
        thoidiemdukien: `${options.ngay}T${options.gio}`,
        soluong: Number(soluong),
        ghichu: ghichu.trim() || null,
      });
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
          <div className="grid gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Lịch trình</label>
            <select className={field} value={ltToken} onChange={(e) => setLtToken(e.target.value)}>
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
                onChange={(e) => setNewName(e.target.value)}
                maxLength={100}
                placeholder="Tên lịch trình mới (VD: Đà Lạt 3N2Đ)"
              />
            )}
          </div>

          <ItineraryPickerFields
            {...options}
            soluong={soluong}
            setSoluong={setSoluong}
          />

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
              disabled={saving || busy || !options.dtvMa || !options.kgpMa || !options.ngay || !options.gio}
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
