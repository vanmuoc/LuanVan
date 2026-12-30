import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, Eye, PenSquare } from 'lucide-react';
import { useKdlDichVu } from '../../hooks/useKdlDichVu';
import { useKdlDtq } from '../../hooks/useKdlDtq';
import { useKdlPhiHuy } from '../../hooks/useKdlConfig';
import { useKdlProductReadiness } from '../../hooks/useKdlProductReadiness';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ProductEditorForm } from '../../components/kdl/ProductEditorForm';
import { ProductEditorActionBar } from '../../components/kdl/ProductEditorActionBar';
import { ProductLivePreview } from '../../components/kdl/ProductLivePreview';
import { ProductReadinessBanner } from '../../components/kdl/ProductReadinessBanner';
import { ProductReadinessModal } from '../../components/kdl/ProductReadinessModal';
import { useKdlProductEditorSave } from '../../hooks/useKdlProductEditorSave';
import { buildBaselinePrices, buildProductForm, getShiftKey } from '../../utils/kdlProductForm';
import { buildLiveConditions, mergeConditions, summarizeConditions } from '../../utils/kdlReadiness';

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
  const { data: readinessData, loading: readinessLoading, check: checkReadiness } = useKdlProductReadiness();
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
  const [readinessOpen, setReadinessOpen] = useState(false);
  const formSnapshotRef = useRef(JSON.stringify(buildProductForm(kind, null)));

  const pendingImageUrls = useFileUrls(pendingImages);
  const pendingVideoUrls = useFileUrls(pendingVideos);

  useEffect(() => {
    api.loadOptions().catch((err) => toast.error(toApiError(err).message));
  }, [api.loadOptions, toast]);

  useEffect(() => {
    // Preflight cấp KDL (khu dịch vụ, danh mục, webhook, phí hủy) + cấp sản phẩm khi sửa.
    checkReadiness({ loai: kind, ma: id || undefined }).catch(() => {});
  }, [checkReadiness, id, kind]);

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
    () =>
      (form.khung_gio || [])
        .filter((kg) => kg.kgpvkdl_trangthai !== false)
        .map((kg) => ({ ...kg, shift_key: getShiftKey(kg) })),
    [form.khung_gio]
  );

  const liveReadiness = useMemo(
    () => buildLiveConditions({ kind, form, item, priceValues, pendingImages, options: api.options, selectedShifts }),
    [kind, form, item, priceValues, pendingImages, api.options, selectedShifts]
  );
  const readinessItems = useMemo(
    () => mergeConditions(readinessData?.danh_sach, liveReadiness),
    [readinessData, liveReadiness]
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

  const { contentDirty, shiftDirty, maxDirty, infoDirty, changedPrices, handleSavePrices, handleSave, requestSaveInfo } =
    useKdlProductEditorSave({
      kind, api, id, item, form, setForm, setItem, formSnapshotRef,
      priceValues, setPriceValues, priceBaseline, setPriceBaseline,
      pendingImages, pendingVideos, setPendingImages, setPendingVideos,
      toast, navigate, listRoute, editBase, label, isDv,
      setSavingMode, setConfirmInfoOpen,
    });
  const canSubmit = !id || ['CHUA_GUI_DUYET', 'DA_TU_CHOI'].includes(item?.ttduyet_ma);

  const handleSubmitReview = async () => {
    try {
      const data = await checkReadiness({ loai: kind, ma: id || undefined });
      const merged = mergeConditions(data?.danh_sach, liveReadiness);
      if (summarizeConditions(merged).coTheGuiDuyet) { handleSave(true); return; }
      setReadinessOpen(true);
    } catch (err) {
      // Fail-open: server vẫn chặn và trả đúng điều kiện còn thiếu.
      toast.error(toApiError(err).message);
      handleSave(true);
    }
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
          <span>Sản phẩm đang <strong>Đã duyệt</strong>. Đổi <strong>Bảng giá</strong>, <strong>Khung giờ</strong> hoặc <strong>Số vé tối đa/ngày</strong> đều áp dụng ngay mà không cần Sàn duyệt lại (tồn vé từ thời điểm sửa về sau tự cập nhật theo mức tối đa mới, tồn cũ giữ nguyên). Nếu sửa tên/mô tả/phân loại/ảnh/video, sản phẩm sẽ cần duyệt lại.</span>
        </div>
      )}

      {canSubmit && (
        <ProductReadinessBanner
          items={readinessItems}
          loading={readinessLoading && !readinessData}
          onOpen={() => setReadinessOpen(true)}
        />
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
        isApproved={isApproved} infoDirty={infoDirty} contentDirty={contentDirty} shiftDirty={shiftDirty} maxDirty={maxDirty}
        canSubmit={canSubmit} busy={busy} savingMode={savingMode}
        confirmOpen={confirmInfoOpen} onSavePrices={handleSavePrices} onRequestSaveInfo={requestSaveInfo}
        onSubmitReview={() => handleSubmitReview()} onCancelConfirm={() => setConfirmInfoOpen(false)}
        onConfirmSaveInfo={() => { setConfirmInfoOpen(false); handleSave(false); }}
      />

      <ProductReadinessModal
        open={readinessOpen}
        title={`Điều kiện gửi duyệt ${label}`}
        data={readinessData}
        extraItems={liveReadiness}
        error=""
        onClose={() => setReadinessOpen(false)}
        onRetry={() => checkReadiness({ loai: kind, ma: id || undefined }).catch(() => {})}
        secondary={{ label: 'Lưu nháp thay vì gửi duyệt', onClick: () => { setReadinessOpen(false); handleSave(false); } }}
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
