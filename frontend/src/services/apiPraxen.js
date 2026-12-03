import axiosInstance from './axiosInstance';
import { API_PATHS } from './apiPaths';

export async function searchPractices(params, signal) {
  const response = await axiosInstance.get(API_PATHS.PRAXEN.SEARCH, { params, signal });
  return response.data;
}

export async function getOwnedPractice(id, signal) {
  const response = await axiosInstance.get(API_PATHS.PRAXEN.GET_OWNED(id), { signal });
  return response.data;
}

// get user praxen
export async function getAllUserDataFromApi(userId, signal) {
  const response = await axiosInstance.get(API_PATHS.PRAXEN.GET_USER_PRAXEN(userId), { signal });
  return response.data;
}

// get praxis
export async function getDataByIdApi(praxisId, signal) {
  const response = await axiosInstance.get(API_PATHS.PRAXEN.GET_PRAXIS(praxisId), { signal });
  return response.data;
}

// add praxis
export async function postDataToApi(formData) {
  const response = await axiosInstance.post(API_PATHS.PRAXEN.ADD_PRAXIS, formData);
  return response.data;
}

// delete praxis
export async function deleteDataFromApi(praxisId) {
  const response = await axiosInstance.delete(API_PATHS.PRAXEN.DELETE_PRAXIS(praxisId));
  return response.data;
}

// edit praxis
export async function editDataFromApi(praxisId, updatedData) {
  const response = await axiosInstance.patch(API_PATHS.PRAXEN.EDIT_PRAXIS(praxisId), updatedData);
  return response.data;
}
