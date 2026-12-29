/** Ô chọn nhiều dạng checkbox cho danh sách ngắn (khu dịch vụ, khung giờ...). */
export function CheckboxMultiSelect({ options = [], value = [], onChange, optionValue, optionLabel, minSelected = 0 }) {
  const toggle = (id) => {
    if (value.includes(id) && value.length <= minSelected) return;
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  };
  return (
    <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
      {options.length === 0 && <p className="text-xs text-slate-400">Chưa có dữ liệu cấu hình</p>}
      {options.map((opt) => (
        <label key={opt[optionValue]} className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value.includes(opt[optionValue])}
            onChange={() => toggle(opt[optionValue])}
          />
          <span>{opt[optionLabel]}</span>
        </label>
      ))}
    </div>
  );
}
