export const unwrap = (res) => res?.data?.data ?? res?.data;

export const unwrapPage = (res) => ({
  data: res?.data?.data ?? [],
  meta: res?.data?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 },
});

export const toApiError = (error) => ({
  status: error?.response?.status ?? 0,
  code: error?.response?.data?.code ?? 'NETWORK_ERROR',
  message: error?.response?.data?.message ?? 'Không kết nối được máy chủ',
  errors: error?.response?.data?.errors ?? [],
});
