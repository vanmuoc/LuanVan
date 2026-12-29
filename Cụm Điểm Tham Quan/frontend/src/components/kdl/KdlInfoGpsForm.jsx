import { Save } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/formatters';
import { GoogleMapLinkField } from '../common/GoogleMapLinkField';

export function KdlInfoGpsForm({
  kdl, infoForm, setInfoForm, tinhList = [], xaList = [],
  selectedThMa, onSelectTinh, loadingXa, fallbackGps, onSelectAvatar, savingInfo, onSubmit,
}) {
  const selectedXa = xaList.find((x) => x.xa_ma === infoForm.xa_ma);
  const selectedTinh = tinhList.find((t) => t.th_ma === selectedThMa);

  return (
    <form
      onSubmit={onSubmit}
      className="2xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Email đăng nhập (Khóa cố định)
          </label>
          <input
            type="email"
            readOnly
            value={kdl?.kdl_email || ''}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Tên Khu du lịch *</label>
          <input
            type="text"
            required
            value={infoForm.kdl_ten}
            onChange={(e) => setInfoForm((f) => ({ ...f, kdl_ten: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4">
          {kdl?.kdl_hinhanh && (
            <img
              src={resolveMediaUrl(kdl.kdl_hinhanh)}
              alt={kdl.kdl_ten}
              className="w-24 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          )}
          <div className="flex-1">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Ảnh đại diện / ảnh bìa Khu du lịch
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => onSelectAvatar(e.target.files?.[0] || null)}
              className="text-xs text-slate-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả giới thiệu</label>
          <textarea
            rows={3}
            value={infoForm.kdl_mota}
            onChange={(e) => setInfoForm((f) => ({ ...f, kdl_mota: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Tỉnh / Thành phố *</label>
          <select
            required
            value={selectedThMa}
            onChange={(e) => onSelectTinh(e.target.value)}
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
          <label className="block text-sm font-semibold text-slate-700 mb-1">Xã / Phường *</label>
          <select
            required
            disabled={!selectedThMa || loadingXa}
            value={infoForm.xa_ma}
            onChange={(e) => setInfoForm((f) => ({ ...f, xa_ma: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          >
            <option value="">-- Chọn Xã / Phường --</option>
            {xaList.map((x) => (
              <option key={x.xa_ma} value={x.xa_ma}>
                {x.xa_ten}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-slate-700 mb-1">Địa chỉ chi tiết *</label>
          <input
            type="text"
            required
            value={infoForm.dc_mota}
            onChange={(e) => setInfoForm((f) => ({ ...f, dc_mota: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <GoogleMapLinkField
        value={infoForm.dc_gps}
        onChange={(gps) => setInfoForm((f) => ({ ...f, dc_gps: gps }))}
        dcMota={infoForm.dc_mota}
        xaTen={selectedXa?.xa_ten}
        thTen={selectedTinh?.th_ten}
        fallbackUrl={fallbackGps}
      />

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={savingInfo}
          className="touch-target inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{savingInfo ? 'Đang lưu...' : 'Lưu hồ sơ & Địa chỉ'}</span>
        </button>
      </div>
    </form>
  );
}
