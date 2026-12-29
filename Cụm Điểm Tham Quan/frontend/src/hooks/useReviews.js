import { useCallback, useEffect, useState } from 'react';
import { reviewService } from '../services/common/reviewService';
import { useInfiniteList } from './useInfiniteList';
import { toApiError } from '../config/http';

/** [KH-16] Điều kiện đánh giá của 1 phần đơn KDL (chỉ gọi khi mở hộp thoại). */
export function useKhReviewEligibility(hdToken, kdlSlug, enabled) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!enabled || !hdToken || !kdlSlug) return;
    setLoading(true);
    try {
      const res = await reviewService.khEligibility({ hd_token: hdToken, kdl_slug: kdlSlug });
      setData(res);
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [enabled, hdToken, kdlSlug]);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, reload: load };
}

/** [KDL-15] Danh sách đánh giá gộp 3 bảng + phản hồi (cuộn-tải + nhảy trang). */
export function useKdlReviews() {
  const [loai, setLoai] = useState('');
  const [sao, setSao] = useState('');
  const [trangThai, setTrangThai] = useState('');

  const loader = useCallback(
    ({ page, pageSize }) => reviewService.kdlList({
      page, pageSize,
      ...(loai ? { loai } : {}),
      ...(sao ? { sao } : {}),
      ...(trangThai ? { trang_thai: trangThai } : {}),
    }),
    [loai, sao, trangThai]
  );
  const list = useInfiniteList(loader);

  const reply = useCallback(async (token, noidungphanhoi) => {
    const res = await reviewService.kdlReply(token, { noidungphanhoi });
    await list.refreshLoaded();
    return res;
  }, [list]);

  return {
    ...list,
    loai, sao, trangThai,
    setLoai, setSao, setTrangThai,
    reply,
  };
}

/** Đánh giá công khai theo loại + slug (cuộn-tải + chọn số dòng + nhảy trang). */
export function usePublicReviews(type, slug) {
  const [summary, setSummary] = useState(null);
  const loader = useCallback(
    async ({ page, pageSize }) => {
      if (!type || !slug) return { items: [], meta: { page: 1, pageSize, total: 0, totalPages: 0 } };
      const res = await reviewService.publicList(type, slug, { page, pageSize });
      if (res) setSummary({ diem_trung_binh: res.diem_trung_binh, so_danh_gia: res.so_danh_gia, phan_bo: res.phan_bo });
      return res;
    },
    [type, slug]
  );
  const list = useInfiniteList(loader);

  return { ...list, summary };
}
