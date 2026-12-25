import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const authService = {
  khRegister: (payload) => axiosClient.post('/public/auth/kh/dang-ky', payload).then(unwrap),
  khLogin: (payload) => axiosClient.post('/public/auth/kh/dang-nhap', payload).then(unwrap),
  kdlRegister: (formData) =>
    axiosClient
      .post('/public/auth/kdl/dang-ky', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap),
  kdlLogin: (payload) => axiosClient.post('/public/auth/kdl/dang-nhap', payload).then(unwrap),
  sanLogin: (payload) => axiosClient.post('/public/auth/san/dang-nhap', payload).then(unwrap),
};
