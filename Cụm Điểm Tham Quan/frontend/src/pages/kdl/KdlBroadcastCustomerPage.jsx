import { useState } from 'react';
import { Loader2, Megaphone, Send, Users } from 'lucide-react';
import { useKdlBroadcast } from '../../hooks/useBroadcast';
import { MultiFilePicker } from '../../components/common/MultiFilePicker';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';

const INPUT = 'w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';
const NHOM = [
  { value: 'tat_ca', label: 'Tất cả người theo dõi' },
  { value: '30', label: 'Đã đặt đơn trong 30 ngày' },
  { value: '90', label: 'Đã đặt đơn trong 90 ngày' },
];

export default function KdlBroadcastCustomerPage() {
  const b = useKdlBroadcast();
  const toast = useToast();
  const [tieuDe, setTieuDe] = useState('');
  const [noidung, setNoidung] = useState('');
  const [files, setFiles] = useState([]);
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!tieuDe.trim() || !noidung.trim()) { setError('Vui lòng nhập tiêu đề và nội dung thông báo'); return; }
    setBusy(true); setError('');
    try {
      const res = await b.send({
        tieu_de: tieuDe.trim(),
        noidung: noidung.trim(),
        ...(files.length ? { files } : {}),
        ...(images.length ? { images } : {}),
      });
      toast.success(`Đã gửi thông báo tới ${res?.so_nguoi_nhan ?? 0} khách hàng`);
      setTieuDe(''); setNoidung(''); setFiles([]); setImages([]);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="py-6 space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <Megaphone className="w-6 h-6 text-brand-700" /> Gửi thông báo cho khách
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Chỉ gửi tới khách hàng đang theo dõi Khu du lịch của bạn. Có thể lọc nhóm đã từng đặt đơn trong 30/90 ngày.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <form onSubmit={submit} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">Tiêu đề *</span>
              <input required maxLength={100} value={tieuDe} onChange={(e) => setTieuDe(e.target.value)} placeholder="Ví dụ: Ưu đãi cuối tuần tại Khu du lịch" className={INPUT} />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">Nội dung *</span>
              <textarea required rows={5} maxLength={5000} value={noidung} onChange={(e) => setNoidung(e.target.value)} placeholder="Nhập nội dung thông báo gửi tới khách hàng…" className={INPUT} />
            </label>
            <MultiFilePicker label="Tài liệu đính kèm (tối đa 5)" kind="file" files={files} max={5} onChange={setFiles} />
            <MultiFilePicker label="Hình ảnh đính kèm (tối đa 6)" kind="image" files={images} max={6} onChange={setImages} />
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end">
              <button type="submit" disabled={busy || b.audience.so_luong === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Gửi thông báo
              </button>
            </div>
          </form>
        </section>

        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="w-4 h-4 text-brand-700" /> Nhóm người nhận
          </h2>
          <div className="space-y-1.5">
            {NHOM.map((n) => (
              <button key={n.value} type="button" onClick={() => b.setNhom(n.value)}
                className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  b.nhom === n.value ? 'border-brand-700 bg-brand-50 text-brand-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>
                {n.label}
              </button>
            ))}
          </div>
          {b.loading ? (
            <p className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tải danh sách…</p>
          ) : b.error ? (
            <p className="text-xs font-semibold text-rose-600">{b.error.message}</p>
          ) : (
            <>
              <p className="text-xs font-bold text-slate-700">Tổng: {b.audience.so_luong} khách hàng</p>
              <ul className="max-h-64 space-y-1 overflow-y-auto text-xs text-slate-600">
                {b.audience.items.map((kh, idx) => <li key={`${kh.ten}-${idx}`}>{kh.ten}</li>)}
              </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
