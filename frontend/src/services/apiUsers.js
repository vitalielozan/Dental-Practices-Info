import axiosInstance, { endAccountSession } from './axiosInstance';
import { API_PATHS } from './apiPaths';

// get user
export async function getUserFromApi() {
  const response = await axiosInstance.get(API_PATHS.AUTH.GET_USER_INFO);
  return response.data;
}

// edit user
export async function editUserFromApi(userId, oldPassword, newPassword) {
  return endAccountSession({
    method: 'PUT',
    url: API_PATHS.AUTH.EDIT_USER,
    data: { userId, oldPassword, newPassword },
  });
}

// delete user

export async function deleteUserFromApi(userId) {
  return endAccountSession({ method: 'DELETE', url: API_PATHS.AUTH.DELETE_USER(userId) });
}

