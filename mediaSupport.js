export const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
export const VIDEO_EXTENSIONS = new Set(['mp4', 'm4v', 'mov', '3gp', 'mkv', 'webm']);
export const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'aac', 'm4a', 'ogg', 'flac', 'opus']);
export const PDF_EXTENSIONS = new Set(['pdf']);
export const TEXT_EXTENSIONS = new Set(['txt', 'rtf', 'csv', 'log', 'md']);
export const OFFICE_EXTENSIONS = new Set(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods']);

export function getFileExtension(name = '') {
  const dotIndex = String(name).lastIndexOf('.');
  if (dotIndex <= 0) return '';
  return String(name).slice(dotIndex + 1).toLowerCase();
}

export function getMimeFromName(name = '') {
  const extension = getFileExtension(name);
  const map = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    mp4: 'video/mp4',
    m4v: 'video/x-m4v',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    webm: 'video/webm',
    '3gp': 'video/3gpp',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    m4a: 'audio/mp4',
    ogg: 'audio/ogg',
    flac: 'audio/flac',
    opus: 'audio/ogg',
    pdf: 'application/pdf',
    txt: 'text/plain',
    rtf: 'application/rtf',
    csv: 'text/csv',
    log: 'text/plain',
    md: 'text/markdown',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  };
  return map[extension] || 'application/octet-stream';
}

export function detectMediaType(item) {
  if (!item || item.isDirectory) return 'folder';
  const mime = typeof item.mimeType === 'string' ? item.mimeType.toLowerCase() : '';
  const extension = getFileExtension(item.name);
  if (mime.startsWith('image/') || IMAGE_EXTENSIONS.has(extension)) return 'image';
  if (mime.startsWith('video/') || VIDEO_EXTENSIONS.has(extension)) return 'video';
  if (mime.startsWith('audio/') || AUDIO_EXTENSIONS.has(extension)) return 'audio';
  if (mime === 'application/pdf' || PDF_EXTENSIONS.has(extension)) return 'pdf';
  if (mime.startsWith('text/') || TEXT_EXTENSIONS.has(extension)) return 'text';
  if (
    mime.includes('officedocument') ||
    mime.includes('msword') ||
    mime.includes('ms-excel') ||
    mime.includes('ms-powerpoint') ||
    OFFICE_EXTENSIONS.has(extension)
  ) return 'office';
  return 'unsupported';
}

export function formatMediaDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function nextImageIndex(items, currentIndex, direction) {
  if (!Array.isArray(items) || !items.length) return -1;
  return (currentIndex + direction + items.length) % items.length;
}

export function getPinchScale(startScale, startDistance, currentDistance) {
  if (
    !Number.isFinite(startScale) ||
    !Number.isFinite(startDistance) ||
    !Number.isFinite(currentDistance) ||
    startDistance <= 0 ||
    currentDistance <= 0
  ) {
    return Math.min(5, Math.max(1, Number.isFinite(startScale) ? startScale : 1));
  }
  return Math.min(5, Math.max(1, startScale * (currentDistance / startDistance)));
}
