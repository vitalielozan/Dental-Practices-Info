import axiosInstance, { endAccountSession } from './axiosInstance';
import { API_PATHS } from './apiPaths';

// get user
export async function getUserFromApi() {
  try {
    const response = await axiosInstance.get(API_PATHS.AUTH.GET_USER_INFO);
    return response.data;
  } catch (error) {
    console.error('Falied to fetch user info:', error.message);
    throw error;
  }
}

// edit user
export async function editUserFromApi(userId, oldPassword, newPassword) {
  try {
    return await endAccountSession({
      method: 'PUT',
      url: API_PATHS.AUTH.EDIT_USER,
      data: { userId, oldPassword, newPassword },
    });
  } catch (error) {
    console.error('Falied to edit user:', error.message);
    throw error;
  }
}

// update image
export async function updateProfileImageApi(userId, profileImageUrl) {
  try {
    const response = await axiosInstance.put(API_PATHS.IMAGE.UPDATE_IMAGE, {
      userId,
      profileImageUrl,
    });
    return response.data;
  } catch (error) {
    console.error('Falied to update image:', error.message);
    throw error;
  }
}

// delete user

export async function deleteUserFromApi(userId) {
  try {
    return await endAccountSession({ method: 'DELETE', url: API_PATHS.AUTH.DELETE_USER(userId) });
  } catch (error) {
    console.error('Error deleting user', error.message);
    throw error;
  }
}

