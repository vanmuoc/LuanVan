import { useCallback, useState } from 'react';
import { reviewService } from '../services/common/reviewService';

/** [KH-16] Gửi đánh giá từ hộp thoại (component không được gọi service trực tiếp). */
export function useKhReviewSubmit() {
  const [submitting, setSubmitting] = useState(false);

  const submit = useCallback(async (payload) => {
    setSubmitting(true);
    try {
      return await reviewService.khCreate(payload);
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { submit, submitting };
}
