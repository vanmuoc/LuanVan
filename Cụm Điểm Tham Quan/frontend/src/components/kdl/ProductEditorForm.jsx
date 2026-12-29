import { Clock, FileText, FolderTree, Image as ImageIcon } from 'lucide-react';
import { CheckboxMultiSelect } from '../common/CheckboxMultiSelect';
import { KdlProductMediaEditor } from './KdlProductMediaEditor';
import { ProductQuickPriceGrid } from './ProductQuickPriceGrid';
import { formatShiftRange } from '../../utils/priceScheduleUtils';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

function Card({ icon: Icon, title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
      <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
        <Icon className="w-4 h-4 text-brand-700" />
        <span>{title}</span>
      </h2>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

/** Cột trái trang tạo/sửa DV & DTQ chia theo từng nhóm thông tin rõ ràng. */
export function ProductEditorForm({
  kind, ma, item, form, options, feePct,
  pendingImages, pendingImageUrls, pendingVideos,
  priceValues, priceBaseline, selectedShifts,
  onFormChange, onPendingChange, onSetPendingCover,
  onAddMedia, onRemoveMedia, onPriceChange,
}) {
  const isDv = kind === 'dv';
  const label = isDv ? 'dịch vụ' : 'điểm tham quan';
  const set = (key) => (e) => onFormChange({ ...form, [key]: e.target.value });
  const shiftOpts = (options?.khung_gio || []).map((kg) => ({
    ...kg,
    label_with_time: `${kg.kgpvkdl_ten} (${formatShiftRange(kg.kgpvkdl_batdau, kg.kgpvkdl_ketthuc)})`,
  }));
  const feeText = Number(feePct || 0).toFixed(2).replace(/\.00$/, '');

  return (
    <div className="space-y-4">
      <Card icon={FileText} title="1. Thông tin cơ bản">
        <Field label={`Tên ${label} *`}>
          <input required value={form.ten} onChange={set('ten')} placeholder={`Nhập tên ${label}...`} className={INPUT} />
        </Field>
        <Field label="Mô tả giới thiệu">
          <textarea rows={4} value={form.mota} onChange={set('mota')} placeholder="Mô tả điểm nổi bật, trải nghiệm, lưu ý cho du khách..." className={INPUT} />
        </Field>
        <Field label="Số vé tối đa / ngày (mặc định làm số lượng tồn cho ca/đối tượng mới; sửa sẽ cập nhật tồn từ hiện tại về sau) *">
          <input type="number" min="1" required value={form.sove} onChange={set('sove')} placeholder="Ví dụ: 200" className={INPUT} />
        </Field>
      </Card>

      <Card icon={FolderTree} title="2. Phân loại & Phí sàn">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Danh mục *">
            <select required value={form.danh_muc} onChange={set('danh_muc')} className={INPUT}>
              <option value="">— Chọn danh mục —</option>
              {(options?.danh_muc || []).map((x) => (
                <option key={x[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma']} value={x[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma']}>
                  {x[isDv ? 'dmdvkdl_ten' : 'dmdtq_ten']}
                </option>
              ))}
            </select>
          </Field>
          <Field label={isDv ? 'Loại dịch vụ' : 'Loại điểm tham quan *'}>
            <select required={!isDv} value={form.loai} onChange={set('loai')} className={INPUT}>
              <option value="">— Chọn loại —</option>
              {(options?.loai || []).map((x) => (
                <option key={x[isDv ? 'ldvkql_ma' : 'ldtq_ma']} value={x[isDv ? 'ldvkql_ma' : 'ldtq_ma']}>
                  {x[isDv ? 'ldvkql_ten' : 'ldtq_ten']}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Ngành dịch vụ (chỉ chọn ngành lá) *">
          <select required value={form.nganh} onChange={set('nganh')} className={INPUT}>
            <option value="">— Chọn ngành lá —</option>
            {(options?.nganh || []).map((x) => (
              <option key={x.ndv_ma} value={x.ndv_ma}>
                {x.ndv_ten} (Phí sàn: {Number(x.pcks_phantram_hien_hanh ?? 0).toFixed(2).replace(/\.00$/, '')}%)
              </option>
            ))}
          </select>
          {form.nganh && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5 font-medium">
              Mức chiết khấu Sàn hiện hành của ngành này: <strong>{feeText}%</strong> (cộng thêm trên giá KDL nhận).
            </p>
          )}
        </Field>
      </Card>

      <Card icon={Clock} title="3. Khu dịch vụ & Khung giờ phục vụ">
        {isDv ? (
          <Field label="Khu dịch vụ (chọn ít nhất 1) *">
            <CheckboxMultiSelect options={options?.kdv} value={form.kdv} onChange={(kdv) => onFormChange({ ...form, kdv })} optionValue="kdv_ma" optionLabel="kdv_ten" />
          </Field>
        ) : (
          <Field label="Khu dịch vụ *">
            <select required value={form.kdv[0] || ''} onChange={(e) => onFormChange({ ...form, kdv: e.target.value ? [e.target.value] : [] })} className={INPUT}>
              <option value="">— Chọn khu dịch vụ —</option>
              {(options?.kdv || []).map((x) => (
                <option key={x.kdv_ma} value={x.kdv_ma}>{x.kdv_ten}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Khung giờ phục vụ (chọn ít nhất 1) *">
          <CheckboxMultiSelect options={shiftOpts} value={form.kg} onChange={(kg) => onFormChange({ ...form, kg })} optionValue="kgpvkdl_ma" optionLabel="label_with_time" minSelected={1} />
        </Field>
      </Card>

      <Card icon={ImageIcon} title="4. Ảnh & Video giới thiệu">
        <KdlProductMediaEditor
          item={item}
          ma={ma}
          isDv={isDv}
          pendingImages={pendingImages}
          pendingImageUrls={pendingImageUrls}
          pendingVideos={pendingVideos}
          onPendingChange={onPendingChange}
          onSetPendingCover={onSetPendingCover}
          onAddMedia={onAddMedia}
          onRemoveMedia={onRemoveMedia}
        />
      </Card>

      <ProductQuickPriceGrid
        dtvList={options?.dtv || []}
        selectedShifts={selectedShifts}
        values={priceValues}
        baseline={priceBaseline}
        feePct={feePct}
        onChange={onPriceChange}
      />
    </div>
  );
}
