import { useMemo } from 'react';
import { toApiError } from '../config/http';
import { buildBaselinePrices, buildProductForm, buildProductPayload, getShiftKey, serializeKhungGioPayload, validateShiftsClient } from '../utils/kdlProductForm';

const stripOps = (f) => JSON.stringify({ ...f, khung_gio: [], sove: '' });
const normShifts = (list = []) => JSON.stringify(serializeKhungGioPayload(list));
const normInt = (val) => String(val ?? '').trim();

export function useKdlProductEditorSave({
  kind, api, id, item, form, setForm, setItem, formSnapshotRef,
  priceValues, setPriceValues, priceBaseline, setPriceBaseline,
  pendingImages, pendingVideos, setPendingImages, setPendingVideos,
  toast, navigate, listRoute, editBase, label, isDv, setSavingMode, setConfirmInfoOpen,
}) {
  const baseForm = JSON.parse(formSnapshotRef.current || '{}');
  const contentDirty = stripOps(form) !== stripOps(baseForm);
  const shiftDirty = normShifts(form.khung_gio) !== normShifts(baseForm.khung_gio);
  const maxDirty = normInt(form.sove) !== normInt(baseForm.sove);
  const infoDirty = contentDirty || shiftDirty || maxDirty;
  const activeKeys = useMemo(() => new Set((form.khung_gio || []).filter((s) => s.kgpvkdl_trangthai !== false).map(getShiftKey)), [form.khung_gio]);
  const changedPrices = useMemo(() => Object.entries(priceValues).filter(([k, v]) => {
    const clean = String(v ?? '').trim();
    const [dtvMa, kgKey] = k.split('|');
    return dtvMa && activeKeys.has(kgKey) && clean !== '' && clean !== (priceBaseline[k] ?? '');
  }), [priceValues, priceBaseline, activeKeys]);

  const applyPriceChanges = async (ma, tempIdMap = {}) => {
    for (const [k, v] of changedPrices) {
      const [dtv_ma, rawKg] = k.split('|');
      await api.addGia(ma, { dtv_ma, kgpvkdl_ma: tempIdMap?.[rawKg] || rawKg, gia: String(v).trim() });
    }
    if (!changedPrices.length) return;
    const refreshed = await api.loadDetail(ma);
    const nextBase = buildBaselinePrices(refreshed);
    setItem(refreshed); setPriceBaseline(nextBase); setPriceValues({ ...nextBase });
  };

  const saveOpsOnly = async (ma) => {
    let nextBase = { ...JSON.parse(formSnapshotRef.current || '{}') };
    let updated = item;
    let tempIdMap = {};
    if (shiftDirty) {
      const errMsg = validateShiftsClient(form.khung_gio);
      if (errMsg) { toast.error(errMsg); return null; }
      updated = await api.updateKhungGio(ma, serializeKhungGioPayload(form.khung_gio));
      tempIdMap = updated?.temp_id_map || {};
      const syncedShifts = buildProductForm(kind, updated).khung_gio;
      nextBase = { ...nextBase, khung_gio: syncedShifts }; setForm((prev) => ({ ...prev, khung_gio: syncedShifts }));
    }
    if (maxDirty) {
      updated = await api.updateSoVeToiDa(ma, normInt(form.sove));
      nextBase = { ...nextBase, sove: normInt(form.sove) };
    }
    formSnapshotRef.current = JSON.stringify(nextBase); setItem(updated);
    return { updated, tempIdMap };
  };

  const handleSavePrices = async () => {
    if (!id) { toast.error(`Vui lòng lưu ${label} trước khi lưu giá`); return; }
    if (!changedPrices.length) { toast.error('Chưa có mức giá nào thay đổi'); return; }
    setSavingMode('price');
    try {
      let tempIdMap = {};
      if (shiftDirty || (maxDirty && !contentDirty)) {
        const ops = await saveOpsOnly(id);
        if (!ops) return;
        tempIdMap = ops.tempIdMap;
      }
      await applyPriceChanges(id, tempIdMap);
      toast.success('Đã cập nhật giá & khởi tạo tồn mặc định — khách thấy ngay, không cần duyệt lại');
    } catch (err) { toast.error(toApiError(err).message); } finally { setSavingMode(''); }
  };

  const handleSave = async (submitAfter = false) => {
    const formEl = document.getElementById('kdl-product-editor-form');
    if (formEl && !formEl.reportValidity()) return;
    const shiftErr = validateShiftsClient(form.khung_gio);
    if (shiftErr) { toast.error(shiftErr); return; }
    const payload = buildProductPayload(kind, form);
    setSavingMode(submitAfter ? 'submit' : 'draft');
    let savedMa = id || null;
    let tempIdMap = {};
    try {
      if (!savedMa) {
        const created = await api.create({ ...payload, images: pendingImages, videos: pendingVideos });
        savedMa = created?.[isDv ? 'dvkdl_ma' : 'dtq_ma'];
        tempIdMap = created?.temp_id_map || {};
        const synced = buildProductForm(kind, created);
        setItem(created); setForm(synced); setPendingImages([]); setPendingVideos([]); formSnapshotRef.current = JSON.stringify(synced);
      } else if (contentDirty) {
        const updated = await api.update(savedMa, payload);
        tempIdMap = updated?.temp_id_map || {};
        const synced = buildProductForm(kind, updated);
        setItem(updated); setForm(synced); formSnapshotRef.current = JSON.stringify(synced);
      } else if (shiftDirty || maxDirty) {
        const ops = await saveOpsOnly(savedMa);
        if (!ops) return;
        tempIdMap = ops.tempIdMap;
      }
      await applyPriceChanges(savedMa, tempIdMap);
      if (!submitAfter) {
        const opsOnly = Boolean(id) && !contentDirty && (shiftDirty || maxDirty);
        toast.success(opsOnly ? 'Đã cập nhật cấu hình vận hành — áp dụng ngay, không cần duyệt lại' : `Đã lưu thay đổi ${label}`);
        if (!opsOnly) navigate(listRoute);
        return;
      }
      const res = await api.submitForReview(savedMa);
      toast.success(res?.message || `Đã gửi duyệt ${label}`); navigate(listRoute);
    } catch (err) {
      toast.error(toApiError(err).message);
      if (submitAfter && !id && savedMa) navigate(`${editBase}/${encodeURIComponent(savedMa)}/chinh-sua`, { replace: true });
    } finally { setSavingMode(''); }
  };

  const requestSaveInfo = () => (item?.ttduyet_ma === 'DA_DUYET' && contentDirty ? setConfirmInfoOpen(true) : handleSave(false));
  return { contentDirty, shiftDirty, maxDirty, infoDirty, changedPrices, handleSavePrices, handleSave, requestSaveInfo };
}
