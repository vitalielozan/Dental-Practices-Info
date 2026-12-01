export const IMAGE_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const prefix = '/api/auth/profile-image/';

export const profileImageUrl = (imageId) => `${prefix}${imageId}`;

export function managedProfileImage(value) {
  return typeof value === 'string' && value.startsWith(prefix) && IMAGE_ID.test(value.slice(prefix.length))
    ? value : null;
}
