import { useEffect, useState } from 'react';
import { Building2, Images, Landmark, Lock } from 'lucide-react';
import { useKdlProfile } from '../../hooks/useKdlProfile';
import { useDanhMucDiaChinh } from '../../hooks/useDanhMucDiaChinh';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { KdlInfoGpsForm } from '../../components/kdl/KdlInfoGpsForm';
import { KdlMediaManager } from '../../components/kdl/KdlMediaManager';
import { KdlSePayBankSection } from '../../components/kdl/KdlSePayBankSection';

export default function KdlProfilePage() {
  const {
    kdl,
    images,
    videos,
    bankAccounts,
    loading,
    error,
    reload,
    updateInfo,
    changePwd,
    uploadMedia,
    makeMainImage,
    deleteImage,
    deleteVideo,
    saveBank,
    deleteBank,
  } = useKdlProfile();
  const { tinhList, xaList, nganHangList, selectedThMa, setSelectedThMa, loadingXa } =
    useDanhMucDiaChinh();
  const { updateProfileInSession } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('info');
  const [infoForm, setInfoForm] = useState({
    kdl_ten: '',
    kdl_mota: '',
    xa_ma: '',
    dc_mota: '',
    dc_gps: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [pwdForm, setPwdForm] = useState({ mat_khau_cu: '', mat_khau_moi: '' });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (kdl) {
      if (kdl.th_ma) setSelectedThMa(kdl.th_ma);
      setInfoForm({
        kdl_ten: kdl.kdl_ten || '',
        kdl_mota: kdl.kdl_mota || '',
        xa_ma: kdl.xa_ma || '',
        dc_mota: kdl.dc_mota || '',
        dc_gps: kdl.dc_gps || '',
      });
    }
  }, [kdl, setSelectedThMa]);

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const selectedXa = xaList.find((x) => x.xa_ma === infoForm.xa_ma);
  const selectedTinh = tinhList.find((t) => t.th_ma === selectedThMa);
  const fallbackGps = selectedXa?.xa_gps || selectedTinh?.th_gps || '';

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(infoForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    if (avatarFile) fd.append('avatar', avatarFile);
    setSavingInfo(true);
    try {
      const updated = await updateInfo(fd);
      updateProfileInSession('KDL', updated);
      setAvatarFile(null);
      toast.success('Đã cập nhật hồ sơ & địa chỉ GPS Khu du lịch');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingInfo(false);
    }
  };

  const handleSavePwd = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await changePwd(pwdForm);
      setPwdForm({ mat_khau_cu: '', mat_khau_moi: '' });
      toast.success('Đổi mật khẩu Khu du lịch thành công');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          Hồ sơ Khu du lịch &amp; Cấu hình Nhận tiền SePay
        </h1>
        {kdl && (
          <div className="text-xs sm:text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <span>Xem trước trang KDL:</span>
            <EntityNewTabLink type="kdl" slug={kdl.kdl_slug} label={kdl.kdl_ten} />
          </div>
        )}
      </div>

      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        {[
          { id: 'info', label: '1. Hồ sơ & Địa chỉ GPS', icon: Building2 },
          { id: 'media', label: `2. Ảnh & Video (${images.length})`, icon: Images },
          { id: 'bank', label: `3. Tài khoản nhận tiền & SePay (${bankAccounts.length})`, icon: Landmark },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                tab === item.id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'info' && (
        <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 items-start">
          <KdlInfoGpsForm
            kdl={kdl}
            infoForm={infoForm}
            setInfoForm={setInfoForm}
            tinhList={tinhList}
            xaList={xaList}
            selectedThMa={selectedThMa}
            onSelectTinh={(thMa) => {
              setSelectedThMa(thMa);
              setInfoForm((f) => ({ ...f, xa_ma: '' }));
            }}
            loadingXa={loadingXa}
            fallbackGps={fallbackGps}
            onSelectAvatar={setAvatarFile}
            savingInfo={savingInfo}
            onSubmit={handleSaveInfo}
          />

          <form
            onSubmit={handleSavePwd}
            className="2xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-700" />
              <span>Đổi mật khẩu Khu du lịch</span>
            </h2>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={pwdForm.mat_khau_cu}
                onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_cu: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Mật khẩu mới (&gt;= 8 ký tự gồm chữ &amp; số)
              </label>
              <input
                type="password"
                required
                value={pwdForm.mat_khau_moi}
                onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_moi: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPwd}
                className="touch-target px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {savingPwd ? 'Đang đổi...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'media' && (
        <KdlMediaManager
          images={images}
          videos={videos}
          onUpload={async (fd) => {
            await uploadMedia(fd);
            toast.success('Đã tải thêm media giới thiệu');
          }}
          onSetMain={async (id) => {
            await makeMainImage(id);
            toast.success('Đã cập nhật ảnh chính');
          }}
          onDeleteImage={async (id) => {
            await deleteImage(id);
            toast.success('Đã xóa ảnh giới thiệu');
          }}
          onDeleteVideo={async (id) => {
            await deleteVideo(id);
            toast.success('Đã xóa video giới thiệu');
          }}
          onError={(err) => toast.error(toApiError(err).message)}
        />
      )}

      {tab === 'bank' && (
        <KdlSePayBankSection
          accounts={bankAccounts}
          banks={nganHangList}
          onSave={saveBank}
          onDelete={deleteBank}
          onSuccess={(msg) => toast.success(msg)}
          onError={(err) => toast.error(toApiError(err).message)}
        />
      )}
    </div>
  );
}
