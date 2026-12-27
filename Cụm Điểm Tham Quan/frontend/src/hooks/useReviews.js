import { useCallback, useEffect, useRef, useState } from 'react';
import { reviewService } from '../services/common/reviewService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 10, total: 0, totalPages: 1 };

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

/** [KDL-15] Danh sách đánh giá gộp 3 bảng + phản hồi. */
export function useKdlReviews() {
  const [loai, setLoaiState] = useState('');
  const [sao, setSaoState] = useState('');
  const [trangThai, setTrangThaiState] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const params = { page, pageSize: 10 };
      if (loai) params.loai = loai;
      if (sao) params.sao = sao;
      if (trangThai) params.trang_thai = trangThai;
      const res = await reviewService.kdlList(params);
      if (seqRef.current !== seq) return;
      setItems(res?.data || []);
      setMeta(res?.meta || EMPTY_META);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [loai, sao, trangThai, page]);

  useEffect(() => { load(); }, [load]);

  const reset = (setter) => (value) => { setter(value); setPage(1); };
  const reply = useCallback(async (token, noidungphanhoi) => {
    const res = await reviewService.kdlReply(token, { noidungphanhoi });
    await load();
    return res;
  }, [load]);

  return {
    loai, sao, trangThai,
    setLoai: reset(setLoaiState), setSao: reset(setSaoState), setTrangThai: reset(setTrangThaiState),
    page, setPage, items, meta, loading, error, reload: load, reply,
  };
}

/** Đánh giá công khai theo loại + slug (không lộ *_ma). */
export function usePublicReviews(type, slug) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    if (!type || !slug) return;
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await reviewService.publicList(type, slug, { page, pageSize: 5 });
      if (seqRef.current !== seq) return;
      setData(res);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [type, slug, page]);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, page, setPage, reload: load };
}
