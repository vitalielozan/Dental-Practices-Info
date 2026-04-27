import axiosInstance from './axiosInstance';
import { API_PATHS } from './apiPaths';

// get praxen
export async function getDataFromApi(isHome = false) {
  try {
    const apiUrl = isHome
      ? `${API_PATHS.PRAXEN.GET_ALL_PRAXEN}?_limit=3`
      : API_PATHS.PRAXEN.GET_ALL_PRAXEN;
    const response = await axiosInstance.get(apiUrl);
    return response.data;
  } catch (error) {
    console.error('Error fetching praxen', error.message);
    throw error;
  }
}

// get user praxen
export async function getAllUserDataFromApi(userId) {
  try {
    const response = await axiosInstance.get(
      API_PATHS.PRAXEN.GET_USER_PRAXEN(userId),
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching user praxen', error.message);
    throw error;
  }
}

// get praxis
export async function getDataByIdApi(praxisId) {
  try {
    const response = await axiosInstance.get(
      API_PATHS.PRAXEN.GET_PRAXIS(praxisId),
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching praxis', error.message);
    throw error;
  }
}

// add praxis
export async function postDataToApi(formData) {
  try {
    const response = await axiosInstance.post(
      API_PATHS.PRAXEN.ADD_PRAXIS,
      formData,
    );
    return response.data;
  } catch (error) {
    console.error('Error adding praxis', error.message);
    throw error;
  }
}

// delete praxis
export async function deleteDataFromApi(praxisId) {
  try {
    const response = await axiosInstance.delete(
      API_PATHS.PRAXEN.DELETE_PRAXIS(praxisId),
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting praxis', error.message);
    throw error;
  }
}

// edit praxis
export async function editDataFromApi(praxisId, updatedData) {
  try {
    const response = await axiosInstance.patch(
      API_PATHS.PRAXEN.EDIT_PRAXIS(praxisId),
      updatedData,
    );
    return response.data;
  } catch (error) {
    console.error('Error editing praxis', error.message);
    throw error;
  }
}
