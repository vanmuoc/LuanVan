import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export function PasswordField({
  label,
  value,
  onChange,
  placeholder = '',
  required = false,
  autoComplete = 'current-password',
  withLockIcon = false,
  variant = 'brand',
  error = '',
  hint = '',
  name,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);

  const ringCls = error
    ? 'border-rose-400 focus:ring-rose-500'
    : variant === 'ocean'
      ? 'border-slate-300 focus:ring-ocean-500'
      : 'border-slate-300 focus:ring-brand-500';

  const padLeft = withLockIcon ? 'pl-10' : 'pl-3.5';

  return (
    <div>
      {label && <label className="block text-sm font-semibold text-slate-700 mb-1">{label}</label>}
      <div className="relative">
        {withLockIcon && (
          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full ${padLeft} pr-11 py-2.5 rounded-xl border text-sm focus:ring-2 focus:outline-none disabled:bg-slate-100 ${ringCls}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error ? (
        <p className="text-xs font-medium text-rose-600 mt-1">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500 mt-1">{hint}</p>
      ) : null}
    </div>
  );
}
