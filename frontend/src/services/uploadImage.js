import { API_PATHS } from './apiPaths.js';
import axiosInstance from './axiosInstance.js';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const mimeTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function imageSelectionError(file) {
  if (file.size > IMAGE_MAX_BYTES) return 'mediaTooLarge';
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
  if (!Object.hasOwn(mimeTypes, extension) || (file.type && mimeTypes[extension] !== file.type)) {
    return 'mediaUnsupported';
  }
  return null;
}

export function imageUploadError(error, t) {
  const key = {
    400: 'mediaInvalidFile',
    401: 'mediaSignIn',
    403: 'mediaSignIn',
    409: 'mediaChanged',
    413: 'mediaTooLarge',
    415: 'mediaUnsupported',
    422: 'mediaInvalidImage',
    429: 'mediaRateLimit',
    503: 'mediaUnavailable',
  }[error?.response?.status] || 'mediaUnavailable';
  return t(`userAccount:${key}`);
}

export async function fetchProfileImage(value, signal) {
  const id = /^\/api\/auth\/profile-image\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.exec(value)?.[1];
  if (!id) return null;
  const response = await axiosInstance.get(API_PATHS.IMAGE.PROFILE(id), { responseType: 'blob', signal });
  return response.data.type === 'image/jpeg' ? response.data : null;
}

const uploadImage = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  const response = await axiosInstance.post(API_PATHS.IMAGE.UPLOAD_IMAGE, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export default uploadImage;
