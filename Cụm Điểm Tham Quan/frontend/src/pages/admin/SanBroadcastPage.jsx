import { useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search, Send, Users } from 'lucide-react';
import { useSanBroadcast } from '../../hooks/useBroadcast';
import { MultiFilePicker } from '../../components/common/MultiFilePicker';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';

const INPUT = 'w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';
const PAGE_SIZE = 10;

export default function SanBroadcastPage() {
  const b = useSanBroadcast();
  const toast = useToast();
  const [phamVi, setPhamVi] = useState('tat_ca');
  const [selected, setSelected] = useState('');
  const [page, setPage] = useState(1);
  const [tieuDe, setTieuDe] = useState('');
  const [noidung, setNoidung] = useState('');
  const [files, setFiles] = useState([]);
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const totalPages = Math.max(1, Math.ceil(b.recipients.length / PAGE_SIZE));
  const pageItems = b.recipients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const changeDoiTuong = (value) => {
    b.setDoiTuong(value);
    setSelected(''); setPhamVi('tat_ca'); setPage(1);
  };
  const changeQuery = (value) => { b.setQ(value); setPage(1); };

  const submit = async (e) => {
    e.preventDefault();
    if (!tieuDe.trim() || !noidung.trim()) { setError('Vui lòng nhập tiêu đề và nội dung thông báo'); return; }
    if (phamVi === 'mot' && !selected) { setError('Vui lòng chọn người nhận'); return; }
    setBusy(true); setError('');
    try {
      const res = await b.send({
        tieu_de: tieuDe.trim(),
        noidung: noidung.trim(),
        pham_vi: phamVi,
        ...(phamVi === 'mot' ? { nguoi_nhan: selected } : {}),
        ...(files.length ? { files } : {}),
        ...(images.length ? { images } : {}),
      });
      toast.success(`Đã gửi thông báo tới ${res?.so_nguoi_nhan ?? 0} người nhận`);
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
          <Send className="w-6 h-6 text-ocean-700" /> Gửi thông báo / Cảnh báo
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Gửi thông báo vận hành tới một hoặc toàn bộ Khu du lịch / Khách hàng trên sàn.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <form onSubmit={submit} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-slate-700">Đối tượng nhận</span>
                <div className="flex gap-1.5">
                  {[{ v: 'kdl', l: 'Khu du lịch' }, { v: 'kh', l: 'Khách hàng' }].map((o) => (
                    <button key={o.v} type="button" onClick={() => changeDoiTuong(o.v)}
                      className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${b.doiTuong === o.v ? 'border-ocean-600 bg-ocean-50 text-ocean-800' : 'border-slate-200 text-slate-600'}`}>
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-semibold text-slate-700">Phạm vi gửi</span>
                <div className="flex gap-1.5">
                  {[{ v: 'mot', l: 'Một người' }, { v: 'tat_ca', l: 'Tất cả' }].map((o) => (
                    <button key={o.v} type="button" onClick={() => { setPhamVi(o.v); if (o.v === 'tat_ca') setSelected(''); }}
                      className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${phamVi === o.v ? 'border-ocean-600 bg-ocean-50 text-ocean-800' : 'border-slate-200 text-slate-600'}`}>
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">Tiêu đề *</span>
              <input required maxLength={100} value={tieuDe} onChange={(e) => setTieuDe(e.target.value)} placeholder="Ví dụ: Cập nhật chính sách hoàn tiền" className={INPUT} />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">Nội dung *</span>
              <textarea required rows={4} maxLength={5000} value={noidung} onChange={(e) => setNoidung(e.target.value)} placeholder="Nhập nội dung thông báo…" className={INPUT} />
            </label>
            <MultiFilePicker label="Tài liệu đính kèm (tối đa 5)" kind="file" files={files} max={5} onChange={setFiles} />
            <MultiFilePicker label="Hình ảnh đính kèm (tối đa 6)" kind="image" files={images} max={6} onChange={setImages} />
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end">
              <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-ocean-700 px-4 py-2 text-sm font-bold text-white hover:bg-ocean-800 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Gửi thông báo
              </button>
            </div>
          </form>
        </section>

        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="w-4 h-4 text-ocean-700" />
            {phamVi === 'tat_ca' ? 'Toàn bộ người nhận' : 'Chọn một người nhận'}
          </h2>
          {phamVi === 'mot' && (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-1.5">
                <Search className="w-4 h-4 text-slate-400" />
                <input value={b.q} onChange={(e) => changeQuery(e.target.value)} placeholder="Tìm theo tên / SĐT…" className="w-full text-sm focus:outline-none" />
              </div>
              {b.loading ? (
                <p className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tải…</p>
              ) : b.error ? (
                <p className="text-xs font-semibold text-rose-600">{b.error.message}</p>
              ) : (
                <>
                  <ul className="max-h-72 space-y-1 overflow-y-auto">
                    {pageItems.map((item) => (
                      <li key={item.slug}>
                        <button type="button" onClick={() => setSelected(item.slug)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold ${selected === item.slug ? 'border-ocean-600 bg-ocean-50 text-ocean-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                          {item.ten}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2">
                      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 p-1 text-slate-600 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                      <span className="text-xs text-slate-500 tabular-nums">{page}/{totalPages}</span>
                      <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 p-1 text-slate-600 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
          {phamVi === 'tat_ca' && (
            <p className="rounded-xl bg-ocean-50 p-3 text-xs text-ocean-900">
              Thông báo sẽ gửi tới <span className="font-bold">toàn bộ {b.doiTuong === 'kdl' ? 'Khu du lịch' : 'Khách hàng'}</span> hiện có trên sàn.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
