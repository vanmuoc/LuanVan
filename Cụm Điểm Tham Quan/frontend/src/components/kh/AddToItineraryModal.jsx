import { useEffect, useMemo, useRef, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { AddToItineraryForm } from './AddToItineraryForm';
import { AddToItineraryLoginPrompt } from './AddToItineraryLoginPrompt';
import { useKhItinerary } from '../../hooks/useKhItinerary';
import { useItineraryProductOptions } from '../../hooks/useItineraryProductOptions';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { resolveQuickPickTime } from '../../utils/priceScheduleUtils';
import { buildQuickInfo, isQuickPickReady } from '../../utils/itineraryQuickPick';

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
    ? isQuickPickReady(initial, quickInfo)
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

  const touchLt = (setter) => (value) => {
    ltTouchedRef.current = true;
    setter(value);
  };

  return (
    <CenterModal open={open} title="Thêm vào lịch trình" onClose={onClose} maxWidth="max-w-lg">
      {!khSession ? (
        <AddToItineraryLoginPrompt />
      ) : (
        <AddToItineraryForm
          isQuick={isQuick}
          quickInfo={quickInfo}
          soluong={soluong}
          setSoluong={setSoluong}
          options={options}
          itineraries={itineraries}
          ltToken={ltToken}
          onLtTokenChange={touchLt(setLtToken)}
          newName={newName}
          onNewNameChange={touchLt(setNewName)}
          ghichu={ghichu}
          setGhichu={setGhichu}
          errMsg={errMsg}
          saving={saving}
          busy={busy}
          quickReady={quickReady}
          onSubmit={submit}
          onCancel={onClose}
        />
      )}
    </CenterModal>
  );
}
