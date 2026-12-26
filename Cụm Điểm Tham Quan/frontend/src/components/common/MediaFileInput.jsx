import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Film, ImagePlus, Smile, Trash2, Upload } from 'lucide-react';
import { getUploadFileName, isMediaPath, resolveMediaUrl } from '../../utils/formatters';
import { UPLOAD_RULES, isFileValue, validatePickedFile } from '../../utils/mediaUpload';

const INPUT_CLS =
  'w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

/** Input chọn file thực tế dùng chung cho Ảnh / Video / Tài liệu / Icon (hoặc Emoji). */
export function MediaFileInput({ kind = 'image', value, onChange, onRemoveFlag, placeholder }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');
  const rule = UPLOAD_RULES[kind] || UPLOAD_RULES.image;
  const isFile = isFileValue(value);
  const isIcon = kind === 'icon';

  const objectUrl = useMemo(() => (isFile ? URL.createObjectURL(value) : ''), [isFile, value]);
  useEffect(() => () => { if (objectUrl) URL.revokeObjectURL(objectUrl); }, [objectUrl]);

  const previewUrl = isFile ? objectUrl : isMediaPath(value) ? resolveMediaUrl(value) : '';
  const hasExisting = Boolean(previewUrl || (isIcon && value));

  const handlePick = (e) => {
    const file = e.target.files?.[0];
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;
    const msg = validatePickedFile(file, kind);
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    onChange?.(file);
    onRemoveFlag?.(false);
  };

  const handleClear = () => {
    setError('');
    onChange?.('');
    onRemoveFlag?.(true);
  };

  const IconEl = kind === 'video' ? Film : kind === 'file' ? FileText : ImagePlus;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept={rule.accept} onChange={handlePick} className="hidden" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="touch-target inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs sm:text-sm font-semibold transition"
        >
          <Upload className="w-4 h-4" />
          <span>{hasExisting ? 'Đổi file khác' : 'Chọn file từ máy'}</span>
        </button>
        {hasExisting && (
          <button
            type="button"
            onClick={handleClear}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Gỡ</span>
          </button>
        )}
      </div>

      {isIcon && !isFile && (
        <div className="flex items-center gap-2">
          <Smile className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={isMediaPath(value) ? '' : value || ''}
            onChange={(e) => {
              setError('');
              onChange?.(e.target.value);
              onRemoveFlag?.(!e.target.value);
            }}
            placeholder={placeholder || 'Hoặc nhập emoji (VD: 🎢, 🏛️)'}
            className={INPUT_CLS}
          />
        </div>
      )}

      {previewUrl && (kind === 'image' || kind === 'icon') && (
        <div className="inline-flex items-center gap-3 p-2 rounded-xl border border-slate-200 bg-slate-50">
          <img src={previewUrl} alt="Xem trước" className={kind === 'icon' ? 'w-12 h-12 rounded-lg object-contain bg-white border border-slate-200' : 'w-28 h-16 rounded-lg object-cover border border-slate-200'} />
          <span className="text-xs text-slate-600 truncate max-w-[180px]">{isFile ? value.name : getUploadFileName(value)}</span>
        </div>
      )}

      {previewUrl && kind === 'video' && (
        <div className="space-y-1 max-w-sm">
          <video src={previewUrl} controls preload="metadata" className="w-full aspect-video rounded-xl bg-slate-900" />
          <p className="text-xs text-slate-500 truncate">{isFile ? value.name : getUploadFileName(value)}</p>
        </div>
      )}

      {previewUrl && kind === 'file' && (
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700">
          <IconEl className="w-4 h-4 text-brand-700 shrink-0" />
          <span className="truncate max-w-[240px]">{isFile ? value.name : getUploadFileName(value)}</span>
        </div>
      )}

      <p className="text-[11px] text-slate-400">{rule.label}</p>
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
