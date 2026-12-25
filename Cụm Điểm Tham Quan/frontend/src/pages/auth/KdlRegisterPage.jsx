import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ImagePlus, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDanhMucDiaChinh } from '../../hooks/useDanhMucDiaChinh';
import { GpsMapPicker } from '../../components/common/GpsMapPicker';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

export default function KdlRegisterPage() {
  const { registerKdl } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { tinhList, xaList, selectedThMa, setSelectedThMa, loadingXa } = useDanhMucDiaChinh();

  const [form, setForm] = useState({
    kdl_ten: '',
    kdl_email: '',
    mat_khau: '',
    kdl_mota: '',
    xa_ma: '',
    dc_mota: '',
    dc_gps: '10.008200,105.716300',
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [mainIndex, setMainIndex] = useState(0);
  const [videoFiles, setVideoFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const selectedXa = xaList.find((x) => x.xa_ma === form.xa_ma);
  const selectedTinh = tinhList.find((t) => t.th_ma === selectedThMa);
  const fallbackGps = selectedXa?.xa_gps || selectedTinh?.th_gps || '';

  const handleTinhChange = (thMa) => {
    setSelectedThMa(thMa);
    setForm((f) => ({ ...f, xa_ma: '' }));
    const tinh = tinhList.find((t) => t.th_ma === thMa);
    if (tinh?.th_gps) setForm((f) => ({ ...f, dc_gps: tinh.th_gps }));
  };

  const handleXaChange = (xaMa) => {
    const xa = xaList.find((x) => x.xa_ma === xaMa);
    setForm((f) => ({
      ...f,
      xa_ma: xaMa,
      dc_gps: xa?.xa_gps || f.dc_gps,
    }));
  };

  const handleImagePick = (e) => {
    const files = Array.from(e.target.files || []);
    setImageFiles(files);
    setMainIndex(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (imageFiles.length < 1) {
      toast.error('Vui lòng chọn ít nhất 1 hình ảnh giới thiệu Khu du lịch');
      return;
    }
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('main_image_index', String(mainIndex));
    imageFiles.forEach((f) => fd.append('images', f));
    videoFiles.forEach((f) => fd.append('videos', f));

    setSubmitting(true);
    try {
      await registerKdl(fd);
      toast.success('Đăng ký Khu du lịch thành công! Hãy cấu hình tài khoản SePay để mở bán.');
      navigate(ROUTES.KDL_HO_SO, { replace: true });
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-700 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Đăng ký Đối tác Khu Du Lịch
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Tài khoản đăng ký xong đăng nhập và cấu hình được ngay trên Cổng Đối tác
              </p>
            </div>
          </div>
          <Link to={ROUTES.KDL_LOGIN} className="text-sm font-bold text-brand-700 hover:underline">
            Đã có tài khoản? Đăng nhập →
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Tên Khu du lịch *</label>
              <input
                type="text"
                required
                value={form.kdl_ten}
                onChange={(e) => setForm((f) => ({ ...f, kdl_ten: e.target.value }))}
                placeholder="VD: Khu Du Lịch Sinh Thái Tràng An"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Email đăng nhập (cố định không đổi sau đăng ký) *
              </label>
              <input
                type="email"
                required
                value={form.kdl_email}
                onChange={(e) => setForm((f) => ({ ...f, kdl_email: e.target.value }))}
                placeholder="partner@khudulich.vn"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu *</label>
              <input
                type="password"
                required
                value={form.mat_khau}
                onChange={(e) => setForm((f) => ({ ...f, mat_khau: e.target.value }))}
                placeholder=">= 8 ký tự gồm chữ & số"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả giới thiệu</label>
              <textarea
                rows={3}
                value={form.kdl_mota}
                onChange={(e) => setForm((f) => ({ ...f, kdl_mota: e.target.value }))}
                placeholder="Giới thiệu nét đặc sắc, cảnh quan và trải nghiệm nổi bật của Khu du lịch..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Tỉnh / Thành phố *</label>
              <select
                required
                value={selectedThMa}
                onChange={(e) => handleTinhChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">-- Chọn Tỉnh / Thành phố --</option>
                {tinhList.map((t) => (
                  <option key={t.th_ma} value={t.th_ma}>
                    {t.th_ten}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Xã / Phường / Thị trấn *</label>
              <select
                required
                disabled={!selectedThMa || loadingXa}
                value={form.xa_ma}
                onChange={(e) => handleXaChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100"
              >
                <option value="">
                  {loadingXa ? 'Đang tải danh sách xã...' : '-- Chọn Xã / Phường --'}
                </option>
                {xaList.map((x) => (
                  <option key={x.xa_ma} value={x.xa_ma}>
                    {x.xa_ten}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số nhà, đường / ấp / thôn chi tiết *
              </label>
              <input
                type="text"
                required
                value={form.dc_mota}
                onChange={(e) => setForm((f) => ({ ...f, dc_mota: e.target.value }))}
                placeholder="VD: 335 Lộ Vòng Cung, Ấp Nhơn Mỹ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <GpsMapPicker
            value={form.dc_gps}
            onChange={(gps) => setForm((f) => ({ ...f, dc_gps: gps }))}
            fallbackGps={fallbackGps}
          />

          {/* Bắt buộc >= 1 ảnh giới thiệu */}
          <div className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 bg-slate-50/70">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-accent-500" />
                  <span>Hình ảnh giới thiệu Khu du lịch (Bắt buộc &gt;= 1 ảnh) *</span>
                </p>
                <p className="text-xs text-slate-500">Bấm chọn 1 ảnh làm Ảnh chính (thứ tự = 0).</p>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                required
                onChange={handleImagePick}
                className="text-xs text-slate-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-brand-700 file:text-white file:font-semibold"
              />
            </div>

            {imageFiles.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {imageFiles.map((file, idx) => (
                  <button
                    type="button"
                    key={`${file.name}_${idx}`}
                    onClick={() => setMainIndex(idx)}
                    className={`relative rounded-xl overflow-hidden border-2 aspect-video text-left ${
                      idx === mainIndex ? 'border-accent-500 ring-2 ring-accent-200' : 'border-slate-200'
                    }`}
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                    {idx === mainIndex && (
                      <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-500 text-white text-[10px] font-bold">
                        <Star className="w-3 h-3 fill-current" /> Ảnh chính
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Video giới thiệu (Tùy chọn — MP4/WEBM)
              </label>
              <input
                type="file"
                accept="video/mp4,video/webm"
                multiple
                onChange={(e) => setVideoFiles(Array.from(e.target.files || []))}
                className="text-xs text-slate-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-slate-200 file:text-slate-800 file:font-semibold"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Link
              to={ROUTES.HOME}
              className="touch-target inline-flex items-center px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="touch-target inline-flex items-center px-7 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-bold shadow disabled:opacity-60"
            >
              {submitting ? 'Đang khởi tạo KDL...' : 'Hoàn tất Đăng ký Khu du lịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
