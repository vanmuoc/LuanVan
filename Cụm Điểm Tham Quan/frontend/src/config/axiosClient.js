import axios from 'axios';
import { ROUTES } from '../constants/routes';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const STORAGE_KEYS = Object.freeze({
  KH: 'cdm_auth_kh',
  KDL: 'cdm_auth_kdl',
  SAN: 'cdm_auth_san',
});

function readRoleToken(roleKey) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[roleKey]);
    if (!raw) return null;
    return JSON.parse(raw)?.token || null;
  } catch {
    return null;
  }
}

function resolveTokenForUrl(url = '') {
  if (url.startsWith('/san')) return readRoleToken('SAN');
  if (url.startsWith('/kdl')) return readRoleToken('KDL');
  if (url.startsWith('/kh')) return readRoleToken('KH');
  // Với route /public/* (hỗ trợ Preview nội bộ ở tab mới kể cả khi đăng nhập song song cả 3 vai trò)
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const previewRole = new URLSearchParams(search).get('preview');
  if (previewRole === 'san' || path.startsWith('/admin')) {
    return readRoleToken('SAN') || readRoleToken('KDL') || readRoleToken('KH');
  }
  if (previewRole === 'kdl' || path.startsWith('/kdl')) {
    return readRoleToken('KDL') || readRoleToken('SAN') || readRoleToken('KH');
  }
  return readRoleToken('KH') || readRoleToken('KDL') || readRoleToken('SAN');
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

axiosClient.interceptors.request.use((config) => {
  const token = resolveTokenForUrl(config.url || '');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
    const isAuthAttempt = reqUrl.includes('/public/auth/');
    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      if (reqUrl.startsWith('/san')) {
        localStorage.removeItem(STORAGE_KEYS.SAN);
        window.location.href = ROUTES.SAN_LOGIN;
      } else if (reqUrl.startsWith('/kdl')) {
        localStorage.removeItem(STORAGE_KEYS.KDL);
        window.location.href = ROUTES.KDL_LOGIN;
      } else if (reqUrl.startsWith('/kh')) {
        localStorage.removeItem(STORAGE_KEYS.KH);
        window.location.href = ROUTES.KH_LOGIN;
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
