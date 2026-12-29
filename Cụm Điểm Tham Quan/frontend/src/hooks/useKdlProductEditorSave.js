import { useMemo } from 'react';
import { toApiError } from '../config/http';
import { buildBaselinePrices, buildProductPayload } from '../utils/kdlProductForm';

const stripOps = (form) => JSON.stringify({ ...form, kg: [], sove: '' });
const normKg = (ids = []) => [...ids].sort().join('|');
const normInt = (val) => String(val ?? '').trim();
const pickActive = (ids, active) => (active ? ids.filter((x) => active.includes(x)) : ids);

/** Điều phối lưu sản phẩm: nội dung đi luồng duyệt; khung giờ, số vé tối đa và giá lưu ngay. */
export function useKdlProductEditorSave({
  kind, api, id, item, form, setForm, setItem, formSnapshotRef,
  priceValues, setPriceValues, priceBaseline, setPriceBaseline,
  pendingImages, pendingVideos, setPendingImages, setPendingVideos,
  activeShiftIds, toast, navigate, listRoute, editBase, label, isDv,
  setSavingMode, setConfirmInfoOpen,
}) {
  const baseForm = JSON.parse(formSnapshotRef.current || '{}');
  const contentDirty = stripOps(form) !== stripOps(baseForm);
  const shiftDirty = normKg(form.kg) !== normKg(baseForm.kg);
  const maxDirty = normInt(form.sove) !== normInt(baseForm.sove);
  const infoDirty = contentDirty || shiftDirty || maxDirty;
  const shiftIds = () => pickActive(form.kg, activeShiftIds);

  const changedPrices = useMemo(() => Object.entries(priceValues).filter(([k, v]) => {
    const clean = String(v ?? '').trim();
    const [dtvMa, kgMa] = k.split('|');
    return dtvMa && form.kg.includes(kgMa) && clean !== '' && clean !== (priceBaseline[k] ?? '');
  }), [priceValues, priceBaseline, form.kg]);

  const applyPriceChanges = async (ma) => {
    for (const [k, v] of changedPrices) {
      const [dtv_ma, kgpvkdl_ma] = k.split('|');
      await api.addGia(ma, { dtv_ma, kgpvkdl_ma, gia: String(v).trim() });
    }
    if (!changedPrices.length) return;
    const refreshed = await api.loadDetail(ma);
    const nextBase = buildBaselinePrices(refreshed);
    setItem(refreshed); setPriceBaseline(nextBase); setPriceValues({ ...nextBase });
  };

  const saveOpsOnly = async (ma) => {
    let nextBase = { ...JSON.parse(formSnapshotRef.current || '{}') };
    let updated = item;
    if (shiftDirty) {
      const kgIds = shiftIds();
      if (!kgIds.length) { toast.error('Vui lòng chọn ít nhất 1 khung giờ đang hoạt động'); return null; }
      updated = await api.updateKhungGio(ma, kgIds);
      nextBase = { ...nextBase, kg: kgIds };
      setForm((prev) => ({ ...prev, kg: kgIds }));
    }
    if (maxDirty) {
      updated = await api.updateSoVeToiDa(ma, normInt(form.sove));
      nextBase = { ...nextBase, sove: normInt(form.sove) };
    }
    formSnapshotRef.current = JSON.stringify(nextBase);
    setItem(updated);
    return updated;
  };

  const handleSavePrices = async () => {
    if (!id) { toast.error(`Vui lòng lưu ${label} trước khi lưu giá`); return; }
    if (!changedPrices.length) { toast.error('Chưa có mức giá nào thay đổi'); return; }
    setSavingMode('price');
    try {
      if ((shiftDirty || maxDirty) && !contentDirty && !(await saveOpsOnly(id))) return;
      await applyPriceChanges(id);
      toast.success('Đã cập nhật giá & khởi tạo tồn mặc định — khách thấy ngay, không cần duyệt lại');
    } catch (err) { toast.error(toApiError(err).message); }
    finally { setSavingMode(''); }
  };

  const handleSave = async (submitAfter = false) => {
    const formEl = document.getElementById('kdl-product-editor-form');
    if (formEl && !formEl.reportValidity()) return;
    const payload = { ...buildProductPayload(kind, form), kgpvkdl_ma: shiftIds() };
    setSavingMode(submitAfter ? 'submit' : 'draft');
    let savedMa = id || null;
    try {
      if (!savedMa) {
        const created = await api.create({ ...payload, images: pendingImages, videos: pendingVideos });
        savedMa = created?.[isDv ? 'dvkdl_ma' : 'dtq_ma'];
        setItem(created); setPendingImages([]); setPendingVideos([]);
        formSnapshotRef.current = JSON.stringify(form);
      } else if (contentDirty) {
        const updated = await api.update(savedMa, payload);
        setItem(updated); formSnapshotRef.current = JSON.stringify(form);
      } else if ((shiftDirty || maxDirty) && !(await saveOpsOnly(savedMa))) {
        return;
      }
      await applyPriceChanges(savedMa);
      if (!submitAfter) {
        const opsOnly = Boolean(id) && !contentDirty && (shiftDirty || maxDirty);
        const onlyPrice = Boolean(id) && !infoDirty;
        const msg = onlyPrice ? 'Đã cập nhật giá — khách thấy ngay, không cần duyệt lại'
          : opsOnly && maxDirty && !shiftDirty ? 'Đã cập nhật số vé tối đa — tồn vé từ nay về sau đã đồng bộ theo mức mới, không cần duyệt lại'
            : opsOnly && shiftDirty && !maxDirty ? 'Đã cập nhật khung giờ — khách thấy ngay, không cần duyệt lại'
              : opsOnly ? 'Đã cập nhật khung giờ & số vé tối đa — áp dụng ngay, không cần duyệt lại' : `Đã lưu thay đổi ${label}`;
        toast.success(msg);
        if (!opsOnly) navigate(listRoute);
        return;
      }
      try {
        const res = await api.submitForReview(savedMa);
        toast.success(res?.message || `Đã gửi duyệt ${label}`); navigate(listRoute);
      } catch (submitErr) {
        toast.error(toApiError(submitErr).message);
        if (!id && savedMa) navigate(`${editBase}/${encodeURIComponent(savedMa)}/chinh-sua`, { replace: true });
      }
    } catch (err) { toast.error(toApiError(err).message); }
    finally { setSavingMode(''); }
  };

  const requestSaveInfo = () => (item?.ttduyet_ma === 'DA_DUYET' && contentDirty ? setConfirmInfoOpen(true) : handleSave(false));
  return { contentDirty, shiftDirty, maxDirty, infoDirty, changedPrices, handleSavePrices, handleSave, requestSaveInfo };
}
