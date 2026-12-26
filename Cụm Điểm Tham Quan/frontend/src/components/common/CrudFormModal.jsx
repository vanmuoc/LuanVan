import { CenterModal } from './CenterModal';
import { MediaFileInput } from './MediaFileInput';

const INPUT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';
const MEDIA_TYPES = new Set(['image', 'video', 'file', 'icon']);

export function CrudFormModal({ open, title, fields, form, saving, onChange, onClose, onSubmit }) {
  return (
    <CenterModal open={open} title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {fields.map((field) => {
          if (field.type === 'checkbox') {
            return (
              <label
                key={field.key}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form[field.key])}
                  onChange={(e) => onChange(field.key, e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                />
                <span className="text-sm font-semibold text-slate-700">
                  {field.label}
                  {field.hint && (
                    <span className="block mt-0.5 text-xs font-normal text-slate-400">{field.hint}</span>
                  )}
                </span>
              </label>
            );
          }
          return (
            <div key={field.key}>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {field.label}
                {field.required ? ' *' : ''}
              </label>
              {MEDIA_TYPES.has(field.type) ? (
                <MediaFileInput
                  kind={field.type}
                  value={form[field.key] ?? ''}
                  placeholder={field.placeholder}
                  onChange={(val) => onChange(field.key, val)}
                  onRemoveFlag={
                    field.removeKey ? (flag) => onChange(field.removeKey, flag) : undefined
                  }
                />
              ) : field.type === 'textarea' ? (
                <textarea
                  rows={3}
                  required={field.required}
                  value={form[field.key] ?? ''}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className={INPUT_CLS}
                />
              ) : field.type === 'select' ? (
                <select
                  required={field.required}
                  value={String(form[field.key] ?? '')}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="">{field.placeholder || '— Chọn —'}</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type || 'text'}
                  required={field.required}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  maxLength={field.maxLength}
                  value={form[field.key] ?? ''}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className={INPUT_CLS}
                />
              )}
              {field.hint && <p className="text-xs text-slate-400 mt-1">{field.hint}</p>}
            </div>
          );
        })}
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="touch-target px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
