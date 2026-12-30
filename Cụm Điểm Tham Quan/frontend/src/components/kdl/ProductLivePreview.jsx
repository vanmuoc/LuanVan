import { useMemo, useState } from 'react';
import { Eye, LayoutGrid, Smartphone } from 'lucide-react';
import { ProductDetailView } from '../common/ProductDetailView';
import { ProductCard } from '../common/ProductCard';
import { getShiftKey } from '../../utils/kdlProductForm';
import { calcCommissionBreakdown } from '../../utils/priceScheduleUtils';

function normalizePolicy(policy) {
  if (!policy) return null;
  if (policy.phan_tram !== undefined) return policy;
  return {
    ten: policy.pphd_kdl_ten,
    mo_ta: policy.pphd_kdl_mota,
    phan_tram: Number(policy.pphd_kdl_phantram),
    thoi_gian_doi: policy.pphd_kdl_thoigiandoi == null ? null : Number(policy.pphd_kdl_thoigiandoi),
    ap_dung_tu: policy.pphd_kdl_thoigian,
  };
}

/** Cột phải: Xem trước trực quan giống hệt giao diện Khách hàng thấy (Trang chi tiết / Thẻ danh sách). */
export function ProductLivePreview({
  kind, form, item, options, kdlProfile, feePct, cancelPolicy,
  pendingImageUrls = [], pendingVideoFiles = [], pendingVideoUrls = [],
  priceValues = {},
}) {
  const [mode, setMode] = useState('detail');
  const isDv = kind === 'dv';
  const publicKind = isDv ? 'dich-vu' : 'diem-tham-quan';

  const previewData = useMemo(() => {
    const dm = (options?.danh_muc || []).find((x) => x[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma'] === form.danh_muc);
    const loai = (options?.loai || []).find((x) => x[isDv ? 'ldvkql_ma' : 'ldtq_ma'] === form.loai);
    const nganh = (options?.nganh || []).find((x) => x.ndv_ma === form.nganh);
    const firstKdv = (options?.kdv || []).find((x) => x.kdv_ma === form.kdv[0]);
    const shifts = (form.khung_gio || [])
      .filter((kg) => kg.kgpvkdl_trangthai !== false)
      .map((kg) => ({
        ma: getShiftKey(kg),
        ten: kg.kgpvkdl_ten || 'Khung giờ',
        batdau: kg.kgpvkdl_batdau,
        ketthuc: kg.kgpvkdl_ketthuc,
      }));

    const savedImgs = (item?.hinh_anh || []).map((x, idx) => ({
      ma: isDv ? x.hadvkdl_ma : x.hadtq_ma,
      link: isDv ? x.hadvkdl_link : x.hadtq_link,
      thutu: idx,
    }));
    const draftImgs = pendingImageUrls.map((url, idx) => ({ ma: `draft-img-${idx}`, link: url, thutu: savedImgs.length + idx }));
    const allImgs = [...savedImgs, ...draftImgs];

    const savedVids = (item?.video || []).map((x, idx) => ({
      ma: isDv ? x.vdvkdl_ma : x.vdtq_ma,
      ten: isDv ? x.vdvkdl_ten : x.vdtq_ten,
      link: isDv ? x.vdvkdl_link : x.vdtq_link,
      thutu: idx,
    }));
    const draftVids = pendingVideoUrls.map((url, idx) => ({
      ma: `draft-vid-${idx}`,
      ten: pendingVideoFiles[idx]?.name || `Video ${idx + 1}`,
      link: url,
    }));

    const bangGia = [];
    let minPrice = null;
    for (const dtv of options?.dtv || []) {
      for (const kg of shifts) {
        const net = priceValues[`${dtv.dtv_ma}|${kg.ma}`];
        const bd = calcCommissionBreakdown(net, feePct);
        if (bd.hasPrice && bd.khachTraRaw !== null) {
          const num = Number(bd.khachTraRaw);
          if (minPrice === null || num < minPrice) minPrice = num;
          bangGia.push({ dtv_ma: dtv.dtv_ma, dtv_ten: dtv.dtv_ten, kgpvkdl_ma: kg.ma, kgpvkdl_ten: kg.ten, gia: bd.khachTraRaw });
        }
      }
    }

    return {
      is_preview: false,
      chinh_sach_huy: normalizePolicy(cancelPolicy),
      kdl_ten: kdlProfile?.kdl_ten || 'Khu du lịch của bạn',
      kdl_slug: kdlProfile?.kdl_slug || '',
      kdl_danhgia: kdlProfile?.kdl_danhgia || 0,
      ndv_ten: nganh?.ndv_ten || '',
      hinh_anh: allImgs,
      video: [...savedVids, ...draftVids],
      khung_gio: shifts,
      bang_gia: bangGia,
      ton_ngay: [],
      anh_bia: allImgs[0]?.link || '',
      gia_thap_nhat: minPrice,
      ...(isDv
        ? {
            dvkdl_ten: form.ten || 'Tên dịch vụ hiển thị cho khách',
            dvkdl_mota: form.mota,
            dvkdl_sovetoidatrongngay: form.sove || 0,
            dvkdl_luotxem: item?.dvkdl_luotxem ?? 0,
            dvkdl_luotthich: item?.dvkdl_luotthich ?? 0,
            dvkdl_luotmua: item?.dvkdl_luotmua ?? 0,
            dmdvkdl_ten: dm?.dmdvkdl_ten || '',
            ldvkql_ten: loai?.ldvkql_ten || '',
          }
        : {
            dtq_ten: form.ten || 'Tên điểm tham quan hiển thị cho khách',
            dtq_mota: form.mota,
            dtq_sovetoidatrongngay: form.sove || 0,
            dtq_luotxem: item?.dtq_luotxem ?? 0,
            dtq_luotthich: item?.dtq_luotthich ?? 0,
            dtq_luotmua: item?.dtq_luotmua ?? 0,
            dmdtq_ten: dm?.dmdtq_ten || '',
            kdv_ten: firstKdv?.kdv_ten || '',
            ldtq_ten: loai?.ldtq_ten || '',
          }),
    };
  }, [isDv, form, item, options, kdlProfile, feePct, cancelPolicy, pendingImageUrls, pendingVideoFiles, pendingVideoUrls, priceValues]);

  return (
    <div className="rounded-2xl border border-ocean-200 bg-slate-50/90 overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-ocean-700" />
          <span className="text-sm font-bold text-slate-900">Xem trước như khách hàng</span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-ocean-50 text-ocean-700 text-[11px] font-bold">
            Đã cộng phí sàn
          </span>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-xl">
          <button type="button" onClick={() => setMode('detail')} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition ${mode === 'detail' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <Smartphone className="w-3.5 h-3.5" /> Trang chi tiết
          </button>
          <button type="button" onClick={() => setMode('card')} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition ${mode === 'card' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <LayoutGrid className="w-3.5 h-3.5" /> Thẻ danh sách
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 max-h-[75dvh] overflow-y-auto">
        {mode === 'detail' ? (
          <ProductDetailView kind={publicKind} data={previewData} />
        ) : (
          <div className="max-w-sm mx-auto py-4 space-y-2">
            <p className="text-xs text-center text-slate-500">Hiển thị trên Trang chủ &amp; Danh sách Khám phá</p>
            <ProductCard kind={publicKind} item={previewData} />
          </div>
        )}
      </div>
    </div>
  );
}
