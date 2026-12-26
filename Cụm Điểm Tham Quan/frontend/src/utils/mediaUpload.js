export const UPLOAD_RULES = Object.freeze({
  image: {
    maxBytes: 5 * 1024 * 1024,
    label: 'Ảnh (JPG, PNG, WEBP, GIF — tối đa 5 MB)',
    accept: 'image/jpeg,image/png,image/webp,image/gif',
    exts: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  },
  video: {
    maxBytes: 50 * 1024 * 1024,
    label: 'Video (MP4, WEBM, MOV — tối đa 50 MB)',
    accept: 'video/mp4,video/webm,video/quicktime',
    exts: ['.mp4', '.webm', '.mov'],
  },
  file: {
    maxBytes: 10 * 1024 * 1024,
    label: 'Tài liệu (PDF, DOC, DOCX, XLS, XLSX, CSV, TXT, ZIP — tối đa 10 MB)',
    accept: '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip',
    exts: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.zip'],
  },
  icon: {
    maxBytes: 5 * 1024 * 1024,
    label: 'Ảnh icon (JPG, PNG, WEBP, GIF — tối đa 5 MB) hoặc Emoji',
    accept: 'image/jpeg,image/png,image/webp,image/gif',
    exts: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  },
});

export function validatePickedFile(file, kind = 'image') {
  const rule = UPLOAD_RULES[kind] || UPLOAD_RULES.image;
  const name = String(file?.name || '').toLowerCase();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';
  if (!rule.exts.includes(ext)) {
    return `Định dạng file không hợp lệ. Vui lòng chọn ${rule.label}.`;
  }
  if (file.size > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return `Dung lượng file vượt quá ${mb} MB.`;
  }
  return '';
}

export function isFileValue(value) {
  return typeof File !== 'undefined' && value instanceof File;
}

/** Chuyển object sang FormData nếu chứa bất kỳ File nào (giữ nguyên JSON nếu không). */
export function toFormDataIfNeeded(payload = {}) {
  const values = Object.values(payload);
  const hasFile = values.some((v) => isFileValue(v) || (Array.isArray(v) && v.some(isFileValue)));
  if (!hasFile) return payload;
  const fd = new FormData();
  for (const [key, val] of Object.entries(payload)) {
    if (val === undefined || val === null) continue;
    if (isFileValue(val)) {
      fd.append(key, val);
    } else if (Array.isArray(val)) {
      if (val.some(isFileValue)) {
        val.forEach((item) => fd.append(key, item));
      } else {
        fd.append(key, JSON.stringify(val));
      }
    } else {
      fd.append(key, String(val));
    }
  }
  return fd;
}
