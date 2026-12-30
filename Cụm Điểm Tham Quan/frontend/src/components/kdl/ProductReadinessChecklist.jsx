import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, CircleAlert } from 'lucide-react';
import { FIX_ACTIONS } from '../../utils/kdlReadiness';

const GROUPS = [
  {
    key: 'chan_tao',
    title: 'Bắt buộc để lưu nháp',
    hint: 'Thiếu những mục này thì chưa tạo được sản phẩm.',
    tone: 'rose',
  },
  {
    key: 'chan_gui_duyet',
    title: 'Bắt buộc để gửi Sàn duyệt',
    hint: 'Thiếu những mục này vẫn lưu nháp và thêm ảnh/giá được, nhưng chưa gửi duyệt được.',
    tone: 'amber',
  },
];

const TONE = {
  rose: 'border-rose-200 bg-rose-50/60',
  amber: 'border-amber-200 bg-amber-50/60',
};

function ConditionRow({ item }) {
  const fix = !item.dat && item.hanh_dong ? FIX_ACTIONS[item.hanh_dong] : null;
  return (
    <li className="flex items-start gap-2.5 py-2">
      {item.dat
        ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        : <CircleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${item.dat ? 'text-slate-700' : 'text-slate-900'}`}>{item.tieu_de}</p>
        <p className="text-xs text-slate-500 leading-relaxed">{item.mo_ta}</p>
      </div>
      {fix && (
        <Link
          to={fix.route}
          className="touch-target shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-brand-700 hover:bg-brand-50"
        >
          {fix.label}<ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </li>
  );
}

/** Danh sách điều kiện dùng chung cho hộp thoại cảnh báo và banner trong trang soạn thảo. */
export function ProductReadinessChecklist({ items = [] }) {
  const groups = GROUPS
    .map((g) => ({ ...g, list: items.filter((x) => x.muc_do === g.key) }))
    .filter((g) => g.list.length > 0);
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.key} className={`rounded-xl border ${TONE[group.tone]} px-4 py-3`}>
          <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">{group.title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{group.hint}</p>
          <ul className="mt-2 divide-y divide-slate-200/70">
            {group.list.map((item) => <ConditionRow key={item.ma} item={item} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
