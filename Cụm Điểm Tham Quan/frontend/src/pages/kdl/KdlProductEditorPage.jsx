import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, Eye, PenSquare } from 'lucide-react';
import { useKdlDichVu } from '../../hooks/useKdlDichVu';
import { useKdlDtq } from '../../hooks/useKdlDtq';
import { useKdlPhiHuy } from '../../hooks/useKdlConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ProductEditorForm } from '../../components/kdl/ProductEditorForm';
import { ProductEditorActionBar } from '../../components/kdl/ProductEditorActionBar';
import { ProductLivePreview } from '../../components/kdl/ProductLivePreview';
import { buildBaselinePrices, buildProductForm, buildProductPayload } from '../../utils/kdlProductForm';

function useFileUrls(files) {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  return urls;
}

function KdlProductEditorShell({ kind, api }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { kdlSession } = useAuth();
  const phiHuy = useKdlPhiHuy();
  const isDv = kind === 'dv';
  const label = isDv ? 'dịch vụ' : 'điểm tham quan';
  const listRoute = isDv ? ROUTES.KDL_DICH_VU : ROUTES.KDL_DIEM_THAM_QUAN;
  const editBase = isDv ? ROUTES.KDL_DICH_VU : ROUTES.KDL_DIEM_THAM_QUAN;

  const [item, setItem] = useState(null);
  const [form, setForm] = useState(() => buildProductForm(kind, null));
  const [priceValues, setPriceValues] = useState({});
  const [priceBaseline, setPriceBaseline] = useState({});
  const [pendingImages, setPendingImages] = useState([]);
  const [pendingVideos, setPendingVideos] = useState([]);
  const [pageLoading, setPageLoading] = useState(Boolean(id));
  const [pageError, setPageError] = useState('');
  const [savingMode, setSavingMode] = useState('');
  const [mobileTab, setMobileTab] = useState('edit');
  const [confirmInfoOpen, setConfirmInfoOpen] = useState(false);
  const formSnapshotRef = useRef(JSON.stringify(buildProductForm(kind, null)));

  const pendingImageUrls = useFileUrls(pendingImages);
  const pendingVideoUrls = useFileUrls(pendingVideos);

  useEffect(() => {
    api.loadOptions().catch((err) => toast.error(toApiError(err).message));
  }, [api.loadOptions, toast]);

  useEffect(() => {
    let active = true;
    if (!id) {
      const empty = buildProductForm(kind, null);
      setItem(null); setForm(empty); formSnapshotRef.current = JSON.stringify(empty);
      setPriceValues({}); setPriceBaseline({}); setPendingImages([]); setPendingVideos([]);
      setPageLoading(false); setPageError('');
      return () => { active = false; };
    }
    setPageLoading(true);
    setPageError('');
    api.loadDetail(id)
      .then((data) => {
        if (!active) return;
        const initForm = buildProductForm(kind, data);
        const basePrices = buildBaselinePrices(data);
        setItem(data);
        setForm(initForm);
        formSnapshotRef.current = JSON.stringify(initForm);
        setPriceValues({ ...basePrices });
        setPriceBaseline(basePrices);
      })
      .catch((err) => { if (active) setPageError(toApiError(err).message); })
      .finally(() => { if (active) setPageLoading(false); });
    return () => { active = false; };
  }, [id, kind, api.loadDetail]);

  const feePct = useMemo(() => {
    const found = (api.options?.nganh || []).find((x) => x.ndv_ma === form.nganh);
    return found?.pcks_phantram_hien_hanh ?? 0;
  }, [api.options?.nganh, form.nganh]);

  const selectedShifts = useMemo(
    () => (api.options?.khung_gio || []).filter((kg) => form.kg.includes(kg.kgpvkdl_ma)),
    [api.options?.khung_gio, form.kg]
  );

  const handleSetPendingCover = (idx) => {
    if (idx <= 0 || idx >= pendingImages.length) return;
    const next = [...pendingImages];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    setPendingImages(next);
  };

  const handleAddMedia = async (ma, payload) => {
    const updated = await api.addMedia(ma, payload);
    setItem(updated);
  };

  const handleRemoveMedia = async (ma, mediaKind, itemMa) => {
    const msg = await api.removeMedia(ma, mediaKind, itemMa);
    const updated = await api.loadDetail(ma);
    setItem(updated);
    toast.success(msg || 'Đã xóa media');
  };

  const changedPrices = useMemo(
    () => Object.entries(priceValues).filter(([k, v]) => {
      const clean = String(v ?? '').trim();
      const [dtvMa, kgMa] = k.split('|');
      return dtvMa && form.kg.includes(kgMa) && clean !== '' && clean !== (priceBaseline[k] ?? '');
    }),
    [priceValues, priceBaseline, form.kg]
  );
  const infoDirty = JSON.stringify(form) !== formSnapshotRef.current;
  const canSubmit = !id || ['CHUA_GUI_DUYET', 'DA_TU_CHOI'].includes(item?.ttduyet_ma);

  const applyPriceChanges = async (ma) => {
    for (const [k, v] of changedPrices) {
      const [dtv_ma, kgpvkdl_ma] = k.split('|');
      await api.addGia(ma, { dtv_ma, kgpvkdl_ma, gia: String(v).trim() });
    }
    if (changedPrices.length > 0) {
      const refreshed = await api.loadDetail(ma);
      const nextBase = buildBaselinePrices(refreshed);
      setItem(refreshed);
      setPriceBaseline(nextBase);
      setPriceValues({ ...nextBase });
    }
  };

  const handleSavePrices = async () => {
    if (!id) {
      toast.error(`Vui lòng lưu ${label} trước khi lưu giá`);
      return;
    }
    if (!changedPrices.length) {
      toast.error('Chưa có mức giá nào thay đổi');
      return;
    }
    setSavingMode('price');
    try {
      await applyPriceChanges(id);
      toast.success('Đã cập nhật giá — khách thấy ngay, không cần duyệt lại');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingMode('');
    }
  };

  const handleSave = async (submitAfter = false) => {
    const formEl = document.getElementById('kdl-product-editor-form');
    if (formEl && !formEl.reportValidity()) return;

    const infoDirtyNow = !id || infoDirty;
    setSavingMode(submitAfter ? 'submit' : 'draft');
    let savedMa = id || null;
    try {
      const base = buildProductPayload(kind, form);
      if (!savedMa) {
        const created = await api.create({ ...base, images: pendingImages, videos: pendingVideos });
        savedMa = created?.[isDv ? 'dvkdl_ma' : 'dtq_ma'];
        setItem(created);
        setPendingImages([]);
        setPendingVideos([]);
        formSnapshotRef.current = JSON.stringify(form);
      } else if (infoDirtyNow) {
        const updated = await api.update(savedMa, base);
        setItem(updated);
        formSnapshotRef.current = JSON.stringify(form);
      }

      await applyPriceChanges(savedMa);

      if (!submitAfter) {
        const onlyPrice = Boolean(id) && !infoDirtyNow;
        toast.success(onlyPrice
          ? 'Đã cập nhật giá — khách thấy ngay, không cần duyệt lại'
          : `Đã lưu thay đổi ${label}`);
        navigate(listRoute);
        return;
      }

      try {
        const res = await api.submitForReview(savedMa);
        toast.success(res?.message || `Đã gửi duyệt ${label}`);
        navigate(listRoute);
      } catch (submitErr) {
        toast.error(toApiError(submitErr).message);
        if (!id && savedMa) navigate(`${editBase}/${encodeURIComponent(savedMa)}/chinh-sua`, { replace: true });
      }
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingMode('');
    }
  };

  const requestSaveInfo = () => {
    if (item?.ttduyet_ma === 'DA_DUYET') {
      setConfirmInfoOpen(true);
      return;
    }
    handleSave(false);
  };

  if (pageLoading || (!api.options && api.optionsLoading)) return <PageSkeleton rows={6} />;
  if (pageError) return <ErrorState message={pageError} onRetry={() => navigate(listRoute)} />;

  const isApproved = item?.ttduyet_ma === 'DA_DUYET';
  const busy = Boolean(savingMode);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link to={listRoute} className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand-700">
            <ChevronLeft className="w-4 h-4" /> Quay lại danh sách {label}
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {id ? `Chỉnh sửa ${label}` : `Thêm ${label} mới`}
          </h1>
        </div>
        <div className="inline-flex xl:hidden bg-slate-100 p-1 rounded-xl">
          <button type="button" onClick={() => setMobileTab('edit')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${mobileTab === 'edit' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <PenSquare className="w-3.5 h-3.5" /> Soạn thảo
          </button>
          <button type="button" onClick={() => setMobileTab('preview')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${mobileTab === 'preview' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <Eye className="w-3.5 h-3.5" /> Xem trước
          </button>
        </div>
      </div>

      {isApproved && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Sản phẩm đang <strong>Đã duyệt</strong>. Bấm <strong>Lưu giá ngay</strong> để áp dụng bảng giá mới cho khách ngay mà không cần Sàn duyệt lại. Nếu sửa thông tin/ảnh/video/khung giờ, sản phẩm sẽ cần duyệt lại và tạm ẩn.</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-5 items-start">
        <form id="kdl-product-editor-form" onSubmit={(e) => { e.preventDefault(); handleSave(false); }} className={mobileTab === 'edit' ? 'block' : 'hidden xl:block'}>
          <ProductEditorForm
            kind={kind} ma={id || ''} item={item} form={form} options={api.options} feePct={feePct}
            pendingImages={pendingImages} pendingImageUrls={pendingImageUrls} pendingVideos={pendingVideos}
            priceValues={priceValues} priceBaseline={priceBaseline} selectedShifts={selectedShifts}
            onFormChange={setForm}
            onPendingChange={(imgs, vids) => { setPendingImages(imgs); setPendingVideos(vids); }}
            onSetPendingCover={handleSetPendingCover}
            onAddMedia={handleAddMedia}
            onRemoveMedia={handleRemoveMedia}
            onPriceChange={(k, v) => setPriceValues((prev) => ({ ...prev, [k]: v }))}
          />
        </form>

        <div className={`${mobileTab === 'preview' ? 'block' : 'hidden xl:block'} xl:sticky xl:top-4`}>
          <ProductLivePreview
            kind={kind} form={form} item={item} options={api.options}
            kdlProfile={kdlSession?.profile} feePct={feePct} cancelPolicy={phiHuy.current}
            pendingImageUrls={pendingImageUrls} pendingVideoFiles={pendingVideos} pendingVideoUrls={pendingVideoUrls}
            priceValues={priceValues}
          />
        </div>
      </div>

      <ProductEditorActionBar
        listRoute={listRoute} label={label} hasId={Boolean(id)} changedPricesCount={changedPrices.length}
        isApproved={isApproved} infoDirty={infoDirty} canSubmit={canSubmit} busy={busy} savingMode={savingMode}
        confirmOpen={confirmInfoOpen} onSavePrices={handleSavePrices} onRequestSaveInfo={requestSaveInfo}
        onSubmitReview={() => handleSave(true)} onCancelConfirm={() => setConfirmInfoOpen(false)}
        onConfirmSaveInfo={() => { setConfirmInfoOpen(false); handleSave(false); }}
      />
    </div>
  );
}

export function KdlDichVuEditorPage() {
  const api = useKdlDichVu({ skipList: true });
  return <KdlProductEditorShell kind="dv" api={api} />;
}

export function KdlDtqEditorPage() {
  const api = useKdlDtq({ skipList: true });
  return <KdlProductEditorShell kind="dtq" api={api} />;
}

export default KdlProductEditorShell;
