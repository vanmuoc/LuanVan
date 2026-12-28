import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus, CalendarRange, Route } from 'lucide-react';
import { useKhItinerary } from '../../hooks/useKhItinerary';
import { useKhCheckout } from '../../hooks/useKhCheckout';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { ItineraryCard } from '../../components/kh/ItineraryCard';
import { ItineraryFormDialog } from '../../components/kh/ItineraryFormDialog';
import { ItineraryItemEditDialog } from '../../components/kh/ItineraryItemEditDialog';
import { CheckoutVoucherSummaryModal } from '../../components/kh/CheckoutVoucherSummaryModal';
import { formatCurrencyVND } from '../../utils/formatters';
import { ROUTES } from '../../constants/routes';

const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

export default function KhItineraryPage() {
  const { itineraries, loading, error, busy, reload, create, rename, remove, clone, updateItem, removeItem } =
    useKhItinerary();
  const navigate = useNavigate();
  const toast = useToast();
  const checkout = useKhCheckout({
    onSuccess: (data) => {
      reload({ silent: true });
      if (data?.can_thanh_toan === false) {
        toast.success(`Đã đặt đơn ${formatCurrencyVND(data.tong_tien)} và thanh toán tự động`);
        navigate(ROUTES.KH_DON_HANG);
        return;
      }
      toast.info('Đơn đã tạo – vui lòng hoàn tất thanh toán trong thời gian giữ chỗ');
      navigate(ROUTES.KH_THANH_TOAN.replace(':hdToken', encodeURIComponent(data.hd_token)));
    },
  });
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ lt_ten: '', lt_mota: '', ngay_bat_dau_moi: todayVN() });
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ ngay: '', gio: '08:00', soluong: 1, ghichu: '' });
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const hasHeld = itineraries.some((lt) => lt.dang_giu_cho);
  const openCount = itineraries.filter((lt) => !lt.dang_giu_cho).length;

  // Lịch trình đang giữ chỗ: làm mới mỗi 5 giây để thẻ tự chuyển về bình thường khi đơn hết hạn.
  useEffect(() => {
    if (!hasHeld) return undefined;
    const timer = setInterval(() => reload({ silent: true }), 5000);
    return () => clearInterval(timer);
  }, [hasHeld, reload]);

  const openCreate = () => {
    setForm({ lt_ten: '', lt_mota: '', ngay_bat_dau_moi: todayVN() });
    setErrMsg('');
    setDialog({ mode: 'create' });
  };
  const openRename = (lt) => {
    setForm({ lt_ten: lt.lt_ten, lt_mota: lt.lt_mota || '', ngay_bat_dau_moi: todayVN() });
    setErrMsg('');
    setDialog({ mode: 'rename', lt });
  };
  const openClone = (lt) => {
    setForm({ lt_ten: `${lt.lt_ten} (bản sao)`, lt_mota: '', ngay_bat_dau_moi: todayVN() });
    setErrMsg('');
    setDialog({ mode: 'clone', lt });
  };
  const openEditItem = (lt, item) => {
    setEditForm({ ngay: item.ngay, gio: item.gio, soluong: item.soluong, ghichu: item.ghichu || '' });
    setErrMsg('');
    setEditing({ lt, item });
  };

  const submitDialog = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrMsg('');
    try {
      if (dialog.mode === 'create') {
        await create({ lt_ten: form.lt_ten.trim(), lt_mota: form.lt_mota.trim() || null });
        toast.success('Đã tạo lịch trình mới');
      } else if (dialog.mode === 'rename') {
        await rename(dialog.lt.lt_token, { lt_ten: form.lt_ten.trim(), lt_mota: form.lt_mota.trim() || null });
        toast.success('Đã cập nhật lịch trình');
      } else {
        const res = await clone(dialog.lt.lt_token, {
          ngay_bat_dau_moi: form.ngay_bat_dau_moi,
          lt_ten: form.lt_ten.trim() || undefined,
        });
        if (res?.bo_qua?.length) {
          toast.info(`${res.bo_qua.length} mục bị bỏ qua vì ngừng bán / chưa mở tồn / chưa duyệt`);
        }
        toast.success('Đã nhân bản lịch trình');
      }
      setDialog(null);
    } catch (err) {
      setErrMsg(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrMsg('');
    try {
      await updateItem(editing.lt.lt_token, editing.item.loai, editing.item.item_token, {
        thoidiemdukien: `${editForm.ngay}T${editForm.gio}`,
        soluong: Number(editForm.soluong),
        ghichu: editForm.ghichu.trim() || null,
      });
      toast.success('Đã cập nhật mục lịch trình');
      setEditing(null);
    } catch (err) {
      setErrMsg(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const submitDelete = async () => {
    setSaving(true);
    try {
      if (confirm.item) {
        await removeItem(confirm.lt.lt_token, confirm.item.loai, confirm.item.item_token);
        toast.success('Đã xóa mục khỏi lịch trình');
      } else {
        await remove(confirm.lt.lt_token);
        toast.success('Đã xóa lịch trình');
      }
      setConfirm(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Route className="w-6 h-6 text-brand-700" /> Lịch trình chuyến đi của tôi
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Gom dịch vụ &amp; điểm tham quan của nhiều Khu du lịch vào cùng một chuyến đi. Mỗi khách hàng có tối đa
            10 lịch trình đang mở (lịch trình đang giữ đơn chờ thanh toán không tính vào giới hạn này).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 tabular-nums">
            {openCount}/10
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            <CalendarPlus className="w-4 h-4" /> Tạo lịch trình
          </button>
        </div>
      </div>

      {itineraries.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="Chưa có lịch trình nào đang mở"
          description={'Hãy khám phá dịch vụ và điểm tham quan, rồi bấm “Thêm vào lịch trình” để gom vé vào chuyến đi của bạn.'}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                to={ROUTES.DICH_VU_LIST}
                className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Xem dịch vụ
              </Link>
              <Link
                to={ROUTES.DTQ_LIST}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Xem điểm tham quan
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          {itineraries.map((lt) => (
            <ItineraryCard
              key={lt.lt_token}
              lt={lt}
              busy={busy}
              onRename={openRename}
              onClone={openClone}
              onDelete={(row) => setConfirm({ lt: row })}
              onEditItem={openEditItem}
              onRemoveItem={(row, item) => setConfirm({ lt: row, item })}
              onCheckout={(row) => checkout.openPreview(row.lt_token)}
              onContinuePayment={(row) =>
                navigate(ROUTES.KH_THANH_TOAN.replace(':hdToken', encodeURIComponent(row.giu_cho.hd_token)))
              }
            />
          ))}
        </div>
      )}

      <ItineraryFormDialog
        dialog={dialog}
        form={form}
        setForm={setForm}
        saving={saving}
        errMsg={errMsg}
        onClose={() => setDialog(null)}
        onSubmit={submitDialog}
      />

      <ItineraryItemEditDialog
        editing={editing}
        editForm={editForm}
        setEditForm={setEditForm}
        saving={saving}
        errMsg={errMsg}
        onClose={() => setEditing(null)}
        onSubmit={submitEdit}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.item ? 'Xóa mục khỏi lịch trình?' : 'Xóa lịch trình?'}
        message={
          confirm?.item ? (
            <>
              Mục{' '}
              <EntityNewTabLink
                type={confirm.item.loai}
                slug={confirm.item.slug}
                label={confirm.item.ten}
                className="font-semibold"
              />{' '}
              sẽ bị xóa khỏi lịch trình. Thao tác này không thể hoàn tác.
            </>
          ) : (
            `Lịch trình “${confirm?.lt?.lt_ten}” cùng toàn bộ mục vé bên trong sẽ bị xóa. Thao tác này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa"
        loading={saving}
        onConfirm={submitDelete}
        onCancel={() => setConfirm(null)}
      />

      <CheckoutVoucherSummaryModal checkout={checkout} />
    </div>
  );
}
