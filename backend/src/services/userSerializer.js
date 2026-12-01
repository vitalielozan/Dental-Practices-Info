import { managedProfileImage } from './profileImageRef.js';

export const OWN_USER_FIELDS = '_id fullName email role profileImageUrl';
export const PATIENT_FIELDS = '_id fullName';

export function serializeOwnUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    profileImageUrl: managedProfileImage(user.profileImageUrl),
  };
}

export function serializePatient(user) {
  if (!user) return null;
  return { _id: user._id, fullName: user.fullName };
}
