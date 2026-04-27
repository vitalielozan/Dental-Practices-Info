import axiosInstance from './axiosInstance';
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
    const response = await axiosInstance.put(API_PATHS.AUTH.EDIT_USER, {
      userId,
      oldPassword,
      newPassword,
    });
    return response.data;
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
    const response = await axiosInstance.delete(
      API_PATHS.AUTH.DELETE_USER(userId),
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting user', error.message);
    throw error;
  }
}

