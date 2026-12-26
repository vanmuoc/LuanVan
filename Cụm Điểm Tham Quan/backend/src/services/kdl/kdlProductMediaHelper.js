const { nextCode } = require('../../shared/utils/codeGenerator');
const { decodeOriginalName, unlinkLocalUploads } = require('../../shared/utils/uploadFiles');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

function normalizeBodyItems(val, kind) {
  const list = Array.isArray(val) ? val : [];
  return list.map((item) => {
    const obj = typeof item === 'string' ? { link: item } : item || {};
    const link = String(obj.link ?? '').trim();
    if (!link) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Đường dẫn media không được để trống');
    if (link.length > 2000) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Đường dẫn media quá dài');
    if (kind === 'anh') return { link, mota: String(obj.mota ?? '').trim().slice(0, 2000) || null };
    return { ten: (String(obj.ten ?? '').trim() || 'Video giới thiệu').slice(0, 100), link };
  });
}

function normalizeUploadedFiles(files) {
  if (!files || typeof files !== 'object') return { hinh_anh: [], video: [] };
  const hinh_anh = (files.images || []).map((f) => ({
    link: f._publicUrl,
    mota: null,
  }));
  const video = (files.videos || []).map((f, idx) => ({
    ten: (decodeOriginalName(f.originalname) || `Video ${idx + 1}`).slice(0, 100),
    link: f._publicUrl,
  }));
  return { hinh_anh, video };
}

function mergeMediaInput(body = {}, files = null) {
  const uploaded = normalizeUploadedFiles(files);
  const hinh_anh = [...normalizeBodyItems(body.hinh_anh ?? body.anh, 'anh'), ...uploaded.hinh_anh];
  const video = [...normalizeBodyItems(body.video, 'video'), ...uploaded.video];
  if (hinh_anh.length > 20) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Chỉ được thêm tối đa 20 ảnh mỗi lần');
  if (video.length > 10) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Chỉ được thêm tối đa 10 video mỗi lần');
  return { hinh_anh, video };
}

async function addMediaItems(priceStock, cfg, ma, items, client) {
  let order = (await priceStock[cfg.list](ma, client)).length;
  for (const item of items) {
    const code = await nextCode(cfg.prefix, cfg.table, cfg.col, 6, client);
    await priceStock[cfg.insert](code, ma, { ...item, thutu: order }, client);
    order += 1;
  }
}

async function appendProductMedia(priceStock, mediaCfg, ma, media, client) {
  if (media.hinh_anh?.length) await addMediaItems(priceStock, mediaCfg.anh, ma, media.hinh_anh, client);
  if (media.video?.length) await addMediaItems(priceStock, mediaCfg.video, ma, media.video, client);
}

async function listProductMediaUrls(priceStock, ma) {
  const [imgs, vids] = await Promise.all([priceStock.listAnh(ma), priceStock.listVideo(ma)]);
  const imgUrls = imgs.map((x) => x.hadvkdl_link || x.hadtq_link).filter(Boolean);
  const vidUrls = vids.map((x) => x.vdvkdl_link || x.vdtq_link).filter(Boolean);
  return [...imgUrls, ...vidUrls];
}

function cleanupProductMediaUrls(urls) {
  unlinkLocalUploads(urls);
}

module.exports = {
  normalizeUploadedFiles,
  mergeMediaInput,
  appendProductMedia,
  listProductMediaUrls,
  cleanupProductMediaUrls,
};
