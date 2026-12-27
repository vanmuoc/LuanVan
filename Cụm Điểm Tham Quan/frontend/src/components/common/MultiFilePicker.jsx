import { useState } from 'react';
import { ImagePlus, Paperclip, Trash2 } from 'lucide-react';
import { UPLOAD_RULES, validatePickedFile } from '../../utils/mediaUpload';

/** Chọn nhiều tệp (tài liệu / hình ảnh) cho màn gửi thông báo. */
export function MultiFilePicker({ label, kind = 'file', files, max = 5, onChange }) {
  const [error, setError] = useState('');

  const pick = (e) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (!raw.length) return;
    for (const f of raw) {
      const msg = validatePickedFile(f, kind);
      if (msg) { setError(msg); return; }
    }
    if (files.length + raw.length > max) { setError(`Tối đa ${max} tệp mỗi lần gửi`); return; }
    setError('');
    onChange([...files, ...raw]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-700">{label}</span>
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">
          {kind === 'image' ? <ImagePlus className="h-3.5 w-3.5" /> : <Paperclip className="h-3.5 w-3.5" />} Chọn tệp
          <input type="file" multiple accept={UPLOAD_RULES[kind].accept} onChange={pick} className="hidden" />
        </label>
      </div>
      {files.length > 0 && (
        <ul className="space-y-1">
          {files.map((f, idx) => (
            <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
              <span className="truncate">{f.name}</span>
              <button type="button" onClick={() => onChange(files.filter((_, i) => i !== idx))} className="text-rose-600 hover:text-rose-700">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-slate-400">{UPLOAD_RULES[kind].label}</p>
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
