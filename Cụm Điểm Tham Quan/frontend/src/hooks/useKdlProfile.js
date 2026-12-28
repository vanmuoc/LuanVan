import { useCallback, useEffect, useRef, useState } from 'react';
import { kdlProfileService } from '../services/kdl/kdlProfileService';
import { toApiError } from '../config/http';

export function useKdlProfile() {
  const [kdl, setKdl] = useState(null);
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await kdlProfileService.getProfile();
      if (ticket !== seq.current) return;
      setKdl(res?.kdl || null);
      setImages(res?.hinh_anh || []);
      setVideos(res?.video || []);
      setBankAccounts(res?.tai_khoan_nhan_tien || []);
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err));
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const updateInfo = useCallback(async (formData) => {
    const updated = await kdlProfileService.updateProfile(formData);
    setKdl(updated);
    return updated;
  }, []);

  const changePwd = useCallback(async (payload) => {
    await kdlProfileService.changePassword(payload);
  }, []);

  const uploadMedia = useCallback(async (formData) => {
    const res = await kdlProfileService.addMedia(formData);
    setImages(res?.hinh_anh || []);
    setVideos(res?.video || []);
  }, []);

  const makeMainImage = useCallback(async (hsgtkdlMa) => {
    const nextImgs = await kdlProfileService.setMainImage(hsgtkdlMa);
    setImages(nextImgs || []);
  }, []);

  const deleteImage = useCallback(async (hsgtkdlMa) => {
    await kdlProfileService.removeImage(hsgtkdlMa);
    setImages((prev) => prev.filter((x) => x.hsgtkdl_ma !== hsgtkdlMa));
  }, []);

  const deleteVideo = useCallback(async (vgtkdlMa) => {
    await kdlProfileService.removeVideo(vgtkdlMa);
    setVideos((prev) => prev.filter((x) => x.vgtkdl_ma !== vgtkdlMa));
  }, []);

  const issueBankWebhookToken = useCallback(
    () => kdlProfileService.createBankWebhookToken(),
    []
  );

  const saveBank = useCallback(async (editingKey, payload) => {
    if (editingKey) {
      await kdlProfileService.updateBankAccount(editingKey.nhg_ma, editingKey.ttnt_kdl_sotaikhoan, payload);
    } else {
      await kdlProfileService.createBankAccount(payload);
    }
    const nextBanks = await kdlProfileService.listBankAccounts();
    setBankAccounts(nextBanks || []);
  }, []);

  const deleteBank = useCallback(async (nhgMa, soTaiKhoan) => {
    await kdlProfileService.deleteBankAccount(nhgMa, soTaiKhoan);
    const nextBanks = await kdlProfileService.listBankAccounts();
    setBankAccounts(nextBanks || []);
  }, []);

  return {
    kdl,
    images,
    videos,
    bankAccounts,
    loading,
    error,
    reload,
    updateInfo,
    changePwd,
    uploadMedia,
    makeMainImage,
    deleteImage,
    deleteVideo,
    issueBankWebhookToken,
    saveBank,
    deleteBank,
  };
}
