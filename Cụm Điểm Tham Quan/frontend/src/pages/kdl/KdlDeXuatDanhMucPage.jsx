import { useRef, useState } from 'react';
import { FileText, ImagePlus, Send, Trash2 } from 'lucide-react';
import { useKdlDeXuat } from '../../hooks/useKdlConfig';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { UPLOAD_RULES, validatePickedFile } from '../../utils/mediaUpload';

const LOAI_OPTIONS = [
  { value: 'NGANH_DV', label: 'Ngành dịch vụ' },
  { value: 'LOAI_DV', label: 'Loại dịch vụ' },
  { value: 'LOAI_DTQ', label: 'Loại điểm tham quan' },
  { value: 'DOI_TUONG_VE', label: 'Đối tượng vé' },
];

const EMPTY = { loai_de_xuat: 'NGANH_DV', ten_de_xuat: '', mo_ta: '' };
const INPUT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

export default function KdlDeXuatDanhMucPage() {
  const { submitting, submit } = useKdlDeXuat();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const imgRef = useRef(null);
  const fileRef = useRef(null);

  const pickAttachments = (e, kind) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    for (const f of picked) {
      const msg = validatePickedFile(f, kind);
      if (msg) return toast.error(msg);
    }
    if (kind === 'image') setImages((prev) => [...prev, ...picked].slice(0, 6));
    else setFiles((prev) => [...prev, ...picked].slice(0, 5));
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await submit({ ...form, images, files });
      toast.success(res?.message || 'Đã gửi đề xuất danh mục tới Admin Sàn');
      setForm((f) => ({ ...EMPTY, loai_de_xuat: f.loai_de_xuat }));
      setImages([]);
      setFiles([]);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Send className="w-6 h-6 text-brand-700" />
          <span>Đề xuất danh mục lên Sàn</span>
        </h1>
        <p className="text-sm text-slate-500">
          Khi danh mục gốc của Sàn chưa có mục phù hợp, Khu du lịch gửi đề xuất để Admin Sàn xem xét bổ sung.
          Đề xuất được gửi vào Hộp thư Sàn kèm tên và email của Khu du lịch.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Nhóm danh mục đề xuất *</label>
            <select
              required
              value={form.loai_de_xuat}
              onChange={(e) => setForm((f) => ({ ...f, loai_de_xuat: e.target.value }))}
              className={INPUT_CLS}
            >
              {LOAI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Tên danh mục đề xuất *</label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.ten_de_xuat}
              onChange={(e) => setForm((f) => ({ ...f, ten_de_xuat: e.target.value }))}
              placeholder="Ví dụ: Dịch vụ chèo thuyền"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả / Lý do đề xuất</label>
            <textarea
              rows={4}
              maxLength={2000}
              value={form.mo_ta}
              onChange={(e) => setForm((f) => ({ ...f, mo_ta: e.target.value }))}
              placeholder="Nêu nhu cầu thực tế của du khách và lý do cần bổ sung danh mục này."
              className={INPUT_CLS}
            />
          </div>
          <div className="space-y-2 pt-1">
            <label className="block text-sm font-semibold text-slate-700">Đính kèm minh họa (Tùy chọn)</label>
            <div className="flex flex-wrap gap-2">
              <input ref={imgRef} type="file" multiple accept={UPLOAD_RULES.image.accept} onChange={(e) => pickAttachments(e, 'image')} className="hidden" />
              <input ref={fileRef} type="file" multiple accept={UPLOAD_RULES.file.accept} onChange={(e) => pickAttachments(e, 'file')} className="hidden" />
              <button type="button" onClick={() => imgRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold">
                <ImagePlus className="w-4 h-4" /> Ảnh ({images.length}/6)
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold">
                <FileText className="w-4 h-4" /> Tài liệu ({files.length}/5)
              </button>
            </div>
            {(images.length > 0 || files.length > 0) && (
              <ul className="space-y-1 text-xs text-slate-600">
                {images.map((f, i) => (
                  <li key={`i-${f.name}-${i}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="truncate">[Ảnh] {f.name}</span>
                    <button type="button" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
                {files.map((f, i) => (
                  <li key={`f-${f.name}-${i}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="truncate">[Tài liệu] {f.name}</span>
                    <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-slate-400">Ảnh tối đa 5 MB; Tài liệu (PDF, DOC/X, XLS/X, CSV, TXT, ZIP) tối đa 10 MB.</p>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Đang gửi...' : 'Gửi đề xuất tới Sàn'}</span>
            </button>
          </div>
        </form>

        <div className="xl:col-span-5 bg-brand-50/60 border border-brand-100 rounded-2xl p-5 sm:p-6 space-y-3 text-sm text-slate-700">
          <h2 className="text-base font-bold text-slate-900">Lưu ý khi đề xuất</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Chỉ đề xuất khi danh mục gốc của Sàn thực sự chưa có mục phù hợp.</li>
            <li>Đề xuất không tự động tạo danh mục; Admin Sàn sẽ xem xét và phản hồi qua Hộp thư.</li>
            <li>Đặt tên ngắn gọn, rõ nghĩa và mô tả cụ thể nhu cầu để Sàn xử lý nhanh hơn.</li>
            <li>Nếu danh mục đã có nhưng bạn chưa thấy, hãy tải lại trang trước khi gửi đề xuất.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
